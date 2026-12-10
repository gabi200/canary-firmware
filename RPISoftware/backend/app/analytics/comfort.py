"""Daily Comfort, Condensation / Mould Risk (Dew Point), and Indoor Air Quality (IAQ) digest.

Pure, zero-dependency calculations from existing Canary air-node channels (temperature,
relative humidity, PM2.5, CO). Gives residents and HOA managers daily value outside of
emergencies while staying strictly advisory.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

_MAGNUS_A = 17.625
_MAGNUS_B = 243.04


def _say(lang: str, en: str, ro: str, de: str) -> str:
    """The advice in `lang` (ro | de, anything else English)."""
    return {"ro": ro, "de": de}.get(lang, en)

def dew_point_c(temp_c: float, rh_pct: float) -> float:
    """Magnus-Tetens dew point in Celsius."""
    rh = max(1.0, min(100.0, rh_pct))
    gamma = math.log(rh / 100.0) + (_MAGNUS_A * temp_c) / (_MAGNUS_B + temp_c)
    return round((_MAGNUS_B * gamma) / (_MAGNUS_A - gamma), 1)


def mould_risk(temp_c: float, rh_pct: float) -> tuple[str, float]:
    """Return (risk_level, dew_point_spread_c).

    risk_level:
      - 'high': RH >= 70% or dew-point spread <= 2.5 C (active condensation risk)
      - 'moderate': RH >= 60% or dew-point spread <= 4.5 C
      - 'low': otherwise
    """
    dp = dew_point_c(temp_c, rh_pct)
    spread = round(temp_c - dp, 1)
    if rh_pct >= 70.0 or spread <= 2.5:
        return "high", spread
    if rh_pct >= 60.0 or spread <= 4.5:
        return "moderate", spread
    return "low", spread


@dataclass(frozen=True)
class ZoneComfortDigest:
    zone_id: str
    label: str
    temperature_c: float | None
    humidity_pct: float | None
    dew_point_c: float | None
    dew_spread_c: float | None
    mould_risk: str  # low | moderate | high | unknown
    pm2_5: float | None
    co_ppm: float | None
    iaq_score: int | None  # 0..100
    iaq_grade: str  # excellent | good | fair | poor | unknown
    advice: str
    data_source: str  # live | readings | no_data


def _grade(score: int) -> str:
    if score >= 85:
        return "excellent"
    if score >= 68:
        return "good"
    if score >= 45:
        return "fair"
    return "poor"


def compute_zone_comfort(
    *,
    zone_id: str,
    label: str,
    temperature_c: float | None,
    humidity_pct: float | None,
    pm2_5: float | None,
    co_ppm: float | None,
    lang: str = "en",
    data_source: str = "live",
) -> ZoneComfortDigest:
    dp: float | None = None
    spread: float | None = None
    risk = "unknown"
    if temperature_c is not None and humidity_pct is not None:
        dp = dew_point_c(temperature_c, humidity_pct)
        risk, spread = mould_risk(temperature_c, humidity_pct)

    penalties = 0.0
    has_any = any(v is not None for v in (temperature_c, humidity_pct, pm2_5, co_ppm))
    if not has_any:
        return ZoneComfortDigest(
            zone_id=zone_id,
            label=label,
            temperature_c=None,
            humidity_pct=None,
            dew_point_c=None,
            dew_spread_c=None,
            mould_risk="unknown",
            pm2_5=None,
            co_ppm=None,
            iaq_score=None,
            iaq_grade="unknown",
            advice=_say(lang, "No recent climate readings.", "Nu există date recente de climat.",
                        "Keine aktuellen Klimawerte."),
            data_source="no_data",
        )

    if pm2_5 is not None:
        if pm2_5 > 12.0:
            penalties += min(45.0, (pm2_5 - 12.0) * 0.9)
    if co_ppm is not None and co_ppm > 4.0:
        penalties += min(45.0, (co_ppm - 4.0) * 2.5)
    if humidity_pct is not None:
        if humidity_pct > 60.0:
            penalties += min(25.0, (humidity_pct - 60.0) * 1.1)
        elif humidity_pct < 35.0:
            penalties += min(15.0, (35.0 - humidity_pct) * 0.7)
    if temperature_c is not None:
        if temperature_c < 18.0:
            penalties += min(12.0, (18.0 - temperature_c) * 2.0)
        elif temperature_c > 26.0:
            penalties += min(12.0, (temperature_c - 26.0) * 2.0)

    score = max(0, min(100, int(round(100.0 - penalties))))
    grade = _grade(score)

    if risk == "high":
        advice = _say(
            lang,
            "High condensation & mould risk — ventilate or dehumidify this room.",
            "Risc ridicat de condens și mucegai — aerisiți sau porniți dezumidificarea.",
            "Hohes Kondensations- und Schimmelrisiko — lüften oder entfeuchten.",
        )
    elif pm2_5 is not None and pm2_5 > 35.0:
        advice = _say(
            lang,
            "Elevated fine particles (PM2.5) — air out the room.",
            "Particule fine (PM2.5) ridicate — aerisiți zona.",
            "Erhöhter Feinstaub (PM2.5) — den Raum lüften.",
        )
    elif risk == "moderate":
        advice = _say(
            lang,
            "Humidity slightly elevated — brief ventilation recommended.",
            "Umiditate ușor crescută — recomandată o aerisire scurtă.",
            "Luftfeuchtigkeit leicht erhöht — kurzes Lüften empfohlen.",
        )
    elif humidity_pct is not None and humidity_pct < 35.0:
        advice = _say(
            lang,
            "Dry air — humidity is below the 40–60% comfort band.",
            "Aer uscat — umiditatea este sub intervalul de confort (40–60%).",
            "Trockene Luft — die Luftfeuchtigkeit liegt unter dem Komfortbereich von 40–60 %.",
        )
    else:
        advice = _say(
            lang,
            "Good indoor air quality and low mould risk.",
            "Calitate bună a aerului și risc scăzut de mucegai.",
            "Gute Raumluftqualität und geringes Schimmelrisiko.",
        )

    return ZoneComfortDigest(
        zone_id=zone_id,
        label=label,
        temperature_c=round(temperature_c, 1) if temperature_c is not None else None,
        humidity_pct=round(humidity_pct, 1) if humidity_pct is not None else None,
        dew_point_c=dp,
        dew_spread_c=spread,
        mould_risk=risk,
        pm2_5=round(pm2_5, 1) if pm2_5 is not None else None,
        co_ppm=round(co_ppm, 1) if co_ppm is not None else None,
        iaq_score=score,
        iaq_grade=grade,
        advice=advice,
        data_source=data_source,
    )
