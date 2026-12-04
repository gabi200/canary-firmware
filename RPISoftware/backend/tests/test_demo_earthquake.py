"""Demo Director earthquake scenario: simulator hand-off, scripted fallback, reset reopens valves."""

from __future__ import annotations

import asyncio
import itertools
import json

import pytest
from sqlalchemy import select

from app import commands, demo_ack, seismic
from app.api import demo_director
from app.db import SessionLocal
from app.ingestion import broker, hardware
from app.ingestion import mqtt as mqtt_consumer
from app.ingestion.hardware import handle_hardware_message
from app.models import Incident, IncidentEvent, Node
from tests.conftest import auth_token
from tests.hardware_docs import GAS_VALVE_SECTION, SEISMIC_SECTION, air_doc

BLD = "bld_007"
CONTROL = "canary/demo-sim/control"
ACK = "canary/demo-sim/control/ack"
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


_uptime = itertools.count(100_000, 10_000)


async def _air(base: str, **sections) -> None:
    doc = air_doc(uptime_ms=next(_uptime), **sections)
    await handle_hardware_message(f"{base}/status", json.dumps(doc).encode())


async def _demo(client) -> dict:
    hdr = {"Authorization": f"Bearer {await auth_token(client, 'mihai')}"}
    r = await client.put("/api/v1/mode", json={"mode": "demo"}, headers=hdr)
    assert r.status_code == 200, r.text
    return hdr


async def _run(client, hdr, scenario="earthquake"):
    return await client.post(f"/api/v1/demo/scenarios/{scenario}", headers=hdr)


async def _seismic_incidents() -> list[Incident]:
    async with SessionLocal() as s:
        return list((await s.scalars(select(Incident).where(
            Incident.building_id == BLD, Incident.hazard_type == "seismic",
            Incident.state.notin_(("resolution", "false_alarm", "normal"))))).all())


async def test_earthquake_listed(client):
    hdr = await _demo(client)
    r = await client.get("/api/v1/demo/scenarios", headers=hdr)
    quake = next(s for s in r.json()["scenarios"] if s["id"] == "earthquake")
    assert quake["title_en"] == "Earthquake (building-wide shaking + gas shutoff)"
    assert quake["title_ro"] == "Cutremur (seism în toată clădirea + închiderea gazului)"


async def test_director_script_mode(client):
    hdr = await _demo(client)
    r = await _run(client, hdr)
    assert r.status_code == 200, r.text
    assert r.json() == {"ok": True, "scenario_id": "earthquake", "mode": "script"}
    incs = await _seismic_incidents()
    assert len(incs) == 1
    assert incs[0].state == "escalation"
    assert incs[0].severity == "critical"
    assert sorted(incs[0].distinct_device_ids) == [
        "dev_seismic_boiler", "dev_seismic_hallway", "dev_seismic_kitchen"]


def _ack_control(monkeypatch, mqtt, reply) -> None:
    """Answer every earthquake control message the way the simulator does: `reply(body)` gives the
    raw ack (None: no answer), delivered through the MQTT consumer's dispatch."""
    publish = mqtt.publish

    async def answering(topic, payload, *, qos=0, retain=False):
        await publish(topic, payload, qos=qos, retain=retain)
        if topic == CONTROL:
            raw = reply(json.loads(payload))
            if raw is not None:
                asyncio.get_running_loop().create_task(mqtt_consumer.dispatch(ACK, raw))

    monkeypatch.setattr(mqtt, "publish", answering)


@pytest.fixture
def short_ack(monkeypatch):
    monkeypatch.setattr(demo_director, "ACK_TIMEOUT_S", 0.1)


async def test_director_simulator_mode(client, mqtt, monkeypatch):
    hdr = await _demo(client)
    await _air("demo-air-kitchen", seismic=SEISMIC_SECTION)
    _ack_control(monkeypatch, mqtt, lambda body: json.dumps(
        {"request_id": body["request_id"], "ok": True, "scenario": "earthquake", "rooms": "all"}).encode())
    r = await _run(client, hdr)
    assert r.json() == {"ok": True, "scenario_id": "earthquake", "mode": "simulator"}
    sent = [p for p in mqtt.published if p[0] == CONTROL]
    assert len(sent) == 1
    topic, payload, qos, retain = sent[0]
    body = json.loads(payload)
    assert (qos, retain) == (1, False)
    assert body["scenario"] == "earthquake" and body["rooms"] == "all" and body["request_id"]
    assert await _seismic_incidents() == []
    assert demo_ack._waiters == {}


async def test_director_without_ack_falls_back_to_script(client, mqtt, short_ack):
    hdr = await _demo(client)
    await _air("demo-air-kitchen", seismic=SEISMIC_SECTION)
    r = await _run(client, hdr)
    assert r.json() == {"ok": True, "scenario_id": "earthquake", "mode": "script"}
    assert len([p for p in mqtt.published if p[0] == CONTROL]) == 1, "the simulator was asked first"
    assert len(await _seismic_incidents()) == 1
    assert demo_ack._waiters == {}


