"""Grounded "Ask the Hub" Q&A engine for dispatchers and HOA managers.

Answers operational questions strictly from live database facts (offline/stale sensors,
active incidents & source localization, occupancy & unaccounted counts, peak sensor
readings, or overall building status) in English or Romanian. Optionally polishes phrasing
with the local LLM when online and verified by `verify_brief`; never hallucinates data.
"""

from __future__ import annotations

import re
import unicodedata
from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.ai import llm
from app.ai.verifier import verify_brief
from app.models import Device, Incident, SensorReading, Zone
from app.occupancy.service import OccupancyService

CLOSED_STATES = frozenset({"resolution", "false_alarm", "normal"})
STALE_AFTER = timedelta(minutes=3)
STATE_PRIORITY = ("detection", "verification", "alarm", "escalation", "evacuation")

_SUGGESTIONS = {
    "en": [
        "Which sensors are offline or stale right now?",
        "Where is the estimated hazard source and why?",
        "How many people are unaccounted for?",
        "What are the highest gas, CO, and smoke readings?",
    ],
    "ro": [
        "Ce senzori sunt offline sau neactualizați acum?",
        "Unde este sursa estimată a incidentului și de ce?",
        "Câte persoane sunt încă neconfirmate?",
        "Care sunt cele mai mari valori de gaz, CO și fum?",
    ],
}


def detect_intent(question: str) -> str:
    q = "".join(c for c in unicodedata.normalize("NFKD", question.casefold()) if not unicodedata.combining(c))
    if re.search(r"\b(?:offline|stale|disconnect\w*|deconect\w*|lips\w*|sanat\w*|health|battery|signal)\b", q):
        return "sensors_health"
    if re.search(r"\b(?:people|unaccounted|who|occupan\w*|safe|help|persoane|neconfirm\w*|evacuat\w*|ocupar\w*|ajutor)\b", q):
        return "occupancy"
    if re.search(r"\b(?:source|where|why|triangul\w*|origin|surs\w*|unde|de ce|incident\w*|alarm\w*|fire|incendiu\w*)\b", q):
        return "incident_source"
    if re.search(r"\b(?:co|gas|smoke|pm|water|leaks?|gaz|fum|apa|scurg\w*|readings?|valor\w*|nivel\w*|peaks?)\b", q):
        return "readings"
    return "summary"


