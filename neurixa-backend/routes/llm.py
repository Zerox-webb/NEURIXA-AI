from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import List, Dict, Optional
from utils.jwt_handler import get_current_user
from services.llm_service import answer_medical_question

router = APIRouter()

class LLMQueryRequest(BaseModel):
    query: str
    chat_history: Optional[List[Dict[str, str]]] = None

@router.post("/explain")
async def explain_medical_query(request: LLMQueryRequest, user_id: str = Depends(get_current_user)):
    """
    Stage 8: Stream LLM explanation based on RAG context and conversational chat history.
    """
    return StreamingResponse(
        answer_medical_question(request.query, request.chat_history), 
        media_type="text/plain"
    )
