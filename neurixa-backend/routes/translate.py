from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from fastapi.encoders import jsonable_encoder
from pydantic import BaseModel
from motor.motor_asyncio import AsyncIOMotorDatabase
from utils.jwt_handler import get_current_user
from db.mongo import get_database
from schemas.neurixa_schemas import FinalOutput, TranslatedOutput
from services.translate_service import translate_final_output

router = APIRouter()

class TranslateRequest(BaseModel):
    session_id: str
    target_language: str

async def save_translated_output(db: AsyncIOMotorDatabase, output: dict):
    await db["translated_results"].insert_one(output)

@router.post("/", response_model=TranslatedOutput)
async def translate_report(
    request: TranslateRequest, 
    background_tasks: BackgroundTasks,
    user_id: str = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """
    Stage 12 & 13: Translation Service
    """
    result = await db["results"].find_one({"session_id": request.session_id, "user_id": user_id})
    if not result:
        raise HTTPException(status_code=404, detail="Original report not found. Generate it first.")
        
    result.pop("_id", None)
    original_output = FinalOutput(**result)
    
    translated_result = await translate_final_output(original_output, request.target_language)
    
    trans_dict = jsonable_encoder(translated_result)
    trans_dict["user_id"] = user_id
    background_tasks.add_task(save_translated_output, db, trans_dict)
    
    return translated_result
