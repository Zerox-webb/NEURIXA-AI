from fastapi import APIRouter, Depends, HTTPException
from typing import List
from pydantic import BaseModel
from utils.jwt_handler import get_current_user
from schemas.neurixa_schemas import DiseasePrediction
from services.input_service import get_session
from services.disease_service import get_disease_predictions

router = APIRouter()

# ← MOVE CLASS DEFINITION UP, before the route that uses it
class DiagnosticRequest(BaseModel):
    symptoms: List[str]
    age: int
    gender: str
    duration: str
    severity: str = "moderate"
    language: str = "en"


@router.post("/predict", response_model=List[DiseasePrediction])
async def predict_disease(
    symptoms: List[str], 
    session_id: str = None,
    user_id: str = Depends(get_current_user)
):
    """
    Stage 4: Predict disease from symptoms.
    """
    if not symptoms and session_id:
        try:
            context = get_session(session_id)
            symptoms = context.symptoms
        except ValueError:
            pass
            
    if not symptoms:
        raise HTTPException(status_code=400, detail="No symptoms provided for prediction.")
        
    predictions = get_disease_predictions(symptoms)
    return predictions


@router.post("/diagnose")
async def diagnose_disease(request: DiagnosticRequest, user_id: str = Depends(get_current_user)):
    """
    Full doctor-style disease consultation.
    Uses trained model + Llama 3 for humanized results.
    """
    from services.disease_diagnostic_service import run_disease_prediction
    return run_disease_prediction(
        symptoms=request.symptoms,
        age=request.age,
        gender=request.gender,
        duration=request.duration,
        severity=request.severity,
        language=request.language
    )