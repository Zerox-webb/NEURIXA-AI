from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from fastapi.encoders import jsonable_encoder
from motor.motor_asyncio import AsyncIOMotorDatabase
from utils.jwt_handler import get_current_user
from db.mongo import get_database
from schemas.neurixa_schemas import FinalOutput
from services.input_service import get_session
from services.output_service import assemble_final_output

router = APIRouter()

async def save_output_to_db(db: AsyncIOMotorDatabase, output: dict):
    await db["results"].update_one(
        {"session_id": output["session_id"], "user_id": output["user_id"]},
        {"$set": output},
        upsert=True
    )

@router.post("/generate", response_model=FinalOutput)
async def generate_output(
    session_id: str, 
    background_tasks: BackgroundTasks,
    user_id: str = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """
    Stage 11: Generate final report and persist.
    """
    try:
        context = get_session(session_id)
    except ValueError:
        raise HTTPException(status_code=404, detail="Session not found")
        
    output = await assemble_final_output(session_id, context)
    
    # Save to MongoDB synchronously
    output_dict = jsonable_encoder(output)
    output_dict["user_id"] = user_id
    await save_output_to_db(db, output_dict)
    
    return output

@router.get("/history", response_model=list[FinalOutput])
async def get_history(user_id: str = Depends(get_current_user), db: AsyncIOMotorDatabase = Depends(get_database)):
    """
    Retrieve all past reports for the user.
    """
    cursor = db["results"].find({"user_id": user_id}).sort("timestamp", -1)
    results = await cursor.to_list(length=100)
    for res in results:
        res.pop("_id", None)
    return results

@router.get("/{session_id}", response_model=FinalOutput)
async def get_output(session_id: str, user_id: str = Depends(get_current_user), db: AsyncIOMotorDatabase = Depends(get_database)):
    """
    Retrieve previous report.
    """
    result = await db["results"].find_one({"session_id": session_id, "user_id": user_id})
    if not result:
        raise HTTPException(status_code=404, detail="Result not found")
        
    # Remove MongoDB _id
    result.pop("_id", None)
    return FinalOutput(**result)
