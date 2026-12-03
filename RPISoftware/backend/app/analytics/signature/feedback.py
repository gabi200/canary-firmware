"""Active learning feedback store and rules-vs-ML agreement metrics.

Stores operator ground-truth labels on incidents or zones alongside what the rules
engine, random-forest shadow model, and GBT shadow model predicted, plus the raw
feature dictionary so new models can be trained offline from exported JSON/JSONL.
"""

from __future__ import annotations

import json
from collections import Counter
from collections.abc import Sequence
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.analytics.signature.features import FEATURE_NAMES
from app.models import SignatureFeedback

VALID_OPERATOR_LABELS: frozenset[str] = frozenset(
    {
        "smouldering_fire",
        "flaming_fire",
        "gas_leak",
        "steam",
        "cooking",
        "aerosol",
        "false_alarm",
        "genuine",
        "drill",
    }
)

_BENIGN_MODEL_LABELS: frozenset[str] = frozenset({"steam", "cooking", "aerosol", "normal"})
_GENUINE_MODEL_LABELS: frozenset[str] = frozenset({"smouldering_fire", "flaming_fire", "gas_leak"})


def _matches_operator(predicted: str | None, operator_label: str) -> bool | None:
    """Return True/False if scorable against operator_label, or None if not scorable."""
    if predicted is None or operator_label == "drill":
        return None
    if operator_label == "false_alarm":
        return predicted in _BENIGN_MODEL_LABELS
    if operator_label == "genuine":
        return predicted in _GENUINE_MODEL_LABELS
    return predicted == operator_label


def feedback_to_dict(row: SignatureFeedback) -> dict:
    return {
        "id": row.id,
        "building_id": row.building_id,
        "incident_id": row.incident_id,
        "assessment_id": row.assessment_id,
        "zone_id": row.zone_id,
        "rules_label": row.rules_label,
        "rf_label": row.rf_label,
        "gbt_label": row.gbt_label,
        "operator_label": row.operator_label,
        "operator_note": row.operator_note,
        "features_json": row.features_json,
        "created_by": row.created_by,
        "created_ts": row.created_ts.isoformat() if row.created_ts else None,
    }


def compute_agreement_stats(
    rows: Sequence[SignatureFeedback],
    *,
    recent_limit: int = 20,
) -> dict:
    """Pure aggregation of feedback rows into accuracy and rules-vs-ML agreement metrics."""
    total = len(rows)
    label_dist = Counter(r.operator_label for r in rows)

    def _accuracy(attr: str) -> float | None:
        scored = [
            m
            for r in rows
            if (m := _matches_operator(getattr(r, attr), r.operator_label)) is not None
        ]
        if not scored:
            return None
        return round(sum(1 for m in scored if m) / len(scored), 4)

    rf_pairs = [
        (r.rules_label, r.rf_label)
        for r in rows
        if r.rules_label is not None and r.rf_label is not None
    ]
    gbt_pairs = [
        (r.rules_label, r.gbt_label)
        for r in rows
        if r.rules_label is not None and r.gbt_label is not None
    ]
    all_ml_pairs = rf_pairs + gbt_pairs

    def _agreement(pairs: list[tuple[str, str]]) -> float | None:
        if not pairs:
            return None
        return round(sum(1 for a, b in pairs if a == b) / len(pairs), 4)

    ordered = sorted(
        rows,
        key=lambda r: r.created_ts or datetime.min.replace(tzinfo=timezone.utc),
        reverse=True,
    )

    return {
        "total_feedback": total,
        "rules_accuracy": _accuracy("rules_label"),
        "rf_accuracy": _accuracy("rf_label"),
        "gbt_accuracy": _accuracy("gbt_label"),
        "rules_vs_ml_agreement": _agreement(all_ml_pairs),
        "rules_vs_rf_agreement": _agreement(rf_pairs),
        "rules_vs_gbt_agreement": _agreement(gbt_pairs),
        "label_distribution": dict(sorted(label_dist.items())),
        "recent_feedback": [feedback_to_dict(r) for r in ordered[:recent_limit]],
    }


async def record_feedback(
    session: AsyncSession,
    *,
    building_id: str,
    operator_label: str,
    incident_id: str | None = None,
    assessment_id: int | None = None,
    zone_id: str | None = None,
    rules_label: str | None = None,
    rf_label: str | None = None,
    gbt_label: str | None = None,
    operator_note: str = "",
    features_json: dict | None = None,
    created_by: str = "system",
) -> SignatureFeedback:
    if operator_label not in VALID_OPERATOR_LABELS:
        raise ValueError(f"invalid operator_label: {operator_label!r}")
    row = SignatureFeedback(
        building_id=building_id,
        incident_id=incident_id,
        assessment_id=assessment_id,
        zone_id=zone_id,
        rules_label=rules_label,
        rf_label=rf_label,
        gbt_label=gbt_label,
        operator_label=operator_label,
        operator_note=operator_note,
        features_json=features_json,
        created_by=created_by,
    )
    session.add(row)
    await session.flush()
    return row


async def get_building_agreement_stats(
    session: AsyncSession,
    building_id: str,
    *,
    recent_limit: int = 20,
    limit: int | None = None,
) -> dict:
    rows = await _recent_feedback(session, building_id, limit)
    return compute_agreement_stats(rows, recent_limit=recent_limit)


async def _recent_feedback(
    session: AsyncSession, building_id: str, limit: int | None,
) -> Sequence[SignatureFeedback]:
    return (await session.scalars(
        select(SignatureFeedback)
        .where(SignatureFeedback.building_id == building_id)
        .order_by(SignatureFeedback.created_ts.desc(), SignatureFeedback.id.desc())
        .limit(limit)
    )).all()


async def export_training_dataset(
    session: AsyncSession,
    building_id: str,
    *,
    limit: int | None = None,
) -> list[dict]:
    """Return labeled training records aligned to `FEATURE_NAMES`."""
    rows = await _recent_feedback(session, building_id, limit)
    records: list[dict] = []
    for row in rows if limit is not None else reversed(rows):
        feats = row.features_json if isinstance(row.features_json, dict) else {}
        vector = [feats.get(name) for name in FEATURE_NAMES] if feats else None
        records.append(
            {
                **feedback_to_dict(row),
                "features": feats or None,
                "feature_vector": vector,
            }
        )
    return records


def format_jsonl(records: Sequence[dict]) -> str:
    """Format exported dataset records as newline-delimited JSON (JSONL)."""
    return "\n".join(json.dumps(rec, separators=(",", ":")) for rec in records)