@pytest.mark.parametrize("reply", [
    lambda body: b"not json",
    lambda body: b"[1]",
    lambda body: b"\xff\xfe",
    lambda body: json.dumps({"request_id": "someone-else", "ok": True}).encode(),
    lambda body: json.dumps({"request_id": body["request_id"], "ok": False, "error": "no air node"}).encode(),
    lambda body: json.dumps({"request_id": [body["request_id"]], "ok": True}).encode(),
])
async def test_director_ignores_bad_or_refused_acks(client, mqtt, monkeypatch, short_ack, reply):
    hdr = await _demo(client)
    await _air("demo-air-kitchen", seismic=SEISMIC_SECTION)
    _ack_control(monkeypatch, mqtt, reply)
    r = await _run(client, hdr)
    assert r.json()["mode"] == "script"


async def test_stray_ack_is_ignored():
    await mqtt_consumer.dispatch(ACK, json.dumps({"request_id": "nobody", "ok": True}).encode())
    demo_ack.handle_ack(b"{")
    assert demo_ack._waiters == {}


async def test_director_falls_back_when_broker_down(client, monkeypatch):
    hdr = await _demo(client)
    await _air("demo-air-kitchen", seismic=SEISMIC_SECTION)
    monkeypatch.setattr(broker, "client", None)
    r = await _run(client, hdr)
    assert r.status_code == 200
    assert r.json()["ok"] is True and r.json()["mode"] == "script"
    assert len(await _seismic_incidents()) == 1


async def test_script_mode_without_valves_records_no_shutoff(client, mqtt):
    hdr = await _demo(client)
    assert (await _run(client, hdr)).json()["mode"] == "script"
    await seismic.drain()
    incs = await _seismic_incidents()
    async with SessionLocal() as s:
        events = (await s.scalars(select(IncidentEvent).where(
            IncidentEvent.incident_id == incs[0].id, IncidentEvent.reason == "gas_shutoff_requested"))).all()
    assert events == []


async def test_director_twice_one_incident(client, mqtt):
    hdr = await _demo(client)
    await _air("demo-air-kitchen", gas_valve=GAS_VALVE_SECTION)
    for _ in range(2):
        assert (await _run(client, hdr)).json()["mode"] == "script"
        await seismic.drain()
    incs = await _seismic_incidents()
    assert len(incs) == 1
    async with SessionLocal() as s:
        events = (await s.scalars(select(IncidentEvent).where(
            IncidentEvent.incident_id == incs[0].id, IncidentEvent.reason == "gas_shutoff_requested"))).all()
    assert len(events) == 1


async def test_reset_reopens_demo_valves(client, mqtt):
    hdr = await _demo(client)
    await _air("demo-air-kitchen", gas_valve=CLOSED)
    r = await _run(client, hdr, "reset_demo")
    assert r.status_code == 200, r.text
    assert ("demo-air-kitchen/gas-valve/set", "OPEN", 1, False) in mqtt.published
    assert not any(p[1] == "CLOSE" for p in mqtt.published)
    controls = [json.loads(p[1]) for p in mqtt.published if p[0] == CONTROL]
    assert {"scenario": "normal", "rooms": "all"} in controls


async def test_earthquake_requires_demo_mode(client):
    hdr = {"Authorization": f"Bearer {await auth_token(client, 'mihai')}"}
    r = await _run(client, hdr)
    assert r.status_code == 409


async def test_reset_publishes_normal_before_resolving(client, mqtt, monkeypatch):
    """The simulator must be told `normal` while the incident is still open: its seismic channel
    then reads ok at once, so no danger heartbeat after the reset can open a fresh incident."""
    hdr = await _demo(client)
    assert (await _run(client, hdr)).json()["mode"] == "script"
    assert len(await _seismic_incidents()) == 1
    open_at_publish: list[int] = []
    publish = mqtt.publish

    async def recording(topic, payload, *, qos=0, retain=False):
        if topic == CONTROL:
            open_at_publish.append(len(await _seismic_incidents()))
        await publish(topic, payload, qos=qos, retain=retain)

    monkeypatch.setattr(mqtt, "publish", recording)
    r = await _run(client, hdr, "reset_demo")
    assert r.json()["resolved"] >= 1
    assert open_at_publish == [1]
    assert await _seismic_incidents() == []


async def test_reset_skips_too_soon_offline_and_foreign_nodes(client, mqtt, monkeypatch):
    hdr = await _demo(client)
    for base in ("demo-air-kitchen", "demo-air-hall", "demo-air-bath", "air-kitchen"):
        await _air(base, gas_valve=CLOSED)
    await handle_hardware_message("demo-air-hall/availability", b"offline")
    real_too_soon = commands.too_soon

    async def too_soon(session, node_id):
        node = await session.get(Node, node_id)
        return node.mqtt_base == "demo-air-bath" or await real_too_soon(session, node_id)

    monkeypatch.setattr(commands, "too_soon", too_soon)
    r = await _run(client, hdr, "reset_demo")
    assert r.status_code == 200, r.text
    opened = sorted(p[0] for p in mqtt.published if p[1] == "OPEN")
    assert opened == ["demo-air-kitchen/gas-valve/set"]
