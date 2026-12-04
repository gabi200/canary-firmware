"""Seismic incidents: peak tracking, latching once alarmed, no false-alarm/signature classifiers."""

from __future__ import annotations

from app.db import SessionLocal
from app.enums import EdgeState, SensorType
from app.incidents.service import IncidentService
from tests.conftest import auth_token

BLD = "bld_007"


async def _quake(svc: IncidentService, device: str, zone: str, value: float, edge: EdgeState):
    return await svc.handle_hazard_reading(
        building_id=BLD, zone_id=zone, device_id=device,
        sensor_type=SensorType.seismic, value=value, edge_state=edge,
    )


async def _t1(svc, value, edge=EdgeState.alarm):
    return await _quake(svc, "t1:seismic", "zone_kitchen", value, edge)


async def _t2(svc, value, edge=EdgeState.alarm):
    return await _quake(svc, "t2:seismic", "zone_hallway", value, edge)


async def test_single_bump_clears_itself(client):
    async with SessionLocal() as session:
        svc = IncidentService(session)
        inc = await _t1(svc, 0.2)
        assert inc.state == "verification"
        for _ in range(3):
            inc = await _t1(svc, 0.005, EdgeState.normal)
        assert inc.state == "false_alarm"
        await session.commit()


async def test_two_nodes_escalate_and_latch(client):
    async with SessionLocal() as session:
        svc = IncidentService(session)
        await _t1(svc, 0.2)
        inc = await _t2(svc, 0.2)
        assert inc.state == "escalation"
        assert inc.severity == "critical"
        assert inc.peak_value == 0.2
        for _ in range(10):
            await _t1(svc, 0.005, EdgeState.normal)
            inc = await _t2(svc, 0.005, EdgeState.normal)
        assert inc.state == "escalation"
        assert inc.clear_count == 0
        await session.commit()

    headers = {"Authorization": f"Bearer {await auth_token(client, 'mihai')}"}
    resp = await client.get(f"/api/v1/incidents/{inc.id}", headers=headers)
    assert resp.status_code == 200, resp.text
    assert resp.json()["peak_value"] == 0.2


async def test_peak_carries_escalation(client):
    async with SessionLocal() as session:
        svc = IncidentService(session)
        inc = await _t1(svc, 0.2)
        assert inc.state == "verification"
        inc = await _t2(svc, 0.08, EdgeState.warn)
        assert inc.state == "escalation"
        await session.commit()


async def test_aftershock_after_resolve_opens_new_incident(client):
    async with SessionLocal() as session:
        svc = IncidentService(session)
        await _t1(svc, 0.2)
        first = await _t2(svc, 0.2)
        assert first.state == "escalation"
        first_id = first.id
        await svc.resolve(first_id, "usr_mihai")
        await _t1(svc, 0.2)
        second = await _t2(svc, 0.2)
        assert second.id != first_id
        assert second.state == "escalation"
        await session.commit()


async def test_gas_incident_still_clears(client):
    async with SessionLocal() as session:
        svc = IncidentService(session)
        inc = await svc.handle_hazard_reading(
            building_id=BLD, zone_id="zone_kitchen", device_id="dev_gas_kitchen",
            sensor_type=SensorType.combustible_gas, value=6000, edge_state=EdgeState.alarm,
        )
        assert inc.state == "evacuation"
        for _ in range(3):
            inc = await svc.handle_hazard_reading(
                building_id=BLD, zone_id="zone_kitchen", device_id="dev_gas_kitchen",
                sensor_type=SensorType.combustible_gas, value=0, edge_state=EdgeState.normal,
            )
        assert inc.state in ("resolution", "false_alarm")
        assert inc.resolved_ts is not None
        await session.commit()
