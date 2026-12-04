"""Earthquake wording in notifications (EN + RO) and the seismic section of the escalation payload."""

from __future__ import annotations

from functools import partial

from app.db import SessionLocal
from app.enums import EdgeState, IncidentState, SensorType
from app.i18n import translate
from app.incidents.service import IncidentService
from app.models import Incident
from app.notify import escalation
from app.notify.service import _ALARM_BODY, _CLEAR_BODY, _message

BLD = "bld_007"


def _incident(hazard: str) -> Incident:
    return Incident(id="inc_x", building_id=BLD, hazard_type=hazard, state="alarm", severity="critical")


def test_seismic_labels():
    title, body = _message(_incident("seismic"), IncidentState.alarm)
    assert title == "Earthquake ALARM"
    assert body == _ALARM_BODY["seismic"]
    ro_title, ro_body = _message(_incident("seismic"), IncidentState.alarm, partial(translate, "ro"))
    assert ro_title == "ALARMĂ: Cutremur"
    assert ro_body.startswith("Seism detectat în toată clădirea.")


def test_seismic_clear_body():
    _, body = _message(_incident("seismic"), IncidentState.resolution)
    assert body == _CLEAR_BODY["seismic"]
    _, ro_body = _message(_incident("seismic"), IncidentState.resolution, partial(translate, "ro"))
    assert ro_body.startswith("Incidentul seismic a fost închis")


async def test_escalation_payload_seismic(client):
    async with SessionLocal() as session:
        svc = IncidentService(session)
        await svc.handle_hazard_reading(
            building_id=BLD, zone_id="zone_kitchen", device_id="t1:seismic",
            sensor_type=SensorType.seismic, value=0.2, edge_state=EdgeState.alarm,
        )
        inc = await svc.handle_hazard_reading(
            building_id=BLD, zone_id="zone_hallway", device_id="t2:seismic",
            sensor_type=SensorType.seismic, value=0.2, edge_state=EdgeState.alarm,
        )
        assert inc.state == "escalation"
        body = await escalation.build_payload(session, inc, IncidentState.escalation)
        assert body["seismic"] == {"peak_pga_g": 0.2, "nodes": 2, "zones": 2, "gas_supply": "no_valves"}

        gas = await svc.handle_hazard_reading(
            building_id=BLD, zone_id="zone_kitchen", device_id="dev_gas_kitchen",
            sensor_type=SensorType.combustible_gas, value=6000, edge_state=EdgeState.alarm,
        )
        assert (await escalation.build_payload(session, gas, IncidentState.escalation))["seismic"] is None
        await session.commit()


def test_seismic_escalation_body():
    inc = _incident("seismic")
    inc.peak_value, inc.affected_zone_ids = 0.237, ["zone_kitchen", "zone_hallway", "zone_boiler"]
    title, body = _message(inc, IncidentState.escalation)
    assert title == "Earthquake escalated"
    assert body == "Earthquake escalated to the monitoring centre. Peak shaking 0.24 g across 3 rooms."
    _, ro_body = _message(inc, IncidentState.escalation, partial(translate, "ro"))
    assert ro_body == "Cutremur escaladat către dispecerat. Seism maxim 0.24 g în 3 camere."


def test_escalation_body_of_other_hazards_unchanged():
    _, body = _message(_incident("co"), IncidentState.escalation)
    assert body == "Incident escalated to monitoring/emergency partners."
