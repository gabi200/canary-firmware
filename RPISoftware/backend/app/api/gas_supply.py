"""Gas supply of the building an incident belongs to (app.seismic.gas_supply). Read-only.
Residents get the summary state only, not the building's list of valve nodes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app import seismic
from app.api.routes import incident_reader
from app.db import get_session
from app.enums import HazardType, Role
from app.models import Incident
from app.schemas import IncidentGasSupplyOut
from app.security import Principal

router = APIRouter(prefix="/api/v1", tags=["incidents"])


@router.get("/incidents/{incident_id}/gas-supply", response_model=IncidentGasSupplyOut)
async def get_gas_supply(
    incident_id: str,
    principal: Principal = Depends(incident_reader),
    session: AsyncSession = Depends(get_session),
) -> IncidentGasSupplyOut:
    incident = await session.get(Incident, incident_id)
    if incident is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "incident not found")
    if incident.hazard_type != HazardType.seismic.value:
        return IncidentGasSupplyOut(incident_id=incident_id, applicable=False, state="no_valves", nodes=[])
    supply = await seismic.gas_supply(session, incident.building_id)
    if principal.role == Role.resident:
        supply.nodes = []
    return IncidentGasSupplyOut(incident_id=incident_id, applicable=True, **supply.model_dump())
