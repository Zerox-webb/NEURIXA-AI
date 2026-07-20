from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from utils.jwt_handler import get_current_user
from schemas.neurixa_schemas import DrugProfile
from services.drugs_service import identify_drug
from services.medication_llm_service import (
    get_human_friendly_composition,
    get_human_friendly_contraindications,
    suggest_safer_medicines,
    get_raw_composition_from_db,
    get_raw_contraindications_from_db
)

router = APIRouter()

class DrugIdentifyRequest(BaseModel):
    drug_name: str

@router.post("/identify", response_model=DrugProfile)
async def identify_medicine(request: DrugIdentifyRequest, user_id: str = Depends(get_current_user)):
    """
    Stage 5: Identify medicine by name.
    """
    profile = identify_drug(request.drug_name)
    return profile

@router.get("/composition/{drug_name}")
async def get_composition(
    drug_name: str,
    language: str = Query(default="en")
):
    """
    Returns chemical composition in human-friendly language.
    Automatically responds in user's preferred language.
    """
    raw = get_raw_composition_from_db(drug_name)
    friendly = get_human_friendly_composition(drug_name, raw, language)
    if not isinstance(friendly, dict):
        friendly = {}
    return {
        "drug": drug_name,
        "language": language,
        "composition": friendly.get("ingredients") or [],
        "summary": friendly.get("composition_summary") or friendly.get("summary") or "No composition summary available."
    }


@router.post("/contraindications")
async def get_contraindications(
    drug_name: str,
    patient_conditions: list[str],
    language: str = Query(default="en")
):
    """
    Returns contraindications explained in simple patient language.
    Highlights ones relevant to THIS patient.
    """
    raw = get_raw_contraindications_from_db(drug_name)
    friendly = get_human_friendly_contraindications(
        drug_name, raw, patient_conditions, language
    )
    if not isinstance(friendly, dict):
        friendly = {}
    return {
        "drug": drug_name,
        "language": language,
        "patient_conditions": patient_conditions,
        "contraindications": friendly.get("contraindications") or [],
        "pregnancy_safety": friendly.get("pregnancy_safety") or "Consult a doctor for pregnancy safety details.",
        "child_safety": friendly.get("child_safety") or "Consult a pediatrician for child safety details.",
        "summary": friendly.get("contraindication_summary") or friendly.get("summary") or "No contraindications summary available."
    }


@router.post("/suggest-alternatives")
async def get_medicine_suggestions(
    current_drugs: list[str],
    patient_conditions: list[str],
    dangerous_interactions: list[dict],
    patient_allergies: list[str] = [],
    language: str = Query(default="en")
):
    """
    LLM suggests safer medicines written in simple friendly language.
    """
    result = suggest_safer_medicines(
        current_drugs,
        patient_conditions,
        dangerous_interactions,
        patient_allergies,
        language
    )
    if not isinstance(result, dict):
        result = {}
    return {
        "language": language,
        "suggestions": result.get("suggestions") or [],
        "overall_message": result.get("overall_message") or result.get("message") or "Consult a doctor for alternative medicine recommendations.",
        "urgent": result.get("urgent", False),
        "disclaimer": result.get("disclaimer") or "Always consult your doctor before changing any medicine."
    }


class DrugInteractionRequest(BaseModel):
    drugs: list[str]
    language: str = "en"

@router.post("/interaction/check")
async def check_drugs_interaction(request: DrugInteractionRequest, user_id: str = Depends(get_current_user)):
    """
    Combined drug interaction check using ML dataset + LLM explanations.
    """
    from services.medical_agent_service import check_interactions_from_dataset
    from services.medication_llm_service import translate_data, call_llm
    import json
    
    model_results = check_interactions_from_dataset(request.drugs)
    
    prompt = f"""
    You are Dr. NEURIXA. Explain these drug interactions detected by our model:
    {json.dumps(model_results, indent=2)}

    Explain them in simple, everyday language. Group them by severity.
    For each interaction, explain:
    1. Why it is dangerous
    2. What the patient might feel
    3. What they should do (e.g., take them at different times, stop taking, check with doctor)

    Respond ONLY in JSON:
    {{
        "summary": "Brief overall safety summary",
        "detailed_interactions": [
            {{
                "drug_a": "Drug name A",
                "drug_b": "Drug name B",
                "severity": "low/medium/high/critical",
                "what_happens": "Simple explanation of what happens in the body",
                "symptoms_to_watch": ["symptom 1", "symptom 2"],
                "recommendation": "What the patient should do"
            }}
        ],
        "disclaimer": "..."
    }}
    """
    
    try:
        llm_explanation = call_llm(prompt, request.language)
    except Exception as e:
        print(f"Error in drugs interaction LLM explanation: {e}")
        llm_explanation = {
            "summary": "Potential interactions were checked. Details are listed below.",
            "detailed_interactions": [
                {
                    "drug_a": i["drug_a"],
                    "drug_b": i["drug_b"],
                    "severity": i["severity"].lower(),
                    "what_happens": f"Potential interaction detected between {i['drug_a']} and {i['drug_b']}.",
                    "symptoms_to_watch": ["Mild discomfort", "Nausea"],
                    "recommendation": "Consult a pharmacist to adjust dosage timing."
                }
                for i in model_results
            ],
            "disclaimer": "⚕️ Educational info only. Consult a doctor."
        }
        llm_explanation = translate_data(llm_explanation, request.language)
        
    return {
        "model_results": model_results,
        "llm_explanation": llm_explanation
    }


