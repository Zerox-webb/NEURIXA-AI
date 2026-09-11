from fastapi import APIRouter, Depends, HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
import httpx
from pydantic import BaseModel

from db.mongo import get_database
from models.auth_models import UserCreate, UserLogin, Token
from utils.jwt_handler import get_password_hash, verify_password, create_access_token, get_current_user
from config.settings import settings

class GoogleLoginRequest(BaseModel):
    credential: str

router = APIRouter()

@router.post("/register", response_model=Token)
async def register(user: UserCreate, db: AsyncIOMotorDatabase = Depends(get_database)):
    existing_user = await db["users"].find_one({"email": user.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    hashed_password = get_password_hash(user.password)
    new_user = {
        "email": user.email,
        "full_name": user.full_name,
        "hashed_password": hashed_password,
        "language_preference": "en"
    }
    result = await db["users"].insert_one(new_user)
    access_token = create_access_token(subject=str(result.inserted_id))
    return {"access_token": access_token, "token_type": "bearer"}

@router.post("/login", response_model=Token)
async def login(user: UserLogin, db: AsyncIOMotorDatabase = Depends(get_database)):
    user_doc = await db["users"].find_one({"email": user.email})
    if not user_doc or not verify_password(user.password, user_doc["hashed_password"]):
        raise HTTPException(status_code=400, detail="Incorrect email or password")
    access_token = create_access_token(subject=str(user_doc["_id"]))
    return {"access_token": access_token, "token_type": "bearer"}

@router.get("/me")
async def get_me(user_id: str = Depends(get_current_user), db: AsyncIOMotorDatabase = Depends(get_database)):
    user_doc = await db["users"].find_one({"_id": ObjectId(user_id)})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")
    return {
        "email": user_doc["email"],
        "full_name": user_doc["full_name"],
        "language_preference": user_doc.get("language_preference", "en")
    }

@router.post("/google", response_model=Token)
async def google_login(payload: GoogleLoginRequest, db: AsyncIOMotorDatabase = Depends(get_database)):
    # 1. Handle mock/development Google credential
    if payload.credential.startswith("mock-") or payload.credential == "mock-google-credential":
        id_info = {
            "sub": "mock_google_user_001",
            "email": "demo.doctor@neurixa.ai",
            "name": "Dr. Alex Taylor",
            "aud": settings.GOOGLE_CLIENT_ID or "mock-google-client-id"
        }
    else:
        # Call Google tokeninfo endpoint to validate the credential
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"https://oauth2.googleapis.com/tokeninfo?id_token={payload.credential}",
                timeout=10.0
            )
            if response.status_code != 200:
                raise HTTPException(status_code=400, detail="Invalid Google credential token")
            
            id_info = response.json()
        
    # 2. Verify audience if configured
    if settings.GOOGLE_CLIENT_ID and id_info.get("aud") != settings.GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=400, detail="Google credential audience mismatch")
        
    email = id_info.get("email")
    full_name = id_info.get("name", "Google User")
    
    if not email:
        raise HTTPException(status_code=400, detail="Email not provided by Google")
        
    # 3. Find or create user
    user_doc = await db["users"].find_one({"email": email})
    if not user_doc:
        # Register new Google user
        new_user = {
            "email": email,
            "full_name": full_name,
            "google_id": id_info.get("sub"),
            "language_preference": "en"
        }
        result = await db["users"].insert_one(new_user)
        user_id = str(result.inserted_id)
    else:
        # Update google_id if not present
        if "google_id" not in user_doc:
            await db["users"].update_one(
                {"_id": user_doc["_id"]},
                {"$set": {"google_id": id_info.get("sub")}}
            )
        user_id = str(user_doc["_id"])
        
    # 4. Create access token
    access_token = create_access_token(subject=user_id)
    return {"access_token": access_token, "token_type": "bearer"}

