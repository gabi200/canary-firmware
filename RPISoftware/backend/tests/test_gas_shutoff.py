"""Precautionary gas shutoff after a seismic incident first alarms, the gas-supply summary, gas command rules."""

from __future__ import annotations

import itertools
import json
from datetime import timedelta

import pytest
from sqlalchemy import select

from app import commands, seismic
from app.db import SessionLocal
from app.enums import EdgeState, SensorType
from app.incidents.service import IncidentService
from app.ingestion import broker, hardware
from app.ingestion.hardware import handle_hardware_message
from app.models import Building, DeviceCommand, IncidentEvent, Node, Zone
from tests.conftest import auth_token
from tests.hardware_docs import GAS_VALVE_SECTION, air_doc

BLD = "bld_007"
OPEN = {"state": "open", "reason": "none"}
CLOSED = {"state": "closed", "reason": "seismic"}


class FakeMqtt:
    def __init__(self) -> None:
        self.published: list[tuple[str, str, int, bool]] = []

    async def publish(self, topic: str, payload: str, *, qos: int = 0, retain: bool = False) -> None:
        self.published.append((topic, payload, qos, retain))


@pytest.fixture(autouse=True)
def mqtt(monkeypatch):
    hardware.reset_state()
    fake = FakeMqtt()
    monkeypatch.setattr(broker, "client", fake)
    yield fake
    hardware.reset_state()


_uptime = itertools.count(100_000, 10_000)  # a repeated or older uptime is a duplicate the hub drops


async def _air(base: str, **sections) -> None:
    doc = air_doc(uptime_ms=next(_uptime), **sections)
    await handle_hardware_message(f"{base}/status", json.dumps(doc).encode())


async def _quake() -> str:
    async with SessionLocal() as session:
        svc = IncidentService(session)
        for device, zone in (("t1:seismic", "zone_kitchen"), ("t2:seismic", "zone_hallway")):
            inc = await svc.handle_hazard_reading(
                building_id=BLD, zone_id=zone, device_id=device,
                sensor_type=SensorType.seismic, value=0.2, edge_state=EdgeState.alarm)
        assert inc.state == "escalation"
        await session.commit()
        return inc.id


async def _events(incident_id: str) -> list[IncidentEvent]:
    async with SessionLocal() as s:
        return list((await s.scalars(select(IncidentEvent).where(
            IncidentEvent.incident_id == incident_id, IncidentEvent.reason == "gas_shutoff_requested"))).all())


async def _hdr(client, user: str) -> dict:
    return {"Authorization": f"Bearer {await auth_token(client, user)}"}


async def test_shutoff_on_first_alarm(client, mqtt):
    await _air("va", gas_valve=OPEN)
    await _air("vb", gas_valve=OPEN)
    inc_id = await _quake()
    await seismic.drain()
    for base in ("va", "vb"):
        assert (f"{base}/gas-valve/set", "CLOSE", 1, False) in mqtt.published
    events = await _events(inc_id)
    assert len(events) == 1
    assert events[0].actor == "system:seismic"
    assert sorted(events[0].payload["node_ids"]) == ["va", "vb"]


async def test_shutoff_skips_nodes_without_valve(client, mqtt):
    await _air("va", gas_valve=OPEN)
    await _air("plain")
    await _quake()
    await seismic.drain()
    assert [t for t, *_ in mqtt.published] == ["va/gas-valve/set"]


async def test_shutoff_skips_offline_and_closed(client, mqtt):
    await _air("va", gas_valve=OPEN)
    await _air("vb", gas_valve=OPEN)
    await _air("vc", gas_valve=CLOSED)
    await handle_hardware_message("vb/availability", b"offline")
    await _quake()
    await seismic.drain()
    assert [t for t, *_ in mqtt.published] == ["va/gas-valve/set"]


async def test_no_event_when_no_valve_was_targeted(client, mqtt):
    await _air("plain")
    inc_id = await _quake()
    await seismic.drain()
    assert mqtt.published == []
    assert await _events(inc_id) == []


async def test_event_records_a_skipped_valve(client, mqtt, monkeypatch):
    await _air("va", gas_valve=OPEN)

    async def too_soon(session, node_id):
        return True

    monkeypatch.setattr(commands, "too_soon", too_soon)
    inc_id = await _quake()
    await seismic.drain()
    assert mqtt.published == []
    events = await _events(inc_id)
    assert [e.payload for e in events] == [{"node_ids": [], "skipped": ["va"]}]


async def test_no_second_shutoff_on_escalation_to_evacuation(client, mqtt):
    await _air("va", gas_valve=OPEN)
    inc_id = await _quake()
    await seismic.drain()
    assert len(mqtt.published) == 1
    async with SessionLocal() as session:
        await IncidentService(session).order_evacuation(inc_id, "usr_mihai")
        await session.commit()
    await seismic.drain()
    assert len(mqtt.published) == 1
    assert len(await _events(inc_id)) == 1


