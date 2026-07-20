from fastapi import APIRouter, Depends, HTTPException
from fastapi.encoders import jsonable_encoder
from pydantic import BaseModel
import os

from utils.jwt_handler import get_current_user
from schemas.neurixa_schemas import ScanAnalysis
from services.vision_service import analyze_medical_image

router = APIRouter()

class VisionRequest(BaseModel):
    file_path: str

@router.post("/analyze", response_model=ScanAnalysis)
async def analyze_vision(request: VisionRequest, user_id: str = Depends(get_current_user)):
    """
    Stage 4: Scan Analysis Service
    """
    if not os.path.exists(request.file_path):
        raise HTTPException(status_code=404, detail="File not found")
        
    try:
        result = analyze_medical_image(request.file_path)
        
        # Save Vision Scan run as a result session in DB
        from db.mongo import get_database
        from schemas.neurixa_schemas import FinalOutput
        
        path_parts = request.file_path.replace("\\", "/").split("/")
        session_id = path_parts[-2] if len(path_parts) >= 2 else "vision_session"
        
        db = get_database()
        if db is not None:
            final_op = FinalOutput(
                session_id=session_id,
                disease_predictions=[],
                medicine_details=[],
                drug_interactions=[],
                adverse_effects=[],
                side_effects=[],
                prevention_tips=[],
                llm_recommendations=f"Vision Scan Findings: {', '.join(result.findings)}",
                safety_alerts=[],
                dosage_info="",
                scan_details=result
            )
            output_dict = jsonable_encoder(final_op)
            output_dict["user_id"] = user_id
            await db["results"].update_one(
                {"session_id": session_id, "user_id": user_id},
                {"$set": output_dict},
                upsert=True
            )
            
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Vision analysis failed: {str(e)}")
