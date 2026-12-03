"""Building intelligence & replay endpoints:
- GET /api/v1/buildings/{building_id}/spread
- GET /api/v1/buildings/{building_id}/live-evacuation
- GET /api/v1/buildings/{building_id}/rescue-priority
- GET /api/v1/incidents/{incident_id}/replay
"""

from __future__ import annotations

from dataclasses import asdict
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.analytics.rescue import ZoneRescueInput, rank_rescue_priorities, to_dicts as rescue_to_dicts
from app.analytics.spread import (
    HazardObservation,
    ZoneNode,
    forecast_spread,
    localize_bayesian,
)
from app.db import get_session
from app.detection.thresholds import Thresholds
from app.enums import Role
from app.models import (
    Building,
    Device,
    Incident,
    IncidentEvent,
    OccupancyEstimate,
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


async def _building_spread_data(session: AsyncSession, building_id: str) -> dict:
    zones = (await session.scalars(select(Zone).where(Zone.building_id == building_id).order_by(Zone.id))).all()
    nodes = {
        z.id: ZoneNode(id=z.id, label=z.label or z.id, x=float(z.pos_x or 0.0), y=float(z.pos_y or 0.0))
        for z in zones
    }
    open_incidents = (
        await session.scalars(
            select(Incident)
            .where(Incident.building_id == building_id, Incident.state.notin_(CLOSED_STATES))
            .order_by(Incident.opened_ts.desc())
        )
    ).all()
    if not open_incidents:
        return {
            "building_id": building_id,
            "incident_id": None,
            "hazard_type": None,
            "speed_mps": 0.0,
            "localization": None,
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

    inc = open_incidents[0]
    cutoff = datetime.now(timezone.utc) - RECENT_OBS
    readings = (
        await session.scalars(
            select(SensorReading)
            .where(
                SensorReading.building_id == building_id,
                SensorReading.sensor_type == inc.hazard_type,
                SensorReading.ts >= cutoff,
            )
            .order_by(SensorReading.ts.asc())
        )
    ).all()

    base = Thresholds.for_type(inc.hazard_type).detection if Thresholds.for_type(inc.hazard_type) else 1.0
    per_zone_peak: dict[str, tuple[float, float | None]] = {}
    for r in readings:
        ts_s = r.ts.timestamp() if r.ts else None
        cur = per_zone_peak.get(r.zone_id)
        if cur is None:
            per_zone_peak[r.zone_id] = (float(r.value), ts_s if r.value >= base else None)
        else:
            peak_v = max(cur[0], float(r.value))
            first_t = cur[1] if cur[1] is not None else (ts_s if r.value >= base else None)
            per_zone_peak[r.zone_id] = (peak_v, first_t)

    # Ensure the incident's primary zone is represented even if readings aged out
    if inc.primary_zone_id in nodes and inc.primary_zone_id not in per_zone_peak:
        per_zone_peak[inc.primary_zone_id] = (base * 1.5, inc.opened_ts.timestamp() if inc.opened_ts else None)

    observations = [
        HazardObservation(zone_id=zid, value=val, baseline=base, detected_ts=first_t)
        for zid, (val, first_t) in per_zone_peak.items()
    ]
    loc = localize_bayesian(nodes, [], observations)
    speed, forecast = forecast_spread(nodes, [], observations)
    return {
        "building_id": building_id,
        "incident_id": inc.id,
        "hazard_type": inc.hazard_type,
        "speed_mps": speed,
        "localization": {
            "source_zone_id": loc.source_zone_id,
            "source_label": nodes[loc.source_zone_id].label if loc.source_zone_id in nodes else loc.source_zone_id,
            "confidence": loc.confidence,
            "uncertainty_radius_m": loc.uncertainty_radius_m,
            "n_contributors": loc.n_contributors,
            "posteriors": [asdict(p) for p in loc.posteriors],
        },
        "forecast": [asdict(f) for f in forecast],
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
    res = compute_live_evacuation(compromised_zone_ids=compromised, imminent_zone_ids=imminent)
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

    open_incidents = (
        await session.scalars(
            select(Incident)
            .where(Incident.building_id == building_id, Incident.state.notin_(CLOSED_STATES))
            .order_by(Incident.opened_ts.desc())
        )
    ).all()
    primary = open_incidents[0] if open_incidents else None

    occ_svc = OccupancyService(session)
    per_zone_occ = await occ_svc.latest_per_zone(building_id)
    acc = await occ_svc.accounting(primary.id, building_id) if primary else None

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
        occ_est = int(round(per_zone_occ.get(z.id, 0.0)))
        hazard_lvl = "normal"
        if primary:
            if z.id in (primary.primary_zone_id, primary.est_source_zone_id):
                hazard_lvl = primary.state
            elif risk_by_zone.get(z.id) == "compromised":
                hazard_lvl = "alarm"
            elif risk_by_zone.get(z.id) == "imminent":
                hazard_lvl = "warning"
        needs_help = acc.needs_help if (acc and primary and z.id == primary.primary_zone_id) else 0
        inputs.append(
            ZoneRescueInput(
                zone_id=z.id,
                label=z.label or z.id,
                unaccounted=occ_est if (primary and (acc is None or acc.unaccounted > 0)) else 0,
                needs_help=needs_help,
                last_presence_ts=last_presence.get(z.id),
                node_offline_since_ts=offline_since.get(z.id),
                hazard_level=hazard_lvl,
                spread_eta_s=eta_by_zone.get(z.id),
                now_ts=now_ts,
            )
        )

    ranked = rank_rescue_priorities(inputs)
    return {
        "building_id": building_id,
        "incident_id": primary.id if primary else None,
        "priorities": rescue_to_dicts(ranked),
    }


@router.get("/incidents/{incident_id}/replay")
async def get_incident_replay(
    incident_id: str,
    _: Principal = Depends(require_roles(Role.hoa_manager, Role.dispatcher_external)),
    session: AsyncSession = Depends(get_session),
) -> dict:
    incident = await session.get(Incident, incident_id)
    if incident is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "incident not found")

    events = (
        await session.scalars(
            select(IncidentEvent)
            .where(IncidentEvent.incident_id == incident_id)
            .order_by(IncidentEvent.ts.asc())
        )
    ).all()
    triangulations = (
        await session.scalars(
            select(TriangulationSnapshot)
            .where(TriangulationSnapshot.incident_id == incident_id)
            .order_by(TriangulationSnapshot.ts.asc())
        )
    ).all()

    start_ts = incident.opened_ts or (events[0].ts if events else datetime.now(timezone.utc))
    end_ts = incident.resolved_ts or datetime.now(timezone.utc)
    readings = (
        await session.scalars(
            select(SensorReading)
            .where(
                SensorReading.building_id == incident.building_id,
                SensorReading.ts >= start_ts - timedelta(seconds=30),
                SensorReading.ts <= end_ts + timedelta(seconds=10),
            )
            .order_by(SensorReading.ts.asc())
            .limit(400)
        )
    ).all()

    # Collect unique timeline ticks from events + triangulations + sampled readings
    ticks: list[tuple[datetime, str, str | None]] = []
    for e in events:
        ticks.append((e.ts, e.to_state, e.reason))
    if not ticks:
        ticks.append((start_ts, incident.state, "opened"))
    # Add intermediate reading ticks (max ~24 frames total for smooth scrubbing)
    if readings:
        step = max(1, len(readings) // 16)
        for r in readings[::step]:
            ticks.append((r.ts, incident.state, f"{r.sensor_type}:{r.zone_id}"))
    ticks.sort(key=lambda x: x[0])

    # Deduplicate ticks closer than 1 second
    deduped: list[tuple[datetime, str, str | None]] = []
    for ts, st, reason in ticks:
        if not deduped or abs((ts - deduped[-1][0]).total_seconds()) >= 1.0:
            deduped.append((ts, st, reason))

    frames = []
    t0 = deduped[0][0].timestamp()
    for idx, (ts, st, reason) in enumerate(deduped):
        zone_levels: dict[str, str] = {}
        sensor_values: dict[str, float] = {}
        for r in readings:
            if r.ts <= ts:
                zone_levels[r.zone_id] = r.edge_state or "normal"
                sensor_values[f"{r.zone_id}:{r.sensor_type}"] = round(float(r.value), 2)
        # Latest triangulation snapshot up to ts
        tri = None
        for snap in triangulations:
            if snap.ts <= ts:
                tri = snap
        src = tri.source_zone_id if tri else incident.est_source_zone_id or incident.primary_zone_id
        conf = float(tri.confidence) if tri else float(incident.triangulation_confidence or 0.35)
        n_contrib = tri.n_contributors if tri else 1
        radius = round(max(1.8, 7.0 / (max(1, n_contrib) ** 0.5) * (1.15 - 0.5 * conf)), 1)

        frames.append({
            "index": idx,
            "ts": ts.isoformat(),
            "elapsed_s": max(0, int(round(ts.timestamp() - t0))),
            "incident_state": st,
            "event_reason": reason,
            "zone_levels": zone_levels,
            "sensor_values": sensor_values,
            "source_zone_id": src,
            "confidence": round(conf, 3),
            "uncertainty_radius_m": radius,
        })

    return {
        "incident_id": incident_id,
        "building_id": incident.building_id,
        "hazard_type": incident.hazard_type,
        "frame_count": len(frames),
        "frames": frames,
    }
