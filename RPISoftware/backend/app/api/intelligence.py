"""Building intelligence & replay endpoints:
- GET /api/v1/buildings/{building_id}/spread
- GET /api/v1/buildings/{building_id}/live-evacuation
- GET /api/v1/buildings/{building_id}/rescue-priority
- GET /api/v1/incidents/{incident_id}/replay
"""

from __future__ import annotations

from collections import defaultdict
from dataclasses import asdict
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.analytics.rescue import HAZARD_WEIGHT, ZoneRescueInput, rank_rescue_priorities, to_dicts as rescue_to_dicts
from app.analytics.spread import (
    HazardObservation,
    SpreadForecastItem,
    ZoneNode,
    forecast_spread,
    localize_bayesian,
)
from app.db import get_session
from app.detection.thresholds import thresholds_for
from app.enums import OCCUPANCY_SENSOR_TYPES, CheckInStatus, IncidentState, Role, SensorType
from app.models import (
    Building,
    CheckIn,
    Device,
    Incident,
    IncidentEvent,
    OccupancyEstimate,
    ResidentUnit,
    SensorReading,
    TriangulationSnapshot,
    Zone,
)
from app.occupancy.service import OccupancyService
from app.scenario.live_evacuation import compute_live_evacuation, to_dict as evac_to_dict
from app.security import Principal, require_roles

router = APIRouter(prefix="/api/v1", tags=["intelligence"])

CLOSED_STATES = frozenset({"resolution", "false_alarm", "normal"})
RECENT_OBS = timedelta(minutes=20)
OFFLINE_AFTER = timedelta(minutes=3)


async def _active_incidents(session: AsyncSession, building_id: str) -> list[Incident]:
    return list(await session.scalars(
        select(Incident)
        .where(Incident.building_id == building_id, Incident.state.notin_(CLOSED_STATES))
        .order_by(Incident.opened_ts.desc(), Incident.id)
    ))


def _observations(incident: Incident, readings: list[SensorReading]) -> list[HazardObservation]:
    try:
        thresholds = thresholds_for(SensorType(incident.hazard_type))
    except ValueError:
        thresholds = None

    per_zone: dict[str, HazardObservation] = {}
    for r in readings:
        ratio = r.value / thresholds.detection if thresholds and r.units == thresholds.units else 0.0
        if r.edge_state in ("warn", "alarm"):
            ratio = max(ratio, 1.0)
        if ratio < 1:
            continue
        previous = per_zone.get(r.zone_id)
        per_zone[r.zone_id] = HazardObservation(
            r.zone_id, max(ratio, previous.value) if previous else ratio, 1.0,
            previous.detected_ts if previous else r.ts.timestamp(),
        )
    if incident.primary_zone_id and incident.primary_zone_id not in per_zone:
        per_zone[incident.primary_zone_id] = HazardObservation(
            incident.primary_zone_id, 1.0, 1.0, incident.opened_ts.timestamp(),
        )
    return list(per_zone.values())


