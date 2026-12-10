"""Demo Director API: 1-click multi-stage competition scenarios for demo building `bld_007`.

Only operates on `bld_007` (Demo mode), never on `bld_live`. Broadcasts live WebSocket
updates so Manager, Dispatch, Sensors, and Floor Plan react instantaneously.
"""

from __future__ import annotations

import json
import logging
from datetime import datetime, timedelta, timezone
from secrets import randbits, token_hex

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app import commands, demo_ack
from app.config import settings
from app.db import get_session
from app.enums import Role
from app.ingestion import broker
from app.ingestion.hardware import gas_valve_state
from app.ingestion.pipeline import ingest_telemetry
from app.mode import building_for, get_mode
from app.models import Device, Incident, IncidentEvent, Node, OccupancyEstimate, SignatureAssessmentRow
from app.realtime.ws import manager
from app.schemas import Location, TelemetryPayload
from app.security import Principal, require_roles

router = APIRouter(prefix="/api/v1/demo", tags=["demo"])

log = logging.getLogger("canary.demo")

DEMO_BUILDING = "bld_007"
CONTROL_TOPIC = "canary/demo-sim/control"
ACK_TIMEOUT_S = 2.0  # how long the Director waits for the simulator before it plays the script
DEMO_ACTOR = "system:demo"
CLOSED_STATES = frozenset({"resolution", "false_alarm", "normal"})

SCENARIOS = [
    {
        "id": "cooking_false_alarm",
        "title_en": "Cooking Spike",
        "title_ro": "Vârf la gătit",
        "summary_en": "Simulates a brief gas reading spike in the kitchen with a scripted cooking label.",
        "summary_ro": "Simulează un vârf scurt al senzorului de gaz din bucătărie, etichetat ca gătit în scenariu.",
        "title_de": "Kochspitze",
        "summary_de": "Simuliert eine kurze Spitze des Gaswerts in der Küche mit einem vorgegebenen Koch-Label.",
        "severity": "warning",
    },
    {
        "id": "smouldering_fire_spread",
        "title_en": "Smouldering Fire + Spread + Offline Node",
        "title_ro": "Incendiu mocnit + Propagare + Senzor offline",
        "summary_en": "CO rises in Bedroom & Boiler while Bedroom presence node goes offline — showcases spread ETA, live rerouting, and #1 rescue priority.",
        "summary_ro": "CO crește în Dormitor și Centrală iar senzorul de prezență din Dormitor cade — demonstrează propagarea, rerutarea și prioritatea #1 de salvare.",
        "title_de": "Schwelbrand + Ausbreitung + Knoten offline",
        "summary_de": "CO steigt in Schlafzimmer und Heizraum, während der Anwesenheitsknoten im Schlafzimmer ausfällt — zeigt Ausbreitungsprognose, Live-Umleitung und Rettungspriorität Nr. 1.",
        "severity": "evacuation",
    },
    {
        "id": "gas_leak_corroborated",
        "title_en": "Corroborated Gas Leak (Triangulation)",
        "title_ro": "Scurgere de gaz coroborată (Triangulare)",
        "summary_en": "Kitchen + Boiler gas sensors both trip in sequence — shows triangulation halo tightening from 1 to 2 sensors.",
        "summary_ro": "Senzorii de gaz din Bucătărie și Centrală se declanșează în secvență — halo-ul de triangulare se strânge pe sursă.",
        "title_de": "Bestätigtes Gasleck (Triangulation)",
        "summary_de": "Die Gassensoren in Küche und Heizraum lösen nacheinander aus — der Triangulationshalo zieht sich von 1 auf 2 Sensoren zusammen.",
        "severity": "alarm",
    },
    {
        "id": "water_leak_cascade",
        "title_en": "Water Leak Cascade",
        "title_ro": "Scurgere de apă în cascadă",
        "summary_en": "Kitchen water probe trips on Floor 3 — activates vertical floor-below impact alerts.",
        "summary_ro": "Sonda de apă din Bucătărie (Etaj 3) se declanșează — activează alertele de impact pe etajele inferioare.",
        "title_de": "Wasserleck-Kaskade",
        "summary_de": "Die Wassersonde in der Küche (Etage 3) löst aus — aktiviert Warnungen für die darunterliegenden Etagen.",
        "severity": "warning",
    },
    {
        "id": "earthquake",
        "title_en": "Earthquake (building-wide shaking + gas shutoff)",
        "title_ro": "Cutremur (seism în toată clădirea + închiderea gazului)",
        "summary_en": "Shakes every room of the demo building: one building-wide earthquake incident, alerts to phones, the monitoring centre notified and gas shut off on the simulated valves.",
        "summary_ro": "Scutură toate camerele clădirii demo: un singur incident seismic, alerte pe telefoane, dispeceratul anunțat și gazul oprit pe robinetele simulate.",
        "title_de": "Erdbeben (Erschütterung im ganzen Gebäude + Gasabsperrung)",
        "summary_de": "Erschüttert jeden Raum des Demo-Gebäudes: ein gebäudeweiter Erdbebenvorfall, Warnungen an die Telefone, Leitstelle benachrichtigt und Gas an den simulierten Ventilen abgesperrt.",
        "severity": "alarm",
    },
    {
        "id": "reset_demo",
        "title_en": "Reset Demo to All-Clear",
        "title_ro": "Resetează Demo la Normal",
        "summary_en": "Resolves all open demo incidents and brings all demo devices back online.",
        "summary_ro": "Rezolvă toate incidentele demo active și readuce toți senzorii online.",
        "title_de": "Demo zurücksetzen (alles in Ordnung)",
        "summary_de": "Behebt alle offenen Demo-Vorfälle und bringt alle Demo-Geräte wieder online.",
        "severity": "normal",
    },
]