async def _supply(client, inc_id: str) -> dict:
    resp = await client.get(f"/api/v1/incidents/{inc_id}/gas-supply", headers=await _hdr(client, "mihai"))
    assert resp.status_code == 200, resp.text
    return resp.json()


async def _set_valve(base: str, valve) -> None:
    await _air(base, gas_valve=valve)


async def test_gas_supply_states(client):
    inc_id = await _quake()
    await seismic.drain()
    body = await _supply(client, inc_id)
    assert (body["applicable"], body["state"], body["nodes"]) == (True, "no_valves", [])

    await _set_valve("va", OPEN)
    await _set_valve("vb", OPEN)
    body = await _supply(client, inc_id)
    assert body["state"] == "open"
    assert [n["node_id"] for n in body["nodes"]] == sorted(n["node_id"] for n in body["nodes"])
    assert set(body["nodes"][0]) == {"node_id", "zone_id", "label", "state", "reason"}

    await _set_valve("va", CLOSED)
    assert (await _supply(client, inc_id))["state"] == "partly_closed"
    await _set_valve("vb", CLOSED)
    assert (await _supply(client, inc_id))["state"] == "closed"

    async with SessionLocal() as session:
        leak = await IncidentService(session).handle_hazard_reading(
            building_id=BLD, zone_id="zone_kitchen", device_id="dev_gas_kitchen",
            sensor_type=SensorType.combustible_gas, value=6000, edge_state=EdgeState.alarm)
        await session.commit()
        leak_id = leak.id
    body = await _supply(client, leak_id)
    assert (body["applicable"], body["state"], body["nodes"]) == (False, "no_valves", [])

    resp = await client.get("/api/v1/incidents/nope/gas-supply", headers=await _hdr(client, "mihai"))
    assert resp.status_code == 404


async def test_gas_supply_hides_the_nodes_from_residents(client):
    await _set_valve("va", CLOSED)
    inc_id = await _quake()
    resp = await client.get(f"/api/v1/incidents/{inc_id}/gas-supply", headers=await _hdr(client, "ana"))
    assert resp.status_code == 200, resp.text
    assert (resp.json()["applicable"], resp.json()["state"], resp.json()["nodes"]) == (True, "closed", [])
    assert [n["node_id"] for n in (await _supply(client, inc_id))["nodes"]] == ["va"], "staff still see them"


async def test_gas_supply_ignores_malformed_valve(client):
    await _set_valve("va", {"state": "banana"})
    inc_id = await _quake()
    assert (await _supply(client, inc_id))["state"] == "no_valves"


async def _send(client, node: str, command: str, user: str = "mihai"):
    return await client.post(f"/api/v1/nodes/{node}/commands", json={"command": command},
                             headers=await _hdr(client, user))


async def _age_commands(seconds: float) -> None:
    async with SessionLocal() as s:
        for row in (await s.scalars(select(DeviceCommand))).all():
            row.sent_ts -= timedelta(seconds=seconds)
        await s.commit()


async def test_gas_open_rules(client, mqtt):
    await _air("va", gas_valve=GAS_VALVE_SECTION)
    resp = await _send(client, "va", "OPEN")
    assert resp.status_code == 202, resp.text
    assert mqtt.published[-1] == ("va/gas-valve/set", "OPEN", 1, False)

    await client.patch("/api/v1/nodes/va", json={"zone_id": "zone_kitchen"}, headers=await _hdr(client, "mihai"))
    assert (await _send(client, "va", "OPEN", "ana")).status_code == 403  # a resident, in her own flat

    await _air("plain")
    assert (await _send(client, "plain", "CLOSE")).status_code == 409

    async with SessionLocal() as s:
        s.add(Building(id="bld_008", name="Bloc B"))
        await s.flush()
        zone = await s.get(Zone, "zone_hallway")
        s.add(Zone(id="zone_other", building_id="bld_008", floor_id=zone.floor_id, unit_id=zone.unit_id, label="Other"))
        await s.commit()
    await client.patch("/api/v1/nodes/va", json={"zone_id": "zone_other"}, headers=await _hdr(client, "admin"))
    async with SessionLocal() as s:
        assert (await s.get(Node, "va")).building_id == "bld_008"
    resp = await _send(client, "va", "OPEN", "admin")
    assert (resp.status_code, resp.json()["detail"]) == (403, "Reopening gas requires an on-site check and reset")
    await _age_commands(5)
    assert (await _send(client, "va", "CLOSE", "admin")).status_code == 202
