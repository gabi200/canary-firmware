"""Air-node seismic channel and gas valve state through the real hardware handler."""

from __future__ import annotations

import json

import pytest
from sqlalchemy import select

from app.analytics.environment import analyze_node
from app.db import SessionLocal
from app.i18n import tr
from app.ingestion import hardware
from app.ingestion.hardware import gas_valve_state, handle_hardware_message
from app.models import Device, Incident, Node, SensorReading
from tests.conftest import auth_token
from tests.hardware_docs import GAS_VALVE_SECTION, SEISMIC_SECTION, air_doc

from datetime import datetime, timezone


@pytest.fixture(autouse=True)
def _fresh_hub_state():
    hardware.reset_state()
    yield
    hardware.reset_state()


async def publish(base: str, doc) -> None:
    await handle_hardware_message(f"{base}/status", json.dumps(doc).encode(), retain=False)


async def _device(device_id: str) -> Device | None:
    async with SessionLocal() as s:
        return await s.get(Device, device_id)


def _analysis(doc: dict):
    return analyze_node(node_id="n", kind="air", name="n", zone_id="z", online=True,
                        last_seen_ts=datetime.now(timezone.utc), status=doc, now=datetime.now(timezone.utc))


def _indicator(analysis, key: str):
    return next((i for i in analysis.indicators if i.key == key), None)


async def test_seismic_doc_creates_device_and_reading(client):
    await publish("canary", air_doc(seismic=SEISMIC_SECTION))
    device = await _device("canary:seismic")
    assert device is not None and device.sensor_type == "seismic"
    async with SessionLocal() as s:
        reading = (await s.scalars(select(SensorReading).where(SensorReading.device_id == "canary:seismic"))).one()
    assert (reading.value, reading.units) == (0.004, "g")


async def test_real_doc_has_no_seismic_device(client):
    await publish("canary", air_doc())
    assert await _device("canary:seismic") is None
    async with SessionLocal() as s:
        node = await s.get(Node, "canary")
    analysis = _analysis(node.last_status)
    assert _indicator(analysis, "seismic") is None and _indicator(analysis, "gas_valve") is None


async def test_seismic_added_later(client):
    await publish("canary", air_doc(uptime_ms=600000))
    assert await _device("canary:seismic") is None
    await publish("canary", air_doc(uptime_ms=615000, seismic=SEISMIC_SECTION))
    assert await _device("canary:seismic") is not None


async def test_seismic_danger_opens_incident_path(client):
    danger = {"pga_g": 0.2, "peak_pga_g": 0.2, "state": "danger"}
    await publish("canary", air_doc(seismic={**SEISMIC_SECTION, **danger}))
    await publish("quake-two", air_doc(seismic={**SEISMIC_SECTION, **danger}))
    headers = {"Authorization": f"Bearer {await auth_token(client, 'mihai')}"}
    resp = await client.patch("/api/v1/nodes/quake-two", json={"zone_id": "zone_kitchen"}, headers=headers)
    assert resp.status_code == 200
    await publish("canary", air_doc(uptime_ms=615000, seismic={**SEISMIC_SECTION, **danger}))
    await publish("quake-two", air_doc(uptime_ms=615000, seismic={**SEISMIC_SECTION, **danger}))
    async with SessionLocal() as s:
        incidents = (await s.scalars(select(Incident).where(Incident.hazard_type == "seismic"))).all()
    assert [i.state for i in incidents] == ["escalation"]


@pytest.mark.parametrize("seismic", [
    "x",
    {**SEISMIC_SECTION, "pga_g": "high"},
    {**SEISMIC_SECTION, "state": []},
])
async def test_malformed_seismic_dropped(client, seismic):
    await publish("canary", air_doc(seismic=seismic))
    async with SessionLocal() as s:
        readings = (await s.scalars(select(SensorReading).where(SensorReading.device_id == "canary:seismic"))).all()
        node = await s.get(Node, "canary")
    assert readings == []
    analysis = _analysis(node.last_status)  # must not raise
    shaking = _indicator(analysis, "seismic")
    assert shaking is None or shaking.level == "unknown"


def test_gas_valve_state():
    assert gas_valve_state({"state": "open"}) == "open"
    assert gas_valve_state({"state": "closed"}) == "closed"
    for bad in ({"state": "banana"}, 3, None, "closed", {}):
        assert gas_valve_state(bad) is None


async def test_malformed_gas_valve_no_exception(client):
    await publish("canary", air_doc(gas_valve={"state": "banana"}))
    async with SessionLocal() as s:
        node = await s.get(Node, "canary")
    assert _indicator(_analysis(node.last_status), "gas_valve").level == "unknown"
    await publish("canary", air_doc(uptime_ms=615000, gas_valve=3))
    async with SessionLocal() as s:
        node = await s.get(Node, "canary")
    assert _indicator(_analysis(node.last_status), "gas_valve") is None


def test_indicators():
    valve = _indicator(_analysis(air_doc(gas_valve={"state": "closed", "reason": "seismic"})), "gas_valve")
    assert (valve.level, valve.value) == ("attention", tr("Closed"))
    shaking = _indicator(_analysis(air_doc(seismic={**SEISMIC_SECTION, "pga_g": 0.2, "state": "danger"})), "seismic")
    assert shaking.level == "danger"
