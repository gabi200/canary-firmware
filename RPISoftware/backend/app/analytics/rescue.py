"""Ranked Rescue Priority Queue for emergency responders (ISU / dispatchers).

Combines unaccounted residents, explicit "needs help" check-ins, last-known LD2410/WiFi
presence recency, active hazard severity, spread ETA, and the critical signal of a
sensor node going offline shortly after detecting presence during an active hazard.
Pure, deterministic, explainable scoring (0..100).
"""

from __future__ import annotations

from dataclasses import asdict, dataclass

HAZARD_WEIGHT = {
    "evacuation": 30.0,
    "escalation": 27.0,
    "alarm": 24.0,
    "warning": 12.0,
    "verification": 10.0,
    "detection": 8.0,
    "normal": 0.0,
}


@dataclass(frozen=True)
class ZoneRescueInput:
    zone_id: str | None
    label: str
    unaccounted: int
    needs_help: int
    last_presence_ts: float | None
    node_offline_since_ts: float | None
    hazard_level: str  # normal | detection | verification | warning | alarm | escalation | evacuation
    spread_eta_s: int | None
    now_ts: float
    occupancy_estimate: int | None = None


@dataclass(frozen=True)
class RescuePriorityItem:
    rank: int
    zone_id: str | None
    label: str
    priority_score: int  # 0..100
    urgency: str  # critical | high | medium | low
    reasons: list[str]
    offline_after_presence: bool
    unaccounted: int
    occupancy_estimate: int | None
    needs_help: int
    last_presence_age_s: float | None
    hazard_level: str


def rank_rescue_priorities(zones: list[ZoneRescueInput]) -> list[RescuePriorityItem]:
    scored: list[tuple[float, dict]] = []

    for z in zones:
        score = 0.0
        reasons: list[str] = []
        presence_age = (
            max(0.0, z.now_ts - z.last_presence_ts)
            if z.last_presence_ts is not None
            else None
        )

        # 1. Explicit "needs help" check-in
        if z.needs_help > 0:
            score += min(45.0, 30.0 + z.needs_help * 10.0)
            reasons.append(f"needs_help:{z.needs_help}")

        # 2. Sensor went offline after detecting presence during an active hazard
        active_hazard = z.hazard_level in ("alarm", "escalation", "evacuation", "warning")
        offline_after_presence = (
            z.node_offline_since_ts is not None
            and z.last_presence_ts is not None
            and z.node_offline_since_ts >= z.last_presence_ts - 120.0
            and (presence_age is not None and presence_age <= 900.0)
        )
        if offline_after_presence:
            score += 32.0 if active_hazard else 20.0
            reasons.append("node_offline_after_presence")

        # 3. Unaccounted occupants
        if z.unaccounted > 0:
            score += min(28.0, z.unaccounted * 11.0)
            reasons.append(f"unaccounted:{z.unaccounted}")

        # 4. Active hazard severity
        hw = HAZARD_WEIGHT.get(z.hazard_level, 0.0)
        if hw > 0:
            score += hw
            reasons.append(f"hazard:{z.hazard_level}")

        # 5. Recent radar/WiFi presence
        if presence_age is not None and presence_age <= 300.0:
            score += 12.0
            reasons.append("recent_presence")
        elif presence_age is not None and presence_age <= 900.0:
            score += 6.0
            reasons.append("last_known_presence")

        # 6. Imminent spread ETA
        if z.spread_eta_s is not None and 0 < z.spread_eta_s <= 240:
            score += 10.0
            reasons.append(f"spread_eta:{z.spread_eta_s}s")

        final = max(0, min(100, int(round(score))))
        if final == 0 and not reasons:
            continue

        if final >= 70 or z.needs_help > 0 or (offline_after_presence and active_hazard):
            urgency = "critical"
        elif final >= 45:
            urgency = "high"
        elif final >= 20:
            urgency = "medium"
        else:
            urgency = "low"

        scored.append((
            final,
            {
                "zone_id": z.zone_id,
                "label": z.label,
                "priority_score": final,
                "urgency": urgency,
                "reasons": reasons,
                "offline_after_presence": offline_after_presence,
                "unaccounted": z.unaccounted,
                "occupancy_estimate": z.occupancy_estimate,
                "needs_help": z.needs_help,
                "last_presence_age_s": round(presence_age, 1) if presence_age is not None else None,
                "hazard_level": z.hazard_level,
            },
        ))

    scored.sort(key=lambda item: (
        not (item[1]["zone_id"] is None and item[1]["needs_help"] > 0),
        -item[0],
        item[1]["zone_id"] or "",
    ))
    return [RescuePriorityItem(rank=idx + 1, **payload) for idx, (_, payload) in enumerate(scored)]


def to_dicts(items: list[RescuePriorityItem]) -> list[dict]:
    return [asdict(i) for i in items]
