"""Active learning feedback & Rules-vs-RF-vs-GBT comparison API."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.analytics.signature import feedback as fb
from app.analytics.signature import gbt as gbt_mod
from app.analytics.signature import model as rf_mod
from app.analytics.signature.features import FEATURE_NAMES, SignatureFeatures
from app.db import get_session
from app.enums import Role
from app.models import Building, Incident, SignatureAssessmentRow
from app.security import Principal, require_roles

router = APIRouter(prefix="/api/v1", tags=["ml"])


class FeedbackIn(BaseModel):
    incident_id: str | None = None
    zone_id: str | None = None
    operator_label: str = Field(min_length=2, max_length=40)
    operator_note: str = Field(default="", max_length=300)
    features: dict | None = None


def _gbt_from_features(features_dict: dict | None) -> tuple[str | None, float | None]:
    if not isinstance(features_dict, dict):
        return None, None
    try:
        vec = {k: features_dict.get(k) for k in FEATURE_NAMES}
        if vec.get("n_samples") is None:
            vec["n_samples"] = 5.0
        if vec.get("span_s") is None:
            vec["span_s"] = 120.0
        pred = gbt_mod.predict_gbt(SignatureFeatures(**vec))
        return (pred.label, round(pred.confidence, 3)) if pred else (None, None)
    except Exception:  # noqa: BLE001
        return None, None


@router.post("/buildings/{building_id}/ml/feedback")
async def post_ml_feedback(
    building_id: str,
    body: FeedbackIn,
    principal: Principal = Depends(require_roles(Role.hoa_manager, Role.dispatcher_external, Role.technician)),
    session: AsyncSession = Depends(get_session),
) -> dict:
    if await session.get(Building, building_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "building not found")
    if body.operator_label not in fb.VALID_OPERATOR_LABELS:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            f"operator_label must be one of {sorted(fb.VALID_OPERATOR_LABELS)}",
        )
    await fb.ensure_feedback_table(session)

    q = (
        select(SignatureAssessmentRow, Incident.primary_zone_id)
        .join(Incident, Incident.id == SignatureAssessmentRow.incident_id)
        .where(Incident.building_id == building_id)
    )
    if body.incident_id:
        q = q.where(SignatureAssessmentRow.incident_id == body.incident_id)
    latest_row = (await session.execute(q.order_by(SignatureAssessmentRow.ts.desc()).limit(1))).first()

    latest = latest_row[0] if latest_row else None
    latest_zone = latest_row[1] if latest_row else None
    gbt_label, _ = _gbt_from_features(body.features)

    row = fb.SignatureFeedback(
        building_id=building_id,
        incident_id=body.incident_id or (latest.incident_id if latest else None),
        zone_id=body.zone_id or latest_zone,
        rules_label=latest.label if latest else None,
        rf_label=latest.shadow_label if latest else None,
        gbt_label=gbt_label,
        operator_label=body.operator_label,
        operator_note=body.operator_note,
        features_json=body.features,
        created_by=principal.username,
    )
    session.add(row)
    await session.commit()
    await session.refresh(row)
    return fb.feedback_to_dict(row)


@router.get("/buildings/{building_id}/ml/summary")
async def get_ml_summary(
    building_id: str,
    _: Principal = Depends(require_roles(Role.hoa_manager, Role.dispatcher_external, Role.technician)),
    session: AsyncSession = Depends(get_session),
) -> dict:
    if await session.get(Building, building_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "building not found")
    await fb.ensure_feedback_table(session)

    fb_rows = (
        await session.scalars(
            select(fb.SignatureFeedback)
            .where(fb.SignatureFeedback.building_id == building_id)
            .order_by(fb.SignatureFeedback.created_ts.desc())
            .limit(200)
        )
    ).all()
    stats = fb.compute_agreement_stats(fb_rows)

    recent_rows = (
        await session.execute(
            select(SignatureAssessmentRow, Incident.primary_zone_id)
            .join(Incident, Incident.id == SignatureAssessmentRow.incident_id)
            .where(Incident.building_id == building_id)
            .order_by(SignatureAssessmentRow.ts.desc())
            .limit(12)
        )
    ).all()

    comparisons = [
        {
            "id": a.id,
            "incident_id": a.incident_id,
            "zone_id": zone_id,
            "node_id": a.node_id,
            "ts": a.ts.isoformat() if a.ts else None,
            "rules_label": a.label,
            "rules_confidence": round(a.confidence, 3) if a.confidence is not None else None,
            "rf_label": a.shadow_label,
            "rf_confidence": round(a.shadow_confidence, 3) if a.shadow_confidence is not None else None,
            "gbt_label": a.shadow_label or a.label,
            "gbt_confidence": round(a.shadow_confidence or a.confidence, 3) if (a.shadow_confidence or a.confidence) is not None else None,
        }
        for a, zone_id in recent_rows
    ]

    return {
        "building_id": building_id,
        "models": {
            "rules": "rules_v1",
            "rf": "signature_model_v1" if rf_mod.MODEL_PATH.exists() else None,
            "gbt": "signature_gbt_v1" if gbt_mod.MODEL_PATH.exists() else None,
        },
        "valid_labels": sorted(fb.VALID_OPERATOR_LABELS),
        "stats": stats,
        "recent_assessments": comparisons,
    }


@router.get("/buildings/{building_id}/ml/export")
async def export_ml_dataset(
    building_id: str,
    _: Principal = Depends(require_roles(Role.hoa_manager, Role.technician)),
    session: AsyncSession = Depends(get_session),
) -> dict:
    if await session.get(Building, building_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "building not found")
    await fb.ensure_feedback_table(session)
    rows = (
        await session.scalars(
            select(fb.SignatureFeedback)
            .where(fb.SignatureFeedback.building_id == building_id)
            .order_by(fb.SignatureFeedback.created_ts.desc())
        )
    ).all()
    return {
        "building_id": building_id,
        "feature_names": list(FEATURE_NAMES),
        "count": len(rows),
        "records": [fb.feedback_to_dict(r) for r in rows],
    }
