from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock

import pytest
from sqlalchemy import func, select

from app import commands, demo_bridge
from app.api import demo_director
from app.config import settings
from app.models import (
    CheckIn, EscalationOutbox, Incident, IncidentEvent, Node, OccupancyEstimate, ResidentUnit,
    SensorReading, SignatureAssessmentRow, User, Zone,
)
from app.notify import escalation
from app.scenario import evacuation
from app.scenario.live_evacuation import compute_live_evacuation


def test_demo_mode_and_default_side_effect_guards(intelligence_client, monkeypatch):
    client, sessions = intelligence_client
    url = "/api/v1/demo/scenarios/gas_leak_corroborated"
    monkeypatch.setattr(settings, "escalation_url", "https://example.invalid/escalation")
    webhook = AsyncMock(return_value=(200, None, False))
    monkeypatch.setattr(escalation, "_send", webhook)
    send = AsyncMock()
    monkeypatch.setattr(commands, "send", send)

    async def add_live_node():
        async with sessions.begin() as session:
            session.add(Node(id="live-water", kind="water", mqtt_base="live-water",
                             building_id="bld_live", zone_id="zone_live", online=True))

    async def assert_escalated_without_outbox():
        async with sessions() as session:
            transitions = (await session.scalars(
                select(IncidentEvent.to_state).join(Incident, Incident.id == IncidentEvent.incident_id).where(
                    Incident.building_id == settings.demo_building_id, Incident.hazard_type == "combustible_gas",
                )
            )).all()
            assert "alarm" in transitions
            assert "escalation" in transitions
            assert await session.scalar(select(func.count()).select_from(EscalationOutbox)) == 0

    client.portal.call(add_live_node)
    assert client.get("/api/v1/mode").json()["mode"] == "real"
    assert client.post(url).status_code == 409
    assert client.put("/api/v1/mode", json={"mode": "demo"}).status_code == 200
    assert client.post(url).status_code == 200
    client.portal.call(assert_escalated_without_outbox)
    client.portal.call(demo_bridge.drain)
    webhook.assert_not_awaited()
    send.assert_not_awaited()


def test_spread_with_open_incidents_and_boolean_gas_relay(intelligence_client):
    client, sessions = intelligence_client

    async def add_gas_incident():
        async with sessions.begin() as session:
            session.add(Incident(id="inc_gas", building_id="bld_007", primary_zone_id="zone_kitchen",
                                 hazard_type="combustible_gas", state="alarm"))
            session.add(SensorReading(device_id="dev_gas_kitchen", building_id="bld_007", floor_id="flr_03",
                                      unit_id="common", zone_id="zone_hallway", sensor_type="combustible_gas",
                                      value=1, units="bool", edge_state="alarm", epoch=1, seq=1))

    client.portal.call(add_gas_incident)
    response = client.get("/api/v1/buildings/bld_007/spread")
    assert response.status_code == 200
    assert {f["zone_id"] for f in response.json()["forecast"] if f["risk"] == "compromised"} >= {
        "zone_boiler", "zone_kitchen", "zone_hallway",
    }


def test_live_routing_requires_verified_mapping(intelligence_client):
    client, sessions = intelligence_client

    async def add_unmapped_incident():
        async with sessions.begin() as session:
            session.add(Incident(building_id="bld_007", primary_zone_id="zone_unmapped",
                                 hazard_type="unknown_hazard", state="alarm"))

    assert client.get("/api/v1/buildings/bld_live/live-evacuation").json()["routing_status"] == "unavailable"
    url = "/api/v1/buildings/bld_007/live-evacuation"
    assert client.get(url).json()["routing_status"] == "available"
    client.portal.call(add_unmapped_incident)
    response = client.get(url)
    assert response.status_code == 200
    result = response.json()
    assert result["routing_status"] == "unavailable"
    assert result["unmapped_hazard_zones"] == ["zone_unmapped"]
    assert result["routes"] == [] and result["stranded_people"] is None


