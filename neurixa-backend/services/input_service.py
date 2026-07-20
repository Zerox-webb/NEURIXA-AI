import uuid
from typing import List, Dict, Any
from schemas.neurixa_schemas import PatientContext

# In-memory store for session contexts (in a real app, use Redis or MongoDB)
session_store: Dict[str, PatientContext] = {}

def create_session() -> str:
    """
    Create a new session ID and initialize PatientContext.
    """
    session_id = str(uuid.uuid4())
    session_store[session_id] = PatientContext(session_id=session_id)
    return session_id

def get_session(session_id: str) -> PatientContext:
    """
    Retrieve session context.
    """
    if session_id not in session_store:
        raise ValueError("Invalid session ID")
    return session_store[session_id]

def add_symptoms(session_id: str, symptoms: List[str]) -> PatientContext:
    """
    Stage 3 (Partial): Data Processing Service
    Clean and append symptom strings to current session context.
    """
    context = get_session(session_id)
    cleaned_symptoms = [sym.strip().lower() for sym in symptoms]
    context.symptoms.extend(cleaned_symptoms)
    context.symptoms = list(set(context.symptoms))
    return context

def add_drugs(session_id: str, drug_names: List[str]) -> PatientContext:
    """
    Add raw drug names to the session.
    """
    context = get_session(session_id)
    from schemas.neurixa_schemas import DrugProfile
    for name in drug_names:
        context.drugs.append(DrugProfile(name=name.strip()))
    return context
