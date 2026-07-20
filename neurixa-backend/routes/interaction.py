from fastapi import APIRouter, Depends, HTTPException
from typing import List
from utils.jwt_handler import get_current_user
from schemas.neurixa_schemas import InteractionResult, DrugProfile
from services.interaction_service import analyze_interactions

router = APIRouter()

@router.post("/check", response_model=List[InteractionResult])
async def check_interaction(
    drugs: List[DrugProfile],
    user_id: str = Depends(get_current_user)
):
    """
    Stage 6: Check interactions among a list of drugs.
    """
    if len(drugs) < 2:
        raise HTTPException(status_code=400, detail="Provide at least two drugs.")
        
    interactions = analyze_interactions(drugs)
    return interactions
