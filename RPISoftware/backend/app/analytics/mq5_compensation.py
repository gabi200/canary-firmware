"""Pure-Python MQ5 temperature & humidity drift compensation (online ridge regression).

MQ-series semiconductor gas sensors drift noticeably with ambient temperature and relative
humidity. Because the Canary air node already measures both via its PMS5003T, we fit a
lightweight 3-parameter linear ridge model per device on calm (non-incident) history:

    expected_adc = w0 + w_t * temp_c + w_h * humidity_pct

Solved analytically via 3x3 Gaussian elimination with zero third-party dependencies.
The leftover `compensated_residual = raw_adc - expected_adc` isolates genuine gas rises
from weather or shower-humidity drift.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

MIN_SAMPLES = 10
RIDGE_LAMBDA = 1e-2


@dataclass(frozen=True)
class Mq5Sample:
    temp_c: float
    humidity_pct: float
    gas_adc: float


@dataclass(frozen=True)
class Mq5Model:
    w0: float
    w_t: float
    w_h: float
    sample_count: int
    r2: float


@dataclass(frozen=True)
class Mq5CompensationResult:
    raw_adc: float
    expected_adc: float
    compensated_residual: float
    drift_explained_pct: float
    sample_count: int
    calibrated: bool


def _solve_3x3(a: list[list[float]], b: list[float]) -> tuple[float, float, float] | None:
    """Gaussian elimination with partial pivoting for a 3x3 linear system."""
    m = [row[:] + [rhs] for row, rhs in zip(a, b)]
    for col in range(3):
        pivot = max(range(col, 3), key=lambda r: abs(m[r][col]))
        if abs(m[pivot][col]) < 1e-12:
            return None
        m[col], m[pivot] = m[pivot], m[col]
        div = m[col][col]
        for j in range(col, 4):
            m[col][j] /= div
        for r in range(3):
            if r == col:
                continue
            factor = m[r][col]
            for j in range(col, 4):
                m[r][j] -= factor * m[col][j]
    return m[0][3], m[1][3], m[2][3]


def fit_mq5_baseline(samples: Sequence[Mq5Sample], *, ridge: float = RIDGE_LAMBDA) -> Mq5Model | None:
    clean = [
        s
        for s in samples
        if math.isfinite(s.temp_c) and math.isfinite(s.humidity_pct) and math.isfinite(s.gas_adc)
    ]
    n = len(clean)
    if n < MIN_SAMPLES:
        return None

    # Normal equations X^T X w = X^T y with ridge penalty on slopes (w_t, w_h)
    xtx = [[0.0] * 3 for _ in range(3)]
    xty = [0.0] * 3
    for s in clean:
        row = (1.0, s.temp_c, s.humidity_pct)
        for i in range(3):
            xty[i] += row[i] * s.gas_adc
            for j in range(3):
                xtx[i][j] += row[i] * row[j]
    xtx[1][1] += ridge
    xtx[2][2] += ridge

    solved = _solve_3x3(xtx, xty)
    if solved is None:
        return None
    w0, w_t, w_h = solved

    mean_y = sum(s.gas_adc for s in clean) / n
    ss_tot = sum((s.gas_adc - mean_y) ** 2 for s in clean)
    ss_res = sum((s.gas_adc - (w0 + w_t * s.temp_c + w_h * s.humidity_pct)) ** 2 for s in clean)
    r2 = max(0.0, min(1.0, 1.0 - ss_res / ss_tot)) if ss_tot > 1e-9 else 0.0
    return Mq5Model(w0=w0, w_t=w_t, w_h=w_h, sample_count=n, r2=r2)


def compensate(
    *,
    temp_c: float,
    humidity_pct: float,
    raw_adc: float,
    model: Mq5Model | None,
) -> Mq5CompensationResult:
    if model is None:
        return Mq5CompensationResult(
            raw_adc=round(raw_adc, 1),
            expected_adc=round(raw_adc, 1),
            compensated_residual=0.0,
            drift_explained_pct=0.0,
            sample_count=0,
            calibrated=False,
        )
    expected = model.w0 + model.w_t * temp_c + model.w_h * humidity_pct
    residual = raw_adc - expected
    return Mq5CompensationResult(
        raw_adc=round(raw_adc, 1),
        expected_adc=round(expected, 1),
        compensated_residual=round(residual, 1),
        drift_explained_pct=round(model.r2 * 100.0, 1),
        sample_count=model.sample_count,
        calibrated=True,
    )
