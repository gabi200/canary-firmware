"""Active learning feedback & Rules-vs-RF-vs-GBT comparison API."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.analytics.signature import feedback as fb
from app.analytics.signature import gbt as gbt_mod
from app.analytics.signature import model as rf_mod
from app.analytics.signature.features import FEATURE_NAMES
from app.api.scope import managed_buildings, manages
from app.db import get_session
from app.enums import Role
from app.models import Building, Incident, SignatureAssessmentRow
from app.security import Principal, require_roles

router = APIRouter(prefix="/api/v1", tags=["ml"])


class FeedbackIn(BaseModel):
    assessment_id: int = Field(gt=0)
    operator_label: str = Field(min_length=2, max_length=40)
    operator_note: str = Field(default="", max_length=300)


async def _check_building(session: AsyncSession, building_id: str, principal: Principal) -> None:
    if principal.role != Role.dispatcher_external and not manages(
        await managed_buildings(session, principal), building_id
    ):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "building not found")
    if await session.get(Building, building_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "building not found")


@router.post("/buildings/{building_id}/ml/feedback")
async def post_ml_feedback(
    building_id: str,
    body: FeedbackIn,
    principal: Principal = Depends(require_roles(Role.hoa_manager, Role.dispatcher_external, Role.technician)),
    session: AsyncSession = Depends(get_session),
) -> dict:
    await _check_building(session, building_id, principal)
    if body.operator_label not in fb.VALID_OPERATOR_LABELS:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            f"operator_label must be one of {sorted(fb.VALID_OPERATOR_LABELS)}",
        )
    assessment = (await session.execute(
        select(SignatureAssessmentRow, Incident.primary_zone_id)
        .join(Incident, Incident.id == SignatureAssessmentRow.incident_id)
        .where(Incident.building_id == building_id, SignatureAssessmentRow.id == body.assessment_id)
    )).one_or_none()
    if assessment is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "assessment not found")
    selected, zone_id = assessment

    row = await fb.record_feedback(
        session,
        building_id=building_id,
        incident_id=selected.incident_id,
        assessment_id=selected.id,
        zone_id=zone_id,
        rules_label=selected.label,
        rf_label=selected.shadow_label,
        operator_label=body.operator_label,
        operator_note=body.operator_note,
        created_by=principal.username,
    )
    await session.commit()
    return fb.feedback_to_dict(row)


@router.get("/buildings/{building_id}/ml/summary")
async def get_ml_summary(
    building_id: str,
    principal: Principal = Depends(require_roles(Role.hoa_manager, Role.dispatcher_external, Role.technician)),
    session: AsyncSession = Depends(get_session),
) -> dict:
    await _check_building(session, building_id, principal)
    stats = await fb.get_building_agreement_stats(session, building_id, limit=200)

    recent_rows = (
        await session.execute(
            select(SignatureAssessmentRow, Incident.primary_zone_id)
            .join(Incident, Incident.id == SignatureAssessmentRow.incident_id)
            .where(Incident.building_id == building_id)
            .order_by(SignatureAssessmentRow.ts.desc(), SignatureAssessmentRow.id.desc())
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
            "gbt_label": None,
            "gbt_confidence": None,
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
    limit: int = Query(default=1000, ge=1, le=5000),
    principal: Principal = Depends(require_roles(Role.hoa_manager, Role.technician)),
    session: AsyncSession = Depends(get_session),
) -> dict:
    await _check_building(session, building_id, principal)
    records = await fb.export_training_dataset(session, building_id, limit=limit)
    return {
        "building_id": building_id,
        "feature_names": list(FEATURE_NAMES),
        "count": len(records),
        "records": records,
    }