async def _building_spread_data(session: AsyncSession, building_id: str) -> dict:
    zones = (await session.scalars(select(Zone).where(Zone.building_id == building_id).order_by(Zone.id))).all()
    nodes = {
        z.id: ZoneNode(id=z.id, label=z.label or z.id, x=float(z.pos_x or 0.0), y=float(z.pos_y or 0.0))
        for z in zones
    }
    open_incidents = await _active_incidents(session, building_id)
    if not open_incidents:
        return {
            "building_id": building_id,
            "incident_id": None,
            "hazard_type": None,
            "speed_mps": 0.0,
            "localization": None,
            "hazard_zone_ids": [],
            "forecast": [
                {
                    "zone_id": n.id,
                    "label": n.label,
                    "current_state": "clear",
                    "eta_seconds": None,
                    "risk": "clear",
                    "from_zone_id": None,
                }
                for n in sorted(nodes.values(), key=lambda x: x.id)
            ],
        }

    cutoff = datetime.now(timezone.utc) - RECENT_OBS
    readings = (
        await session.scalars(
            select(SensorReading)
            .where(
                SensorReading.building_id == building_id,
                SensorReading.sensor_type.in_({inc.hazard_type for inc in open_incidents}),
                SensorReading.ts >= cutoff,
            )
            .order_by(SensorReading.ts, SensorReading.id)
        )
    ).all()

    primary = open_incidents[0]
    best: dict[str, SpreadForecastItem] = {}
    hazard_zones: set[str] = set()
    speed = 0.0
    loc = None
    for inc in open_incidents:
        observations = _observations(inc, [
            r for r in readings if r.sensor_type == inc.hazard_type
        ])
        hazard_zones.update(o.zone_id for o in observations)
        hazard_zones.update(inc.affected_zone_ids or [])
        if inc.est_source_zone_id:
            hazard_zones.add(inc.est_source_zone_id)
        incident_speed, forecast = forecast_spread(nodes, [], [o for o in observations if o.zone_id in nodes])
        if inc is primary:
            speed = incident_speed
            loc = localize_bayesian(nodes, [], observations)
        for item in forecast:
            current = best.get(item.zone_id)
            if current is None or (
                item.eta_seconds is not None
                and (current.eta_seconds is None or item.eta_seconds < current.eta_seconds)
            ):
                best[item.zone_id] = item
    return {
        "building_id": building_id,
        "incident_id": primary.id,
        "hazard_type": primary.hazard_type,
        "speed_mps": speed,
        "hazard_zone_ids": sorted(hazard_zones),
        "localization": {
            "source_zone_id": loc.source_zone_id,
            "source_label": nodes[loc.source_zone_id].label if loc.source_zone_id in nodes else loc.source_zone_id,
            "confidence": loc.confidence,
            "uncertainty_radius_m": loc.uncertainty_radius_m,
            "n_contributors": loc.n_contributors,
            "posteriors": [asdict(p) for p in loc.posteriors],
        } if loc else None,
        "forecast": [asdict(f) for f in sorted(
            best.values(), key=lambda f: (f.eta_seconds is None, f.eta_seconds or 0, f.zone_id)
        )],
    }


@router.get("/buildings/{building_id}/spread")
async def get_building_spread(
    building_id: str,
    _: Principal = Depends(require_roles(Role.hoa_manager, Role.dispatcher_external)),
    session: AsyncSession = Depends(get_session),
) -> dict:
    if await session.get(Building, building_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "building not found")
    return await _building_spread_data(session, building_id)


@router.get("/buildings/{building_id}/live-evacuation")
async def get_live_evacuation(
    building_id: str,
    _: Principal = Depends(require_roles(Role.hoa_manager, Role.dispatcher_external)),
    session: AsyncSession = Depends(get_session),
) -> dict:
    if await session.get(Building, building_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "building not found")
    spread = await _building_spread_data(session, building_id)
    compromised = [f["zone_id"] for f in spread["forecast"] if f["risk"] == "compromised"]
    imminent = [f["zone_id"] for f in spread["forecast"] if f["risk"] == "imminent"]
    res = compute_live_evacuation(
        building_id=building_id, building_zone_ids={f["zone_id"] for f in spread["forecast"]},
        compromised_zone_ids=compromised, imminent_zone_ids=imminent, hazard_zone_ids=spread["hazard_zone_ids"],
    )
    return {"building_id": building_id, "incident_id": spread["incident_id"], **evac_to_dict(res)}


