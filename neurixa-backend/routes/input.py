from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from utils.jwt_handler import get_current_user
from schemas.neurixa_schemas import UserInput, DrugInput
from services.input_service import create_session, add_symptoms, add_drugs
import os
import shutil

router = APIRouter()

@router.post("/symptoms")
async def input_symptoms(
    data: UserInput, 
    session_id: str = None, 
    user_id: str = Depends(get_current_user)
):
    """
    Stage 1: Accept JSON list of symptom strings.
    """
    if not session_id:
        session_id = create_session()
    
    context = add_symptoms(session_id, data.symptoms)
    return {"session_id": session_id, "symptoms": context.symptoms}

@router.post("/drugs")
async def input_drugs(
    data: DrugInput, 
    session_id: str = None, 
    user_id: str = Depends(get_current_user)
):
    """
    Stage 1: Accept JSON list of drug names.
    """
    if not session_id:
        session_id = create_session()
    
    if not data.names:
        raise HTTPException(status_code=400, detail="Please provide at least 1 drug.")
        
    context = add_drugs(session_id, data.names)
    return {"session_id": session_id, "drugs": [d.name for d in context.drugs]}

@router.post("/upload")
async def input_upload(
    file: UploadFile = File(...), 
    session_id: str = None,
    user_id: str = Depends(get_current_user)
):
    """
    Stage 1: Accept multipart file (PDF, prescriptions, lab reports).
    """
    if not session_id:
        session_id = create_session()
        
    allowed_types = ["application/pdf", "image/jpeg", "image/png", "application/dicom"]
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="File type not allowed")
        
    upload_dir = f"uploads/{user_id}/{session_id}"
    os.makedirs(upload_dir, exist_ok=True)
    
    file_path = os.path.join(upload_dir, file.filename)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    return {"session_id": session_id, "file_path": file_path, "filename": file.filename}
