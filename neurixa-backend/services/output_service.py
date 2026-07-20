from schemas.neurixa_schemas import FinalOutput, Disclaimer, PatientContext
from services.interaction_service import analyze_interactions
from services.disease_service import get_disease_predictions
from services.llm_service import generate_llm_response
from utils.prompts import disease_explanation_prompt
from services.safety_service import check_immediate_safety
from datetime import datetime

async def assemble_final_output(session_id: str, context: PatientContext) -> FinalOutput:
    """
    Stage 11: Final Output Assembler
    Runs the full end-to-end flow sequentially or parallelly.
    """
    # 1. Disease Prediction
    diseases = get_disease_predictions(context.symptoms) if context.symptoms else []
    
    # 2. Drug Interactions
    interactions = analyze_interactions(context.drugs) if len(context.drugs) >= 2 else []
    
    # 3. Safety Alerts
    safety_alerts = check_immediate_safety(interactions, diseases)
    
    # 4. LLM Summary
    llm_recommendations = ""
    if diseases:
        primary_disease = diseases[0]
        prompt = disease_explanation_prompt(primary_disease.disease_name, primary_disease.severity.value)
        llm_recommendations = await generate_llm_response(prompt)
        
    output = FinalOutput(
        session_id=session_id,
        disease_predictions=diseases,
        medicine_details=context.drugs,
        drug_interactions=interactions,
        adverse_effects=[],
        side_effects=[],
        prevention_tips=[],
        llm_recommendations=llm_recommendations,
        safety_alerts=safety_alerts,
        dosage_info="Dosage info pending...",
        disclaimer=Disclaimer(),
        timestamp=datetime.utcnow()
    )
    
    return output