@router.get("/scenarios")
async def list_demo_scenarios(
    _: Principal = Depends(require_roles(Role.hoa_manager, Role.dispatcher_external)),
) -> dict:
    return {"building_id": DEMO_BUILDING, "scenarios": SCENARIOS}


async def _push(
    session: AsyncSession,
    *,
    device_id: str,
    sensor_type: str,
    zone_id: str,
    unit_id: str,
    value: float,
    units: str,
    edge_state: str,
    ts: datetime,
    seq: int,
) -> str | None:
    payload = TelemetryPayload(
        schema="canary.telemetry.v1",
        device_id=device_id,
        sensor_type=sensor_type,
        location=Location(
            building_id=DEMO_BUILDING,
            floor_id="flr_03",
            unit_id=unit_id,
            zone_id=zone_id,
        ),
        value=value,
        units=units,
        edge_state=edge_state,
        epoch=1,
        seq=seq,
    )
    result = await ingest_telemetry(session, payload, dedupe=False, received_ts=ts, commit=False)
    return result.incident_id


async def _demo_air_nodes(session: AsyncSession) -> list[Node]:
    """Online air nodes of the demo building that belong to the demo simulator."""
    rows = await session.scalars(
        select(Node).where(Node.building_id == DEMO_BUILDING, Node.kind == "air", Node.online.is_(True))
        .order_by(Node.id)
    )
    return [n for n in rows.all() if n.mqtt_base.startswith(settings.demo_base_prefix)]


async def _publish_control(scenario: str, request_id: str | None = None) -> bool:
    """Send the simulator a scenario change (QoS 1); False when the broker is not connected."""
    body = {"scenario": scenario, "rooms": "all"}
    if request_id is not None:
        body["request_id"] = request_id
    try:
        await broker.publish(CONTROL_TOPIC, json.dumps(body), qos=1, retain=False)
    except broker.BrokerUnavailable:
        return False
    return True


