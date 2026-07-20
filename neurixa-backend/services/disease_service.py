import pickle
import os
from pathlib import Path
from typing import List
from schemas.neurixa_schemas import DiseasePrediction, UrgencyLevel

MODEL_DIR = Path(__file__).parent.parent / "ml/disease"

# Load once at startup
with open(MODEL_DIR / "models/disease_model.pkl", "rb") as f:
    disease_model = pickle.load(f)
with open(MODEL_DIR / "data/processed/vectorizer.pkl", "rb") as f:
    vectorizer = pickle.load(f)
with open(MODEL_DIR / "data/processed/label_encoder.pkl", "rb") as f:
    label_encoder = pickle.load(f)

def get_urgency_level(disease_name: str, confidence: float) -> UrgencyLevel:
    name_lower = disease_name.lower()
    urgent = [
        "pneumonia", "hypertension", "malaria", "typhoid", "dengue", 
        "heart", "cardiac", "stroke", "sepsis", "urinary tract infection"
    ]
    if any(u in name_lower for u in urgent) or confidence > 0.8:
        return UrgencyLevel.HIGH
    return UrgencyLevel.MEDIUM

def get_disease_predictions(symptoms: List[str]) -> List[DiseasePrediction]:
    """
    Uses the trained Random Forest classifier to compute top probability-based diagnoses.
    """
    if not symptoms:
        return []
        
    symptom_text = " ".join(symptoms)
    X = vectorizer.transform([symptom_text])
    
    probs = disease_model.predict_proba(X)[0]
    classes = label_encoder.classes_
    
    matches = []
    for idx, prob in enumerate(probs):
        cls_name = label_encoder.inverse_transform([idx])[0]
        matches.append((cls_name, prob))
        
    matches.sort(key=lambda x: x[1], reverse=True)
    
    predictions = []
    for cls, prob in matches[:3]:
        predictions.append(
            DiseasePrediction(
                disease_name=cls,
                confidence=round(float(prob), 4),
                severity=get_urgency_level(cls, prob)
            )
        )
    return predictions
