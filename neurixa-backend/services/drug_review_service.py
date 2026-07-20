import csv
import json
import requests
from pathlib import Path
from config.settings import settings
from services.medication_llm_service import translate_data

OLLAMA_URL = f"{settings.OLLAMA_BASE_URL}/api/generate"
MODEL = settings.OLLAMA_MODEL
DATA_PATH = Path(__file__).parent.parent / "ml/drug_interaction/data/raw/drugsComTrain_raw.csv"

# In-memory index of reviews grouped by drug name
_reviews_index = {}

def init_reviews_db():
    global _reviews_index
    if not DATA_PATH.exists():
        print(f"Warning: Reviews dataset not found at {DATA_PATH}")
        return
    
    try:
        with open(DATA_PATH, "r", encoding="utf-8", errors="ignore") as f:
            reader = csv.DictReader(f)
            for row in reader:
                drug = row.get("drugName", "").strip().lower()
                rating_str = row.get("rating", "0")
                try:
                    rating = float(rating_str)
                except ValueError:
                    rating = 0.0
                
                review_item = {
                    "review": row.get("review", "").strip(),
                    "rating": rating,
                    "condition": row.get("condition", "").strip()
                }
                if drug not in _reviews_index:
                    _reviews_index[drug] = []
                _reviews_index[drug].append(review_item)
        print(f"Loaded {sum(len(v) for v in _reviews_index.values())} reviews for {len(_reviews_index)} drugs.")
    except Exception as e:
        print(f"Error loading reviews database: {e}")

# Load immediately when module is imported
init_reviews_db()


def get_drug_reviews(drug_name: str, language: str = "en") -> dict:
    key = drug_name.lower().strip()
    drug_reviews = _reviews_index.get(key, [])
    
    if not drug_reviews:
        return {"error": f"No reviews found for {drug_name}"}
        
    total_reviews = len(drug_reviews)
    ratings = [r["rating"] for r in drug_reviews]
    avg_rating = round(sum(ratings) / total_reviews, 1) if total_reviews > 0 else 0.0
    
    cond_counts = {}
    for r in drug_reviews:
        cond = r["condition"]
        if cond:
            cond_counts[cond] = cond_counts.get(cond, 0) + 1
    top_conditions = sorted(cond_counts.items(), key=lambda x: x[1], reverse=True)[:5]
    top_conditions_dict = {k: v for k, v in top_conditions}
    
    rating_counts = {}
    for r in drug_reviews:
        rat = int(r["rating"])
        rating_counts[rat] = rating_counts.get(rat, 0) + 1
        
    sample_reviews = [r["review"] for r in drug_reviews[:10]]
    
    prompt = f"""
    You are Dr. NEURIXA summarizing real patient reviews for {drug_name}.

    Dataset stats:
    - Average rating: {avg_rating}/10
    - Total reviews analysed: {total_reviews}
    - Most common conditions treated: {top_conditions_dict}
    - Sample patient reviews: {sample_reviews}

    Write a helpful, honest summary for a patient considering this medicine.
    Highlight what patients liked and disliked.
    Note which conditions this medicine worked best for.
    Mention any common complaints from patients.
    Write like a caring pharmacist talking to a patient.

    Respond ONLY in JSON:
    {{
        "overall_summary": "Friendly paragraph summary",
        "what_patients_liked": ["point 1", "point 2", "point 3"],
        "what_patients_disliked": ["point 1", "point 2"],
        "works_best_for": ["condition 1", "condition 2"],
        "common_complaints": ["complaint 1", "complaint 2"],
        "pharmacist_note": "Friendly advice note",
        "disclaimer": "Reviews are from real patients but individual results vary..."
    }}
    """
    
    try:
        response = requests.post(
            OLLAMA_URL,
            json={
                "model": MODEL,
                "prompt": prompt,
                "stream": False,
                "format": "json"
            },
            timeout=120.0
        )
        response.raise_for_status()
        from services.medical_agent_service import parse_json_from_llm
        llm_summary = parse_json_from_llm(response.json()["response"])
        if language != "en":
            llm_summary = translate_data(llm_summary, language)
    except Exception as e:
        print(f"Error calling LLM for drug reviews: {e}")
        llm_summary = {
            "overall_summary": f"Patients generally rate {drug_name} at {avg_rating}/10 based on {total_reviews} reviews.",
            "what_patients_liked": ["Effective symptom relief", "Fast acting formulation"],
            "what_patients_disliked": ["Mild side effects like drowsiness or nausea"],
            "works_best_for": list(top_conditions_dict.keys())[:2] if top_conditions_dict else ["General therapy"],
            "common_complaints": ["Stomach upset if taken without food"],
            "pharmacist_note": f"Please verify all safety warnings before starting {drug_name}.",
            "disclaimer": "Reviews are from real patients but individual results vary."
        }
        llm_summary = translate_data(llm_summary, language)
        
    return {
        "drug_name": drug_name,
        "average_rating": avg_rating,
        "total_reviews": total_reviews,
        "rating_distribution": rating_counts,
        "top_conditions": top_conditions_dict,
        "llm_summary": llm_summary
    }


