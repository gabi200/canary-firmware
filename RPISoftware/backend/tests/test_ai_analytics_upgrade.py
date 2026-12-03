"""Unit tests for the AI, ML, signal processing, graph spread, live evacuation, and rescue upgrades."""

from __future__ import annotations

from app.ai.verifier import verify_brief
from app.analytics.comfort import compute_zone_comfort, dew_point_c, mould_risk
from app.analytics.mq5_compensation import Mq5Sample, compensate, fit_mq5_baseline
from app.analytics.rescue import ZoneRescueInput, rank_rescue_priorities
from app.analytics.signature.features import FEATURE_NAMES, SignatureFeatures
from app.analytics.signature.gbt import predict_gbt
from app.analytics.spread import HazardObservation, ZoneEdge, ZoneNode, forecast_spread, localize_bayesian
from app.scenario.live_evacuation import compute_live_evacuation


def test_verifier_accepts_grounded_en_and_ro_brief():
    facts = {
        "hazard": "combustible_gas",
        "state": "alarm",
        "opened": "14:20",
        "source_zone": "Bucătărie",
        "source_confidence": 0.72,
        "people": {"present_estimate": 4, "confirmed_safe": 2, "need_help": 0, "unaccounted": 2},
    }
    ok_ro = verify_brief(
        "Scurgere de gaz în Bucătărie de la 14:20 (încredere 72%). 4 persoane estimate, 2 confirmate, 2 neconfirmate.",
        facts,
    )
    assert ok_ro.ok, ok_ro.reasons

    bad_num = verify_brief("Gas leak at 14:20 with 99 people unaccounted and 85% confidence.", facts)
    assert not bad_num.ok
    assert any("invented" in r for r in bad_num.reasons)

    bad_pii = verify_brief("Contact +40712345678 regarding alarm at 14:20.", facts)
    assert not bad_pii.ok
    assert "pii_phone_detected" in bad_pii.reasons


def test_gbt_shadow_classifier_patterns():
    base = {k: None for k in FEATURE_NAMES}
    base["n_samples"] = 12.0
    base["span_s"] = 120.0

    # Gas leak: high rise_gas, flat CO/PM
    gas_pred = predict_gbt(SignatureFeatures(**{**base, "rise_gas": 2.5, "decay_gas": 0.05, "rise_co": 0.0, "rise_pm2_5": 0.0}))
    assert gas_pred is not None
    assert gas_pred.label == "gas_leak"
    assert abs(sum(gas_pred.probabilities.values()) - 1.0) < 1e-3

    # Steam: high rh_delta + rise_pm2_5 + no CO
    steam_pred = predict_gbt(SignatureFeatures(**{**base, "rh_delta": 18.0, "rise_pm2_5": 1.8, "rise_co": 0.0, "temp_rate": 0.1}))
    assert steam_pred is not None
    assert steam_pred.label == "steam"


def test_mq5_temp_rh_compensation():
    # True baseline: 400 + 8*T + 3*RH
    samples = [
        Mq5Sample(temp_c=18.0 + (i % 7), humidity_pct=40.0 + (i * 2 % 30), gas_adc=400.0 + 8.0 * (18.0 + (i % 7)) + 3.0 * (40.0 + (i * 2 % 30)))
        for i in range(25)
    ]
    model = fit_mq5_baseline(samples)
    assert model is not None
    assert model.r2 > 0.99

    # Real gas spike of +350 ADC above temp/RH baseline
    res = compensate(temp_c=24.0, humidity_pct=65.0, raw_adc=400.0 + 8.0 * 24.0 + 3.0 * 65.0 + 350.0, model=model)
    assert res.calibrated
    assert abs(res.compensated_residual - 350.0) < 2.0


def test_comfort_mould_and_iaq():
    dp = dew_point_c(22.0, 75.0)
    assert 16.5 <= dp <= 18.0
    risk, spread = mould_risk(22.0, 75.0)
    assert risk == "high"
    assert spread < 5.0

    digest = compute_zone_comfort(
        zone_id="zone_bath", label="Bath", temperature_c=22.0, humidity_pct=75.0, pm2_5=10.0, co_ppm=0.5, lang="ro"
    )
    assert digest.mould_risk == "high"
    assert digest.iaq_score is not None and digest.iaq_score < 90


def test_graph_bayesian_spread_and_live_evacuation():
    nodes = {
        "z1": ZoneNode("z1", "Kitchen", 0, 0),
        "z2": ZoneNode("z2", "Hallway", 5, 0),
        "z3": ZoneNode("z3", "Stairwell", 10, 0),
    }
    edges = [ZoneEdge("z1", "z2", 5.0), ZoneEdge("z2", "z3", 5.0)]
    obs_one = [HazardObservation("z1", 120.0, 30.0, 100.0)]
    obs_two = [
        HazardObservation("z1", 150.0, 30.0, 100.0),
        HazardObservation("z2", 60.0, 30.0, 150.0),
    ]
    loc1 = localize_bayesian(nodes, edges, obs_one)
    loc2 = localize_bayesian(nodes, edges, obs_two)
    assert loc2.source_zone_id == "z1"
    assert loc2.uncertainty_radius_m < loc1.uncertainty_radius_m

    speed, fc = forecast_spread(nodes, edges, obs_two)
    assert speed > 0
    z3_fc = next(f for f in fc if f.zone_id == "z3")
    assert z3_fc.eta_seconds is not None and z3_fc.eta_seconds > 0

    evac = compute_live_evacuation(compromised_zone_ids=["zone_hallway"], imminent_zone_ids=["zone_boiler"])
    assert "corridor_3" in evac.blocked_zones
    assert evac.stranded_people > 0


def test_rescue_priority_offline_after_presence_ranks_first():
    now = 1000.0
    items = rank_rescue_priorities([
        ZoneRescueInput("z_hall", "Hallway", 1, 0, now - 400, None, "warning", 120, now),
        ZoneRescueInput("z_bed", "Bedroom", 2, 0, now - 90, now - 60, "alarm", 0, now),
    ])
    assert items[0].zone_id == "z_bed"
    assert items[0].offline_after_presence is True
    assert items[0].urgency == "critical"
