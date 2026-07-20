from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from contextlib import asynccontextmanager

from config.settings import settings
from db.mongo import connect_to_mongo, close_mongo_connection

from routes.auth import router as auth_router
from routes.input import router as input_router
from routes.ocr import router as ocr_router
from routes.vision import router as vision_router
from routes.drugs import router as drugs_router
from routes.disease import router as disease_router
from routes.interaction import router as interaction_router
from routes.llm import router as llm_router
from routes.safety import router as safety_router
from routes.translate import router as translate_router
from routes.output import router as output_router
from routes.agent import router as agent_router

limiter = Limiter(key_func=get_remote_address)


@asynccontextmanager
async def lifespan(app: FastAPI):
    await connect_to_mongo()
    yield
    await close_mongo_connection()

app = FastAPI(title="NEURIXA", version="1.0.0", lifespan=lifespan)
import traceback
from fastapi.responses import JSONResponse

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    tb = traceback.format_exc()
    print("EXCEPTION:", tb)
    return JSONResponse(status_code=500, content={"detail": str(exc), "traceback": tb})

@app.middleware("http")
async def add_disclaimer_middleware(request: Request, call_next):
    if request.method == "OPTIONS":
        return await call_next(request)
    response = await call_next(request)
    response.headers["X-AI-Disclaimer"] = "AI-generated. Not medical advice."
    return response

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000", "http://localhost:5173"],
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.include_router(auth_router,        prefix="/auth",        tags=["Authentication"])
app.include_router(input_router,       prefix="/input",       tags=["Input"])
app.include_router(ocr_router,         prefix="/ocr",         tags=["OCR"])
app.include_router(vision_router,      prefix="/vision",      tags=["Vision"])
app.include_router(drugs_router,       prefix="/drugs",       tags=["Drugs"])
app.include_router(disease_router,     prefix="/disease",     tags=["Disease"])
app.include_router(interaction_router, prefix="/interaction",  tags=["Interaction"])
app.include_router(llm_router,         prefix="/llm",         tags=["LLM"])
app.include_router(safety_router,      prefix="/safety",      tags=["Safety"])
app.include_router(translate_router,   prefix="/translate",   tags=["Translate"])
app.include_router(output_router,      prefix="/output",      tags=["Output"])
app.include_router(agent_router,       prefix="/agent",       tags=["Medical Agent"])

@app.get("/health")

async def health_check():
    return {"status": "ok", "db": "connected"}