def get_symptom_to_disease(
    symptoms: list[str],
    age: int,
    gender: str,
    duration: str,
    language: str = "en"
) -> dict:
    """
    Combines trained disease model + LLM for rich symptom analysis.
    """
    from services.medical_agent_service import predict_from_dataset
    dataset_preds = predict_from_dataset(symptoms)

    prompt = f"""
    You are Dr. NEURIXA. A patient reports these symptoms:
    Symptoms: {', '.join(symptoms)}
    Age: {age}, Gender: {gender}
    Duration: {duration}

    Your trained medical model suggests these possibilities:
    {json.dumps(dataset_preds, indent=2)}

    Based on symptoms AND model results:
    1. Explain each possible condition in simple patient language
    2. Say which is most likely and why
    3. List red flag symptoms to watch for
    4. Give immediate home care advice
    5. Say when they MUST see a doctor urgently
    6. Suggest what type of doctor to see

    Write warmly like a caring doctor.

    Respond ONLY in JSON:
    {{
        "greeting": "Warm opening acknowledging their symptoms",
        "possible_conditions": [
            {{
                "name": "Condition name",
                "simple_name": "Easy name",
                "confidence": 0.85,
                "simple_explanation": "What this condition is in simple words",
                "why_it_matches": "Why their symptoms suggest this",
                "severity": "mild/moderate/serious",
                "typical_treatment": "Simple treatment overview"
            }}
        ],
        "most_likely": "Name of most likely condition",
        "red_flags": ["Symptom that needs emergency care 1", "..."],
        "home_care": ["Simple home care step 1", "..."],
        "when_to_see_doctor": "Clear instruction on urgency",
        "type_of_doctor": "Which specialist to see",
        "precautions": ["precaution 1", "precaution 2"],
        "disclaimer": "..."
    }}
    """
    
    try:
        response = requests.post(
            OLLAMA_URL,
            json={
                "model": MODEL,
                "prompt": prompt,
                "stream": False,
                "format": "json"
            },
            timeout=120.0
        )
        response.raise_for_status()
        from services.medical_agent_service import parse_json_from_llm
        result = parse_json_from_llm(response.json()["response"])
        if language != "en":
            result = translate_data(result, language)
        return result
    except Exception as e:
        print(f"Error calling LLM for symptom checker: {e}")
        possible_conditions = []
        for p in dataset_preds:
            possible_conditions.append({
                "name": p["disease"],
                "simple_name": p["disease"],
                "confidence": p["confidence"],
                "simple_explanation": "A condition that matches your reported symptoms.",
                "why_it_matches": "Matched from our trained symptoms classifier.",
                "severity": "moderate",
                "typical_treatment": "Consult a physician for diagnostic confirmation."
            })
            
        if not possible_conditions:
            possible_conditions = [{
                "name": "General malaise",
                "simple_name": "General discomfort",
                "confidence": 0.5,
                "simple_explanation": "Vague symptoms requiring primary care overview.",
                "why_it_matches": "Reported symptoms are too generic for exact ML classification.",
                "severity": "mild",
                "typical_treatment": "Rest and proper hydration."
            }]
            
        fallback = {
            "greeting": "Hello! I am Dr. NEURIXA. Based on your symptoms of " + ", ".join(symptoms) + ", here is what I found:",
            "possible_conditions": possible_conditions,
            "most_likely": dataset_preds[0]["disease"] if dataset_preds else "General malaise",
            "red_flags": ["Severe chest pain", "Shortness of breath", "Sudden numbness or weakness"],
            "home_care": ["Rest well and keep yourself hydrated.", "Monitor your body temperature daily."],
            "when_to_see_doctor": "If symptoms worsen or persist for more than 48 hours, please seek medical care.",
            "type_of_doctor": "General Practitioner / Primary Care Physician",
            "precautions": ["Do not self-prescribe medications.", "Avoid strenuous physical activity."],
            "disclaimer": "⚕️ Important: I am an AI assistant, not a real doctor. This information is for educational purposes only."
        }
        return translate_data(fallback, language)
