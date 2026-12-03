"""Grounded "Ask the Hub" Q&A endpoint for dispatchers and HOA managers."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.ai.qa import answer_question
from app.db import get_session
from app.enums import Role
from app.i18n import current_language
from app.models import Building
from app.security import Principal, require_roles

router = APIRouter(prefix="/api/v1", tags=["ai"])


class AskHubIn(BaseModel):
    question: str = Field(min_length=2, max_length=400)
    incident_id: str | None = None


class CitationOut(BaseModel):
    kind: str
    id: str
    label: str
    detail: str


class AskHubOut(BaseModel):
    answer: str
    intent: str
    source: str
    verified: bool
    citations: list[CitationOut]
    suggested_questions: list[str]


@router.post("/buildings/{building_id}/ask", response_model=AskHubOut)
async def ask_hub(
    building_id: str,
    body: AskHubIn,
    _: Principal = Depends(require_roles(Role.hoa_manager, Role.dispatcher_external)),
    session: AsyncSession = Depends(get_session),
) -> AskHubOut:
    building = await session.get(Building, building_id)
    if building is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "building not found")
    result = await answer_question(
        session,
        building_id,
        body.question,
        lang=current_language(),
        incident_id=body.incident_id,
    )
    return AskHubOut(**result)