async def answer_question(
    session: AsyncSession,
    building_id: str,
    question: str,
    *,
    lang: str = "en",
    incident_id: str | None = None,
) -> dict:
    lang = "ro" if lang == "ro" else "en"
    intent = detect_intent(question)
    now = datetime.now(timezone.utc)

    zones = {
        z.id: z.label or z.id
        for z in (await session.scalars(select(Zone).where(Zone.building_id == building_id))).all()
    }
    devices = (await session.scalars(select(Device).where(Device.building_id == building_id))).all()
    open_incidents = (
        await session.scalars(
            select(Incident)
            .where(Incident.building_id == building_id, Incident.state.notin_(CLOSED_STATES))
            .order_by(Incident.opened_ts.desc())
        )
    ).all()
    priority = {state: idx for idx, state in enumerate(STATE_PRIORITY)}
    open_incidents = sorted(open_incidents, key=lambda inc: priority.get(inc.state, -1), reverse=True)
    active_incident = (
        next((i for i in open_incidents if i.id == incident_id), None)
        if incident_id
        else (open_incidents[0] if open_incidents else None)
    )

    citations: list[dict] = []
    building_state = open_incidents[0].state if open_incidents else "normal"
    facts: dict = {"building_id": building_id, "intent": intent, "building_state": building_state}
    if incident_id and active_incident is None:
        selected = await session.get(Incident, incident_id)
        if selected and selected.building_id == building_id:
            answer = "Incidentul selectat este închis." if lang == "ro" else "The selected incident is closed."
        else:
            answer = "Incidentul selectat nu a fost găsit." if lang == "ro" else "The selected incident was not found."
        answer += (
            f" Incidente active în clădire: {len(open_incidents)}."
            if lang == "ro"
            else f" The building has {len(open_incidents)} active incident(s)."
        )
        return {
            "answer": answer, "intent": intent, "source": "deterministic", "verified": True,
            "citations": citations, "suggested_questions": _SUGGESTIONS[lang],
        }

    if intent == "sensors_health":
        offline: list[Device] = []
        stale: list[Device] = []
        for d in devices:
            if d.status == "offline":
                offline.append(d)
            elif d.last_seen_ts is None or (now - d.last_seen_ts) > STALE_AFTER:
                stale.append(d)
        facts.update({"total_devices": len(devices), "offline": len(offline), "stale": len(stale)})
        for d in (offline + stale)[:8]:
            citations.append({
                "kind": "device",
                "id": d.id,
                "label": f"{d.id} ({zones.get(d.zone_id, d.zone_id)})",
                "detail": "offline" if d in offline else "stale",
            })
        if not offline and not stale:
            answer = (
                f"Toți cei {len(devices)} senzori din clădire sunt online și raportează normal."
                if lang == "ro"
                else f"All {len(devices)} sensors in this building are online and reporting normally."
            )
        else:
            names = ", ".join(f"{d.id} ({zones.get(d.zone_id, d.zone_id)})" for d in (offline + stale)[:5])
            answer = (
                f"Din {len(devices)} senzori, {len(offline)} sunt offline și {len(stale)} sunt neactualizați: {names}."
                if lang == "ro"
                else f"Out of {len(devices)} sensors, {len(offline)} are offline and {len(stale)} are stale: {names}."
            )

    elif intent == "occupancy":
        if active_incident is not None:
            acc = await OccupancyService(session).accounting(active_incident.id, building_id)
            facts.update({
                "present": round(acc.occupancy_total),
                "accounted": acc.accounted,
                "unaccounted": acc.unaccounted,
                "needs_help": acc.needs_help,
            })
            for zid, cnt in acc.zones_with_people[:5]:
                citations.append({
                    "kind": "zone",
                    "id": zid,
                    "label": zones.get(zid, zid),
                    "detail": f"~{round(cnt)} est.",
                })
            answer = (
                f"Estimare prezentă: {round(acc.occupancy_total)} persoane. Confirmate în siguranță: {acc.accounted}, "
                f"au nevoie de ajutor: {acc.needs_help}, neconfirmate: {acc.unaccounted}."
                if lang == "ro"
                else f"Estimated present: {round(acc.occupancy_total)} people. Confirmed safe: {acc.accounted}, "
                f"need help: {acc.needs_help}, unaccounted: {acc.unaccounted}."
            )
        else:
            per_zone = await OccupancyService(session).latest_per_zone(building_id)
            total = round(sum(per_zone.values()))
            facts.update({"present": total, "occupied_zones": sum(1 for v in per_zone.values() if v > 0)})
            for zid, cnt in sorted(per_zone.items(), key=lambda x: -x[1])[:5]:
                if cnt > 0:
                    citations.append({"kind": "zone", "id": zid, "label": zones.get(zid, zid), "detail": f"~{round(cnt)} est."})
            answer = (
                f"Nu există incidente active. Ocupare estimată curentă: {total} persoane în {facts['occupied_zones']} zone."
                if lang == "ro"
                else f"No active incidents. Current estimated occupancy: {total} people across {facts['occupied_zones']} zones."
            )

    elif intent == "incident_source":
        if active_incident is None:
            answer = (
                "Nu există niciun incident activ înregistrat în clădire."
                if lang == "ro"
                else "There are no active incidents recorded in this building."
            )
        else:
            src_id = active_incident.est_source_zone_id or active_incident.primary_zone_id
            src_label = zones.get(src_id, src_id)
            conf = round(100 * (active_incident.triangulation_confidence or 0.0))
            facts.update({
                "hazard": active_incident.hazard_type,
                "state": active_incident.state,
                "source_zone": src_label,
                "confidence": conf,
            })
            citations.append({
                "kind": "incident",
                "id": active_incident.id,
                "label": f"{active_incident.hazard_type} · {active_incident.state}",
                "detail": f"{src_label} ({conf}%)",
            })
            if active_incident.est_source_zone_id:
                answer = (
                    f"Sursa estimată pentru incidentul {active_incident.hazard_type} ({active_incident.state}) este "
                    f"{src_label} cu o încredere de {conf}% (triangulare după concentrație și ordinea detectării)."
                    if lang == "ro"
                    else f"The estimated source for the {active_incident.hazard_type} incident ({active_incident.state}) is "
                    f"{src_label} at {conf}% confidence (concentration and arrival-time triangulation)."
                )
            else:
                answer = (
                    f"Incident activ {active_incident.hazard_type} ({active_incident.state}) detectat prima dată în {src_label}; "
                    "încă se așteaptă coroborare multi-senzor pentru triangulare."
                    if lang == "ro"
                    else f"Active {active_incident.hazard_type} incident ({active_incident.state}) first detected in {src_label}; "
                    "awaiting multi-sensor corroboration for triangulation."
                )

    elif intent == "readings":
        cutoff = now - timedelta(minutes=15)
        rows = (
            await session.execute(
                select(SensorReading.sensor_type, SensorReading.zone_id, func.max(SensorReading.value))
                .where(SensorReading.building_id == building_id, SensorReading.ts >= cutoff)
                .group_by(SensorReading.sensor_type, SensorReading.zone_id)
            )
        ).all()
        by_type: dict[str, tuple[str, float]] = {}
        for stype, zid, max_v in rows:
            if max_v is None:
                continue
            cur = by_type.get(stype)
            if cur is None or max_v > cur[1]:
                by_type[stype] = (zid, float(max_v))
        if not by_type:
            answer = (
                "Nu există citiri recente de senzori în ultimele 15 minute."
                if lang == "ro"
                else "No recent sensor readings in the last 15 minutes."
            )
        else:
            parts = []
            for stype, (zid, val) in sorted(by_type.items()):
                zlabel = zones.get(zid, zid)
                val_str = f"{val:.1f}" if val < 100 else f"{int(round(val))}"
                parts.append(f"{stype}: {val_str} ({zlabel})")
                citations.append({"kind": "zone", "id": zid, "label": zlabel, "detail": f"{stype}={val_str}"})
            joined = "; ".join(parts[:5])
            facts["peaks"] = joined
            answer = (
                f"Valori maxime în ultimele 15 min: {joined}."
                if lang == "ro"
                else f"Peak readings over the last 15 minutes: {joined}."
            )

    else:
        online = sum(1 for d in devices if d.status != "offline")
        facts.update({"open_incidents": len(open_incidents), "online_devices": online, "total_devices": len(devices)})
        for inc in open_incidents[:3]:
            citations.append({
                "kind": "incident",
                "id": inc.id,
                "label": f"{inc.hazard_type} ({inc.state})",
                "detail": zones.get(inc.primary_zone_id, inc.primary_zone_id),
            })
        if open_incidents:
            inc = open_incidents[0]
            zlabel = zones.get(inc.primary_zone_id, inc.primary_zone_id)
            answer = (
                f"Clădirea are {len(open_incidents)} incident(e) activ(e) (principal: {inc.hazard_type} în {zlabel}, stare {inc.state}) "
                f"și {online}/{len(devices)} senzori online."
                if lang == "ro"
                else f"The building has {len(open_incidents)} active incident(s) (primary: {inc.hazard_type} in {zlabel}, state {inc.state}) "
                f"with {online}/{len(devices)} sensors online."
            )
        else:
            answer = (
                f"Clădirea are 0 incidente active înregistrate și {online}/{len(devices)} senzori online."
                if lang == "ro"
                else f"The building has 0 active incidents recorded and {online}/{len(devices)} sensors online."
            )

    # Optional local LLM polish if online and passes fact-verification
    source = "deterministic"
    verified = True
    if llm.accelerator_status() and llm.accelerator_status().get("online"):
        sys_prompt = (
            f"Rewrite this operational answer in 1-2 crisp {'Romanian' if lang == 'ro' else 'English'} sentences "
            "using ONLY the provided facts. Never change or invent numbers, times, or zones."
        )
        polished = await llm.chat(sys_prompt, f"Question: {question}\nGrounded answer: {answer}")
        if polished and verify_brief(polished, {"answer": answer, **facts}).ok:
            answer = polished
            source = "llm"

    return {
        "answer": answer,
        "intent": intent,
        "source": source,
        "verified": verified,
        "citations": citations,
        "suggested_questions": _SUGGESTIONS[lang],
    }