def test_live_routing_prefers_longer_route_away_from_forecast_risk():
    graph = evacuation.parse_graph({
        "id": "test",
        "nodes": [
            {"id": "ap12", "kind": "room", "people": 1},
            {"id": "corridor_3", "kind": "corridor"},
            {"id": "exit_1", "kind": "exit"},
            {"id": "exit_2", "kind": "exit"},
        ],
        "edges": [
            {"id": "a", "a": "ap12", "b": "corridor_3", "length_m": 2, "capacity_ppm": 10},
            {"id": "b", "a": "corridor_3", "b": "exit_1", "length_m": 2, "capacity_ppm": 10},
            {"id": "c", "a": "ap12", "b": "exit_2", "length_m": 12, "capacity_ppm": 10},
        ],
    })
    result = compute_live_evacuation(
        graph=graph, compromised_zone_ids=[], imminent_zone_ids=["zone_hallway"],
    )
    route, = result.routes
    assert route["exit_id"] == "exit_2"
    assert route["length_m"] == 12
    assert not route["uses_at_risk_zone"]


def test_rescue_uses_resident_unit_and_keeps_occupancy_separate(intelligence_client):
    client, sessions = intelligence_client

    async def add_checkin():
        async with sessions.begin() as session:
            session.add(Zone(id="zone_radu", building_id="bld_007", floor_id="flr_03",
                             unit_id="unit_0313", label="Radu's unit", pos_x=30, pos_y=30))
            session.add(CheckIn(incident_id="inc_open", user_id="usr_radu", status="needs_help"))
            session.add(OccupancyEstimate(building_id="bld_007", zone_id="zone_boiler",
                                          persons_est=4, confidence=0.8))

    client.portal.call(add_checkin)
    response = client.get("/api/v1/buildings/bld_007/rescue-priority")
    assert response.status_code == 200
    zones = {p["zone_id"]: p for p in response.json()["priorities"]}
    assert zones["zone_radu"]["needs_help"] == 1
    assert zones["zone_boiler"]["needs_help"] == 0
    assert zones["zone_boiler"]["unaccounted"] == 0
    assert zones["zone_boiler"]["occupancy_estimate"] == 4
    assert "hazard:escalation" in zones["zone_boiler"]["reasons"]


@pytest.mark.parametrize("location", ["multiple_units", "no_membership", "no_mapped_zone"])
@pytest.mark.parametrize("status", ["needs_help", "no_response"])
def test_rescue_ranks_unresolved_checkins(intelligence_client, location, status):
    client, sessions = intelligence_client

    async def add_checkin():
        async with sessions.begin() as session:
            for user_id in ("usr_ana", "usr_ioana"):
                session.add(CheckIn(incident_id="inc_open", user_id=user_id, unit_id="unit_0312", status="needs_help"))
            user_id = "usr_radu"  # Unit 0313 has no zone in the seed.
            if location == "multiple_units":
                session.add(ResidentUnit(user_id=user_id, building_id="bld_007", unit_id="unit_0312"))
            elif location == "no_membership":
                user_id = "usr_unmapped"
                session.add(User(id=user_id, username="unmapped", display_name="Unmapped", role="resident"))
                await session.flush()
                session.add(CheckIn(incident_id="inc_open", user_id=user_id, status=status))

    client.portal.call(add_checkin)
    if location != "no_membership":
        token = client.post("/api/v1/auth/token", json={"username": "radu"}).json()["access_token"]
        checkin = client.post("/api/v1/incidents/inc_open/checkin", json={"status": status},
                              headers={"Authorization": f"Bearer {token}"})
        assert checkin.status_code == 200
        if location == "multiple_units":
            assert checkin.json()["unit_id"] is None
    response = client.get("/api/v1/buildings/bld_007/rescue-priority")
    assert response.status_code == 200
    priorities = response.json()["priorities"]
    unknown, = [z for z in priorities if z["zone_id"] is None]
    critical = next(z for z in priorities if z["zone_id"] is not None and z["needs_help"] > 0)
    assert unknown["label"] == "Unknown location"
    assert unknown["needs_help"] == (status == "needs_help")
    assert unknown["unaccounted"] == (status == "no_response")
    assert critical["urgency"] == "critical"
    assert critical["priority_score"] > unknown["priority_score"]
    if status == "needs_help":
        assert unknown["rank"] == 1
    else:
        assert critical["rank"] < unknown["rank"]
        assert [z["priority_score"] for z in priorities] == sorted(
            [z["priority_score"] for z in priorities], reverse=True,
        )


