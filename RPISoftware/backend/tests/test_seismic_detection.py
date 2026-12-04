from app.detection.engine import DetectionContext, evaluate
from app.detection.thresholds import THRESHOLDS, Thresholds
from app.enums import AUTO_EVAC_HAZARDS, LATCHED_HAZARDS, EdgeState, HazardType, IncidentState, SensorType, Severity


def ctx(devices=1, samples=1, peak_critical=False, state=IncidentState.normal):
    return DetectionContext(
        current_state=state,
        samples_over_threshold=samples,
        distinct_devices_over=devices,
        neighbor_corroboration=False,
        unaccounted_gt0=False,
        peak_critical=peak_critical,
    )


def test_single_node_critical_only_verification():
    d = evaluate(SensorType.seismic, 0.3, EdgeState.alarm, ctx(devices=1, samples=5, peak_critical=True))
    assert d.target_state == IncidentState.verification
    assert d.reason == "seismic_single_node"
    assert d.fast_path is False


def test_same_device_repeats_do_not_corroborate():
    d = evaluate(SensorType.seismic, 0.08, EdgeState.warn, ctx(devices=1, samples=10))
    assert d.target_state == IncidentState.verification


def test_two_nodes_warning_alarm():
    d = evaluate(SensorType.seismic, 0.08, EdgeState.warn, ctx(devices=2))
    assert d.target_state == IncidentState.alarm
    assert d.severity == Severity.warning
    assert d.reason == "seismic_corroborated"
    assert d.escalation_warranted is False


def test_two_nodes_critical_escalation():
    d = evaluate(SensorType.seismic, 0.08, EdgeState.warn, ctx(devices=2, peak_critical=True))
    assert d.target_state == IncidentState.escalation
    assert d.severity == Severity.critical
    assert d.escalation_warranted is True


def test_below_detection_no_signal():
    d = evaluate(SensorType.seismic, 0.03, EdgeState.normal, ctx())
    assert d.target_state is None


def test_seismic_not_auto_evac():
    assert HazardType.seismic not in AUTO_EVAC_HAZARDS
    assert HazardType.seismic in LATCHED_HAZARDS
    assert THRESHOLDS[SensorType.seismic] == Thresholds(0.05, 0.15, 0.02, "g")


def test_gas_single_node_critical_unchanged():
    d = evaluate(SensorType.combustible_gas, 6000, EdgeState.alarm, ctx())
    assert d.target_state == IncidentState.evacuation