@router.get("/buildings/{building_id}/rescue-priority")
async def get_rescue_priority(
    building_id: str,
    _: Principal = Depends(require_roles(Role.hoa_manager, Role.dispatcher_external)),
    session: AsyncSession = Depends(get_session),
) -> dict:
    if await session.get(Building, building_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "building not found")

    now = datetime.now(timezone.utc)
    now_ts = now.timestamp()
    zones = (await session.scalars(select(Zone).where(Zone.building_id == building_id))).all()
    devices = (await session.scalars(select(Device).where(Device.building_id == building_id))).all()
    spread = await _building_spread_data(session, building_id)
    eta_by_zone = {f["zone_id"]: f["eta_seconds"] for f in spread["forecast"]}
    risk_by_zone = {f["zone_id"]: f["risk"] for f in spread["forecast"]}

    open_incidents = await _active_incidents(session, building_id)
    primary = open_incidents[0] if open_incidents else None

    occ_svc = OccupancyService(session)
    per_zone_occ = await occ_svc.latest_per_zone(building_id)
    mapped_units = {zone.unit_id for zone in zones}
    needs_help_by_unit: dict[str | None, set[str]] = defaultdict(set)
    no_response_by_unit: dict[str | None, set[str]] = defaultdict(set)
    if open_incidents:
        rows = await session.execute(
            select(CheckIn, ResidentUnit.unit_id)
            .outerjoin(
                ResidentUnit,
                (ResidentUnit.user_id == CheckIn.user_id) & (ResidentUnit.building_id == building_id),
            )
            .where(CheckIn.incident_id.in_([inc.id for inc in open_incidents]))
            .order_by(CheckIn.ts.desc(), CheckIn.id.desc())
        )
        latest: dict[tuple[str, str], tuple[CheckIn, set[str]]] = {}
        for checkin, unit_id in rows:
            if checkin.user_id is None:
                continue
            current, units = latest.setdefault((checkin.incident_id, checkin.user_id), (checkin, set()))
            if current.id == checkin.id and unit_id is not None:
                units.add(unit_id)
        for (_, user_id), (checkin, units) in latest.items():
            unit_id = checkin.unit_id
            if unit_id not in units:
                unit_id = next(iter(units)) if len(units) == 1 else None
            if unit_id not in mapped_units:
                unit_id = None
            if checkin.status == CheckInStatus.needs_help:
                needs_help_by_unit[unit_id].add(user_id)
            elif checkin.status == CheckInStatus.no_response:
                no_response_by_unit[unit_id].add(user_id)

    hazards_by_zone: dict[str, str] = {}
    for inc in open_incidents:
        for zone_id in {inc.primary_zone_id, inc.est_source_zone_id, *(inc.affected_zone_ids or [])}:
            if zone_id and HAZARD_WEIGHT.get(inc.state, 0) > HAZARD_WEIGHT.get(hazards_by_zone.get(zone_id, ""), 0):
                hazards_by_zone[zone_id] = inc.state

    # Latest presence timestamps per zone
    occ_rows = (
        await session.scalars(
            select(OccupancyEstimate)
            .where(OccupancyEstimate.building_id == building_id, OccupancyEstimate.persons_est > 0)
            .order_by(OccupancyEstimate.ts.desc())
            .limit(200)
        )
    ).all()
    last_presence: dict[str, float] = {}
    for row in occ_rows:
        if row.zone_id not in last_presence and row.ts:
            last_presence[row.zone_id] = row.ts.timestamp()

    # Offline / stale devices per zone
    offline_since: dict[str, float] = {}
    for d in devices:
        is_off = d.status == "offline" or (d.last_seen_ts is not None and (now - d.last_seen_ts) > OFFLINE_AFTER)
        if is_off and d.zone_id:
            ts_val = d.last_seen_ts.timestamp() if d.last_seen_ts else now_ts - 60.0
            offline_since[d.zone_id] = max(offline_since.get(d.zone_id, 0.0), ts_val)

    inputs: list[ZoneRescueInput] = []
    for z in zones:
        hazard_lvl = hazards_by_zone.get(z.id) or {
            "compromised": "alarm", "imminent": "warning",
        }.get(risk_by_zone.get(z.id), "normal")
        needs_help = needs_help_by_unit[z.unit_id]
        inputs.append(
            ZoneRescueInput(
                zone_id=z.id,
                label=z.label or z.id,
                unaccounted=len(no_response_by_unit[z.unit_id] - needs_help),
                needs_help=len(needs_help),
                last_presence_ts=last_presence.get(z.id),
                node_offline_since_ts=offline_since.get(z.id),
                hazard_level=hazard_lvl,
                spread_eta_s=eta_by_zone.get(z.id),
                now_ts=now_ts,
                occupancy_estimate=round(per_zone_occ[z.id]) if z.id in per_zone_occ else None,
            )
        )

    unknown_help = needs_help_by_unit[None]
    unknown_no_response = no_response_by_unit[None] - unknown_help
    if unknown_help or unknown_no_response:
        inputs.append(ZoneRescueInput(
            zone_id=None,
            label="Unknown location",
            unaccounted=len(unknown_no_response),
            needs_help=len(unknown_help),
            last_presence_ts=None,
            node_offline_since_ts=None,
            hazard_level="normal",
            spread_eta_s=None,
            now_ts=now_ts,
        ))

    ranked = rank_rescue_priorities(inputs)
    return {
        "building_id": building_id,
        "incident_id": primary.id if primary else None,
        "priorities": rescue_to_dicts(ranked),
    }


