from fastapi import APIRouter, Depends, HTTPException
from fastapi.encoders import jsonable_encoder
from pydantic import BaseModel
import os

from utils.jwt_handler import get_current_user
from services.ocr_service import process_file_ocr

router = APIRouter()

class OCRExtractRequest(BaseModel):
    file_path: str
    language: str = "en"

@router.post("/extract")
async def extract_ocr(request: OCRExtractRequest, user_id: str = Depends(get_current_user)):
    """
    Stage 2: OCR Service
    Extracts raw text, detects drugs, and parses labels from uploaded images.
    """
    if not os.path.exists(request.file_path):
        raise HTTPException(status_code=404, detail="File not found")
        
    try:
        results = process_file_ocr(request.file_path)
        
        from services.medication_llm_service import call_llm, translate_data
        prompt = f"""
        You are Dr. NEURIXA. Analyze this raw text extracted from a medical report/prescription:
        "{results['extracted_text']}"

        Provide a patient-friendly explanation.
        Explain:
        1. What this document appears to be (prescription, lab report, scan, etc.)
        2. Any medications mentioned and what they are used for
        3. Any test results or diagnoses mentioned
        4. Simple home precautions or questions to ask their doctor

        Keep it warm, caring and in simple non-technical language.
        """
        try:
            summary_txt = call_llm(prompt, request.language)
            results["summary"] = summary_txt
        except Exception as e:
            print(f"Error calling LLM for OCR: {e}")
            results["summary"] = "A medical document was processed. Please consult your physician to interpret these findings."
            if request.language != "en":
                results["summary"] = translate_data(results["summary"], request.language)
        # Save OCR run as a result session in DB
        from db.mongo import get_database
        from schemas.neurixa_schemas import FinalOutput, ScanAnalysis
        
        path_parts = request.file_path.replace("\\", "/").split("/")
        session_id = path_parts[-2] if len(path_parts) >= 2 else "ocr_session"
        
        db = get_database()
        if db is not None:
            scan_obj = ScanAnalysis(
                scan_type="Prescription / Lab Report",
                findings=results.get("detected_drugs", []) + results.get("diagnoses", []),
                confidence=0.95
            )
            final_op = FinalOutput(
                session_id=session_id,
                disease_predictions=[],
                medicine_details=[],
                drug_interactions=[],
                adverse_effects=[],
                side_effects=[],
                prevention_tips=[],
                llm_recommendations=results.get("summary", ""),
                safety_alerts=[],
                dosage_info="",
                scan_details=scan_obj
            )
            output_dict = jsonable_encoder(final_op)
            output_dict["user_id"] = user_id
            await db["results"].update_one(
                {"session_id": session_id, "user_id": user_id},
                {"$set": output_dict},
                upsert=True
            )
            
        return results
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"OCR Processing failed: {str(e)}")

