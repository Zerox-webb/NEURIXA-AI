from fastapi import APIRouter, Query, Depends
from pydantic import BaseModel
from typing import List, Dict, Optional
from utils.jwt_handler import get_current_user
from services.medical_agent_service import run_medical_agent
from services.adverse_effects_service import get_adverse_effects
from services.drug_review_service import (
    get_drug_reviews, get_symptom_to_disease
)

router = APIRouter()

class AgentMessage(BaseModel):
    message: str
    conversation_history: List[dict] = []
    user_profile: dict = {}
    language: str = "en"

class SymptomRequest(BaseModel):
    symptoms: List[str]
    age: int
    gender: str
    duration: str
    language: str = "en"

class AdverseEffectRequest(BaseModel):
    drug_name: str
    patient_conditions: List[str] = []
    patient_age: int = 30
    language: str = "en"

# Medical AI Agent — main chat endpoint
@router.post("/chat")
async def chat_with_agent(request: AgentMessage, user_id: str = Depends(get_current_user)):
    """Main Medical AI Agent chat endpoint"""
    return run_medical_agent(
        request.message,
        request.conversation_history,
        request.user_profile,
        request.language
    )

# Symptom to Disease
@router.post("/symptom-checker")
async def symptom_checker(request: SymptomRequest, user_id: str = Depends(get_current_user)):
    return get_symptom_to_disease(
        request.symptoms,
        request.age,
        request.gender,
        request.duration,
        request.language
    )

# Adverse Effects
@router.post("/adverse-effects")
async def adverse_effects(request: AdverseEffectRequest, user_id: str = Depends(get_current_user)):
    return get_adverse_effects(
        request.drug_name,
        request.patient_conditions,
        request.patient_age,
        request.language
    )

# Drug Reviews from dataset
@router.get("/drug-reviews/{drug_name}")
async def drug_reviews(
    drug_name: str,
    language: str = Query(default="en"),
    user_id: str = Depends(get_current_user)
):
    return get_drug_reviews(drug_name, language)
