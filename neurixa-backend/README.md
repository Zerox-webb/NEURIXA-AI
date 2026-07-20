# NEURIXA Backend API

NEURIXA is an LLM-Augmented Drug Interaction & Adverse Effects Prediction System. This backend is built with FastAPI, Ollama (Llama 3), Langchain, FAISS, and MongoDB.

## Setup

1. **Clone and Setup Virtual Environment:**
   ```bash
   python -m venv venv
   source venv/bin/activate
   pip install -r requirements.txt
   ```

2. **Environment Variables:**
   Copy `.env.example` to `.env` and adjust the variables.
   ```bash
   cp .env.example .env
   ```

3. **Install System Dependencies (For OCR/Vision):**
   Ensure `tesseract-ocr` and `libgl1` (for OpenCV) are installed on your OS.

4. **Pull Local LLM Model (Ollama):**
   You need Ollama running locally.
   ```bash
   # Make sure Ollama is installed and running
   ollama pull llama3
   ```

5. **Build FAISS Knowledge Base Index:**
   Before querying the RAG endpoints, you need to populate the index.
   ```bash
   python -m rag.indexer --source ./knowledge_base/
   ```

## Running the Application

**Development (Local):**
```bash
uvicorn main:app --reload
```

**Docker Compose:**
```bash
docker-compose up --build
```

## API Usage Examples

**1. Register a User**
```bash
curl -X POST "http://localhost:8000/auth/register" -H "Content-Type: application/json" -d '{"email": "test@example.com", "password": "password123", "full_name": "Test User"}'
```

**2. Check Drug Interactions (Stage 6)**
```bash
curl -X POST "http://localhost:8000/interaction/check" -H "Content-Type: application/json" -d '[{"name": "Aspirin"}, {"name": "Warfarin"}]'
```

**3. Predict Disease (Stage 4)**
```bash
curl -X POST "http://localhost:8000/disease/predict" -H "Content-Type: application/json" -d '["fever", "cough", "shortness of breath"]'
```
