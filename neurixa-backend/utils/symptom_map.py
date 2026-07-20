from typing import Dict

# Mock symptom normalisation dictionary (Free-text -> ICD-10 Concept / Standardized Name)
SYMPTOM_MAP: Dict[str, str] = {
    "fever": "R50.9",
    "high temp": "R50.9",
    "cough": "R05",
    "dry cough": "R05",
    "headache": "R51",
    "pain in head": "R51",
    "shortness of breath": "R06.02",
    "difficulty breathing": "R06.02",
    "nausea": "R11.0",
    "vomiting": "R11.10",
    "fatigue": "R53.83",
    "tiredness": "R53.83"
}

def normalize_symptom(symptom: str) -> str:
    """
    Map a free-text symptom to standard ICD-10 concept ID if available.
    """
    clean_symp = symptom.lower().strip()
    return SYMPTOM_MAP.get(clean_symp, clean_symp)