@router.post("/scenarios/{scenario_id}")
async def run_demo_scenario(
    scenario_id: str,
    _: Principal = Depends(require_roles(Role.hoa_manager, Role.dispatcher_external)),
    session: AsyncSession = Depends(get_session),
) -> dict:
    if await get_mode(session) != "demo" or building_for("demo") != DEMO_BUILDING:
        raise HTTPException(status.HTTP_409_CONFLICT, "scenario requires the seeded Demo building in Demo mode")

    valid_ids = {s["id"] for s in SCENARIOS}
    if scenario_id not in valid_ids:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"unknown scenario: {scenario_id}")

    now = datetime.now(timezone.utc)
    seq_base = randbits(57) << 6

    if scenario_id == "reset_demo":
        # Simulator first: its rooms go quiet at once (no seismic clear hold), so no danger
        # heartbeat arrives after the incidents below are resolved to open a new one.
        await _publish_control("normal")
        open_incs = (
            await session.scalars(
                select(Incident).where(
                    Incident.building_id == DEMO_BUILDING,
                    Incident.state.notin_(CLOSED_STATES),
                )
            )
        ).all()
        for inc in open_incs:
            prev = inc.state
            inc.state = "resolution"
            inc.resolved_ts = now
            session.add(IncidentEvent(
                incident_id=inc.id,
                from_state=prev,
                to_state="resolution",
                reason="demo_reset",
                ts=now,
            ))
        devs = (await session.scalars(select(Device).where(Device.building_id == DEMO_BUILDING))).all()
        for d in devs:
            d.status = "online"
            d.last_seen_ts = now
        await session.commit()
        for node in await _demo_air_nodes(session):
            if gas_valve_state((node.last_status or {}).get("gas_valve")) != "closed":
                continue
            if await commands.too_soon(session, node.id):
                continue
            try:
                await commands.send(session, node, "OPEN", DEMO_ACTOR)
            except broker.BrokerUnavailable:
                break
        await manager.broadcast(DEMO_BUILDING, {"type": "incident", "action": "demo_reset"})
        return {"ok": True, "scenario_id": scenario_id, "resolved": len(open_incs)}

    if scenario_id == "cooking_false_alarm":
        existing = await session.scalar(select(Incident.id).where(
            Incident.building_id == DEMO_BUILDING, Incident.hazard_type == "combustible_gas",
            Incident.state.notin_(CLOSED_STATES),
        ).limit(1))
        incident_id = await _push(
            session, device_id="dev_gas_kitchen", sensor_type="combustible_gas",
            zone_id="zone_kitchen", unit_id="unit_0312", value=1800, units="ppm",
            edge_state="warn", ts=now - timedelta(seconds=50), seq=seq_base + 1,
        )
        await _push(
            session, device_id="dev_gas_kitchen", sensor_type="combustible_gas",
            zone_id="zone_kitchen", unit_id="unit_0312", value=600, units="ppm",
            edge_state="normal", ts=now, seq=seq_base + 2,
        )
        if incident_id and incident_id != existing:
            session.add(SignatureAssessmentRow(
                incident_id=incident_id,
                node_id="dev_gas_kitchen",
                label="cooking",
                confidence=0.84,
                scores={"cooking": 0.84, "steam": 0.08, "normal": 0.08},
                evidence=["demo_scenario"],
                ts=now,
            ))
        await session.commit()
        await manager.broadcast(DEMO_BUILDING, {"type": "incident", "action": scenario_id})
        return {"ok": True, "scenario_id": scenario_id}

    if scenario_id == "smouldering_fire_spread":
        # 1. Presence detected in bedroom 90s ago, then bedroom sensor goes offline
        session.add(OccupancyEstimate(
            building_id=DEMO_BUILDING, zone_id="zone_bedroom", persons_est=2.0, confidence=0.85,
            ts=now - timedelta(seconds=90),
        ))
        session.add(OccupancyEstimate(
            building_id=DEMO_BUILDING, zone_id="zone_hallway", persons_est=1.0, confidence=0.75,
            ts=now - timedelta(seconds=45),
        ))
        # 2. CO rises first in bedroom, then spreads to boiler/hallway
        await _push(
            session, device_id="dev_co_bedroom", sensor_type="co",
            zone_id="zone_bedroom", unit_id="unit_0312", value=120, units="ppm",
            edge_state="alarm", ts=now - timedelta(seconds=75), seq=seq_base + 10,
        )
        await _push(
            session, device_id="dev_co_boiler", sensor_type="co",
            zone_id="zone_boiler", unit_id="common", value=55, units="ppm",
            edge_state="warn", ts=now - timedelta(seconds=15), seq=seq_base + 11,
        )
        # 3. Mark bedroom presence node offline right after presence (critical rescue signal!)
        bed_dev = await session.get(Device, "dev_presence_bedroom")
        if bed_dev:
            bed_dev.status = "offline"
            bed_dev.last_seen_ts = now - timedelta(seconds=60)
        # 4. Attach smouldering_fire signature assessment
        inc = (
            await session.scalars(
                select(Incident)
                .where(Incident.building_id == DEMO_BUILDING, Incident.hazard_type == "co")
                .order_by(Incident.opened_ts.desc()).limit(1)
            )
        ).first()
        if inc:
            session.add(SignatureAssessmentRow(
                incident_id=inc.id,
                node_id="dev_co_bedroom",
                label="smouldering_fire",
                confidence=0.89,
                scores={"smouldering_fire": 0.89, "flaming_fire": 0.07, "cooking": 0.04},
                evidence=["co_and_pm_rising", "sustained_no_decay"],
                shadow_label="smouldering_fire",
                shadow_confidence=0.86,
                model_version="signature_model_v1",
                ts=now,
            ))
        await session.commit()
        await manager.broadcast(DEMO_BUILDING, {"type": "incident", "action": scenario_id})
        return {"ok": True, "scenario_id": scenario_id}

    if scenario_id == "gas_leak_corroborated":
        await _push(
            session, device_id="dev_gas_kitchen", sensor_type="combustible_gas",
            zone_id="zone_kitchen", unit_id="unit_0312", value=6200, units="ppm",
            edge_state="alarm", ts=now - timedelta(seconds=40), seq=seq_base + 20,
        )
        await _push(
            session, device_id="dev_gas_boiler", sensor_type="combustible_gas",
            zone_id="zone_boiler", unit_id="common", value=2600, units="ppm",
            edge_state="warn", ts=now, seq=seq_base + 21,
        )
        await session.commit()
        await manager.broadcast(DEMO_BUILDING, {"type": "incident", "action": scenario_id})
        return {"ok": True, "scenario_id": scenario_id}

    if scenario_id == "earthquake":
        sim_present = any(
            isinstance((n.last_status or {}).get("seismic"), dict) for n in await _demo_air_nodes(session)
        )
        request_id = token_hex(8)
        if sim_present and await demo_ack.send_and_wait(
            request_id, lambda: _publish_control("earthquake", request_id), ACK_TIMEOUT_S
        ):
            return {"ok": True, "scenario_id": scenario_id, "mode": "simulator"}
        script = [
            ("dev_seismic_kitchen", "zone_kitchen", "unit_0312", 0.03, "normal", 6),
            ("dev_seismic_kitchen", "zone_kitchen", "unit_0312", 0.08, "warn", 5),
            ("dev_seismic_kitchen", "zone_kitchen", "unit_0312", 0.22, "alarm", 4),
            ("dev_seismic_hallway", "zone_hallway", "common", 0.19, "alarm", 3),
            ("dev_seismic_boiler", "zone_boiler", "common", 0.24, "alarm", 2),
        ]
        for i, (device_id, zone_id, unit_id, value, edge, ago) in enumerate(script):
            await _push(
                session, device_id=device_id, sensor_type="seismic", zone_id=zone_id, unit_id=unit_id,
                value=value, units="g", edge_state=edge, ts=now - timedelta(seconds=ago), seq=seq_base + 40 + i,
            )
        await session.commit()
        await manager.broadcast(DEMO_BUILDING, {"type": "incident", "action": scenario_id})
        return {"ok": True, "scenario_id": scenario_id, "mode": "script"}

    if scenario_id == "water_leak_cascade":
        await _push(
            session, device_id="dev_leak_kitchen", sensor_type="water_leak",
            zone_id="zone_kitchen", unit_id="unit_0312", value=1.0, units="bool",
            edge_state="alarm", ts=now, seq=seq_base + 30,
        )
        await session.commit()
        await manager.broadcast(DEMO_BUILDING, {"type": "incident", "action": scenario_id})
        return {"ok": True, "scenario_id": scenario_id}

    return {"ok": False, "scenario_id": scenario_id}
