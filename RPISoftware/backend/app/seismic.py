"""Precautionary gas shutoff when a seismic incident first alarms, and the building's gas-supply summary.

`commands.send` publishes and commits, so it cannot run in the incident's transaction. The decision is
taken inside the transition (`queue_shutoff`) and the CLOSE commands go out after that transaction
commits (never on rollback), from a background task with its own session, like app.demo_bridge. The
incident path neither waits for them nor sees their failures. Reopening gas is never automatic.
"""

from __future__ import annotations

import asyncio
import logging

from sqlalchemy import event, select
from sqlalchemy.ext.asyncio import AsyncSession

from app import commands
from app.analytics.environment import gas_valve_state
from app.db import SessionLocal
from app.enums import ALARMED_STATES, HazardType, IncidentState
from app.models import Incident, IncidentEvent, Node, Zone
from app.schemas import GasSupplyNodeOut, GasSupplyOut

log = logging.getLogger("canary.seismic")

ACTOR = "system:seismic"

_PENDING = "canary_seismic_shutoffs"  # session.info key: shutoffs waiting for the commit
_HOOKED = "canary_seismic_shutoff_hooks"
_tasks: set[asyncio.Task] = set()


def _valve(node: Node) -> dict:
    """The `gas_valve` section of the node's last status document ({} when absent)."""
    section = (node.last_status or {}).get("gas_valve") if isinstance(node.last_status, dict) else None
    return section if isinstance(section, dict) else {}


def should_shutoff(incident: Incident, from_state: IncidentState, to_state: IncidentState) -> bool:
    """A critical reading chains through several alarmed states; only the first entry counts."""
    return (
        incident.hazard_type == HazardType.seismic.value
        and to_state in ALARMED_STATES
        and from_state not in ALARMED_STATES
    )


async def shutoff(session: AsyncSession, incident_id: str) -> dict:
    """CLOSE every online open gas valve of the incident's building and record one incident event
    (none when the building has no open valve to close).
    Commits `session`, so never pass the incident's own. A failing node is logged and the next one
    still gets its command. Never raises."""
    result: dict = {"node_ids": [], "skipped": []}
    try:
        incident = await session.get(Incident, incident_id)
        if incident is None:
            return result
        building_id = incident.building_id
        rows = await session.scalars(
            select(Node.id).where(Node.building_id == building_id, Node.kind == "air", Node.online.is_(True))
            .order_by(Node.id)
        )
        for node_id in rows.all():
            try:
                node = await session.get(Node, node_id)  # read per node: a rollback below expires loaded rows
                if node is None or gas_valve_state(_valve(node)) != "open":
                    continue
                if await commands.too_soon(session, node_id):
                    result["skipped"].append(node_id)
                    continue
                await commands.send(session, node, "CLOSE", ACTOR)
                result["node_ids"].append(node_id)
            except Exception:  # noqa: BLE001
                log.exception("gas shutoff failed for node %s", node_id)
                await session.rollback()
        incident = await session.get(Incident, incident_id)
        if incident is not None and (result["node_ids"] or result["skipped"]):  # nothing targeted: no event
            session.add(IncidentEvent(
                incident_id=incident_id, from_state=incident.state, to_state=incident.state,
                reason="gas_shutoff_requested", actor=ACTOR, payload=result,
            ))
            await session.commit()
    except Exception:  # noqa: BLE001
        log.exception("gas shutoff for incident %s failed", incident_id)
        await session.rollback()
    return result


async def _run(incident_id: str) -> None:
    try:
        async with SessionLocal() as session:
            await shutoff(session, incident_id)
    except Exception:  # noqa: BLE001
        log.exception("gas shutoff for incident %s failed", incident_id)


def queue_shutoff(
    session: AsyncSession, incident: Incident, from_state: IncidentState, to_state: IncidentState
) -> None:
    """Called in the transition: remember the shutoff until the caller's transaction commits. Never raises."""
    try:
        if not should_shutoff(incident, from_state, to_state):
            return
        sync = session.sync_session
        sync.info.setdefault(_PENDING, []).append(incident.id)
        if not sync.info.get(_HOOKED):
            sync.info[_HOOKED] = True
            event.listen(sync, "after_commit", _after_commit)
            event.listen(sync, "after_rollback", _after_rollback)
    except Exception:  # noqa: BLE001 - the incident pipeline must not depend on the shutoff
        log.exception("queueing the gas shutoff failed")


def _after_commit(sync_session) -> None:
    try:
        # Also runs on a savepoint release, which commits nothing yet.
        if sync_session.in_nested_transaction():
            return
        for incident_id in sync_session.info.pop(_PENDING, []):
            task = asyncio.get_running_loop().create_task(_run(incident_id), name=f"gas-shutoff:{incident_id}")
            _tasks.add(task)
            task.add_done_callback(_tasks.discard)
    except Exception:  # noqa: BLE001 - raising here would surface from the incident's session.commit()
        log.exception("starting the gas shutoff failed")


def _after_rollback(sync_session) -> None:
    if not sync_session.in_nested_transaction():
        sync_session.info.pop(_PENDING, None)


async def drain() -> None:
    """Wait for every in-flight shutoff (tests)."""
    while _tasks:
        await asyncio.gather(*list(_tasks), return_exceptions=True)


async def gas_supply(session: AsyncSession, building_id: str) -> GasSupplyOut:
    """open / closed when every valve agrees, partly_closed otherwise, no_valves without a valid one."""
    rows = (await session.execute(
        select(Node, Zone.label).join(Zone, Zone.id == Node.zone_id)
        .where(Node.building_id == building_id, Node.kind == "air")
    )).all()
    nodes = []
    for node, label in rows:
        state = gas_valve_state(_valve(node))
        if state is None:
            continue
        reason = _valve(node).get("reason")
        nodes.append(GasSupplyNodeOut(node_id=node.id, zone_id=node.zone_id, label=label, state=state,
                                      reason=reason if isinstance(reason, str) else None))
    nodes.sort(key=lambda n: (n.label, n.node_id))
    states = {n.state for n in nodes}
    overall = "no_valves" if not nodes else states.pop() if len(states) == 1 else "partly_closed"
    return GasSupplyOut(state=overall, nodes=nodes)
