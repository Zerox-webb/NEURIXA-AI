from fastapi import APIRouter, Depends
from typing import List
from pydantic import BaseModel
from utils.jwt_handler import get_current_user
from schemas.neurixa_schemas import SafetyAlert, InteractionResult, DiseasePrediction
from services.safety_service import check_immediate_safety

router = APIRouter()

class SafetyCheckRequest(BaseModel):
    interactions: List[InteractionResult] = []
    diseases: List[DiseasePrediction] = []

@router.post("/check", response_model=List[SafetyAlert])
async def check_safety(request: SafetyCheckRequest, user_id: str = Depends(get_current_user)):
    """
    Stage 9: Generate immediate safety alerts based on intermediate pipeline outputs.
    """
    alerts = check_immediate_safety(request.interactions, request.diseases)
    return alerts