def test_demo_rerun_is_unique_and_cooking_links_its_own_incident(intelligence_client, monkeypatch):
    client, sessions = intelligence_client

    class FrozenClock(datetime):
        @classmethod
        def now(cls, tz=None):
            return datetime(2026, 12, 3, 10, tzinfo=timezone.utc)

    monkeypatch.setattr(demo_director, "datetime", FrozenClock)
    assert client.put("/api/v1/mode", json={"mode": "demo"}).status_code == 200
    url = "/api/v1/demo/scenarios/cooking_false_alarm"
    assert client.post(url).status_code == 200
    assert client.post(url).status_code == 200

    async def data():
        async with sessions() as session:
            seqs = (await session.scalars(select(SensorReading.seq).where(
                SensorReading.device_id == "dev_gas_kitchen"))).all()
            verdicts = (await session.execute(select(Incident.hazard_type, SignatureAssessmentRow.label)
                        .join(Incident, Incident.id == SignatureAssessmentRow.incident_id))).all()
            return seqs, verdicts

    seqs, verdicts = client.portal.call(data)
    assert len(set(seqs)) == len(seqs) == 4
    assert ("combustible_gas", "cooking") in verdicts
    assert ("co", "cooking") not in verdicts


def test_demo_rolls_back_first_reading_if_later_step_fails(intelligence_client, monkeypatch):
    client, sessions = intelligence_client
    push = demo_director._push

    async def fail_second_push(session, **reading):
        if reading["device_id"] == "dev_gas_boiler":
            raise RuntimeError("scenario step failed")
        return await push(session, **reading)

    async def assert_rolled_back():
        async with sessions() as session:
            assert await session.scalar(select(func.count()).select_from(SensorReading)) == 0
            assert await session.scalar(select(func.count()).select_from(Incident)) == 1

    monkeypatch.setattr(demo_director, "_push", fail_second_push)
    assert client.put("/api/v1/mode", json={"mode": "demo"}).status_code == 200
    with pytest.raises(RuntimeError, match="scenario step failed"):
        client.post("/api/v1/demo/scenarios/gas_leak_corroborated")
    client.portal.call(assert_rolled_back)


def test_replay_preserves_past_states_samples_late_readings_and_filters_presence(intelligence_client):
    client, sessions = intelligence_client
    start = datetime.now(timezone.utc) - timedelta(minutes=10)

    async def add_history():
        async with sessions.begin() as session:
            incident = await session.get(Incident, "inc_open")
            incident.opened_ts = start
            session.add_all([
                IncidentEvent(incident_id=incident.id, from_state="normal", to_state="detection", ts=start),
                IncidentEvent(incident_id=incident.id, from_state="detection", to_state="escalation",
                              ts=start + timedelta(minutes=5)),
            ])
            for seq in range(402):
                presence = seq == 401
                session.add(SensorReading(
                    device_id="dev_presence_unit" if presence else "dev_co_boiler",
                    building_id="bld_007", floor_id="flr_03", unit_id="common", zone_id="zone_boiler",
                    sensor_type="wifi_presence" if presence else "co", value=seq, epoch=1, seq=seq,
                    ts=start + timedelta(seconds=seq),
                ))

    client.portal.call(add_history)
    url = "/api/v1/incidents/inc_open/replay"
    frames = client.get(url).json()["frames"]
    assert frames[0]["incident_state"] == "detection"
    assert frames[-1]["incident_state"] == "escalation"
    assert frames[-1]["sensor_values"] == {"zone_boiler:co": 400, "zone_boiler:wifi_presence": 401}
    dispatcher = client.post("/api/v1/auth/token", json={"username": "dispecer"}).json()["access_token"]
    frames = client.get(url, headers={"Authorization": f"Bearer {dispatcher}"}).json()["frames"]
    assert frames[-1]["sensor_values"] == {"zone_boiler:co": 400}
    assert all(not any("presence" in key for key in f["sensor_values"]) for f in frames)


def test_replay_without_events_uses_current_incident_state(intelligence_client):
    client, _ = intelligence_client
    response = client.get("/api/v1/incidents/inc_open/replay")
    assert response.status_code == 200
    assert {frame["incident_state"] for frame in response.json()["frames"]} == {"escalation"}