@router.get("/incidents/{incident_id}/replay")
async def get_incident_replay(
    incident_id: str,
    principal: Principal = Depends(require_roles(Role.hoa_manager, Role.dispatcher_external)),
    session: AsyncSession = Depends(get_session),
) -> dict:
    incident = await session.get(Incident, incident_id)
    if incident is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "incident not found")

    events = (
        await session.scalars(
            select(IncidentEvent)
            .where(IncidentEvent.incident_id == incident_id)
            .order_by(IncidentEvent.ts, IncidentEvent.id)
        )
    ).all()
    state_order = {state.value: idx for idx, state in enumerate(IncidentState)}
    events = sorted(events, key=lambda e: (e.ts, state_order.get(e.from_state, len(state_order))))
    triangulations = (
        await session.scalars(
            select(TriangulationSnapshot)
            .where(TriangulationSnapshot.incident_id == incident_id)
            .order_by(TriangulationSnapshot.ts, TriangulationSnapshot.id)
        )
    ).all()

    start_ts = incident.opened_ts or (events[0].ts if events else datetime.now(timezone.utc))
    end_ts = incident.resolved_ts or datetime.now(timezone.utc)
    query = select(SensorReading).where(
        SensorReading.building_id == incident.building_id,
        SensorReading.ts >= start_ts - timedelta(seconds=30),
        SensorReading.ts <= end_ts,
    )
    if principal.role == Role.dispatcher_external:
        # Match /nodes/{id}/history: dispatcher history excludes raw presence.
        query = query.where(SensorReading.sensor_type.not_in([t.value for t in OCCUPANCY_SENSOR_TYPES]))
    readings = await session.stream_scalars(
        query.order_by(SensorReading.ts, SensorReading.id).execution_options(yield_per=400)
    )

    transitions = {event.ts: event for event in events}
    ticks = set(transitions)
    ticks.update(start_ts + (end_ts - start_ts) * (step / 16) for step in range(17))

    frames = []
    state = events[0].from_state if events else incident.state
    zone_levels: dict[str, str] = {}
    sensor_values: dict[str, float] = {}
    snapshots = iter(triangulations)
    next_snapshot = next(snapshots, None)
    tri = None
    try:
        reading = await anext(readings, None)
        for idx, ts in enumerate(sorted(ticks)):
            event = transitions.get(ts)
            if event:
                state = event.to_state
            while reading is not None and reading.ts <= ts:
                zone_levels[reading.zone_id] = reading.edge_state or "normal"
                sensor_values[f"{reading.zone_id}:{reading.sensor_type}"] = round(float(reading.value), 2)
                reading = await anext(readings, None)
            while next_snapshot is not None and next_snapshot.ts <= ts:
                tri = next_snapshot
                next_snapshot = next(snapshots, None)
            conf = float(tri.confidence) if tri else 0.0
            radius = 0.0
            if tri:
                radius = round(max(1.8, 7.0 / (max(1, tri.n_contributors) ** 0.5) * (1.15 - 0.5 * conf)), 1)
            frames.append({
                "index": idx,
                "ts": ts.isoformat(),
                "elapsed_s": max(0, round((ts - start_ts).total_seconds())),
                "incident_state": state,
                "event_reason": event.reason if event else None,
                "zone_levels": zone_levels.copy(),
                "sensor_values": sensor_values.copy(),
                "source_zone_id": tri.source_zone_id if tri else None,
                "confidence": round(conf, 3),
                "uncertainty_radius_m": radius,
            })
    finally:
        await readings.close()

    return {
        "incident_id": incident_id,
        "building_id": incident.building_id,
        "hazard_type": incident.hazard_type,
        "frame_count": len(frames),
        "frames": frames,
    }
