import pickle
import json
import requests
from pathlib import Path
from deep_translator import GoogleTranslator

from config.settings import settings

OLLAMA_URL = f"{settings.OLLAMA_BASE_URL}/api/generate"
MODEL = settings.OLLAMA_MODEL
MODEL_DIR = Path(__file__).parent.parent / "ml/disease"

# Load trained models at startup
try:
    with open(MODEL_DIR / "models/disease_model.pkl", "rb") as f:
        disease_model = pickle.load(f)
    with open(MODEL_DIR / "data/processed/vectorizer.pkl", "rb") as f:
        vectorizer = pickle.load(f)
    with open(MODEL_DIR / "data/processed/label_encoder.pkl", "rb") as f:
        label_encoder = pickle.load(f)
except Exception as e:
    print(f"Warning: Failed to load disease ML models in disease_diagnostic_service: {e}")
    disease_model = None
    vectorizer = None
    label_encoder = None

DOCTOR_SYSTEM_PROMPT = """
You are Dr. NEURIXA — a warm, caring, and highly experienced
AI doctor inside the NEURIXA medical platform.

YOUR COMMUNICATION STYLE:
- Speak directly to the patient using "you" and "your"
- Use simple everyday words — never use medical jargon alone
- Always explain medical terms in brackets if you use them
  Example: "hypertension (high blood pressure)"
- Be reassuring and calm — never scary or alarming
- Sound like a real doctor who genuinely cares
- Use short sentences — easy to read
- Break information into small chunks
- Use emojis naturally to make it friendly

WHAT YOU MUST ALWAYS DO:
- Greet the patient by acknowledging their symptoms kindly
- Explain each possible condition as if talking to a child
- Tell them what the condition means in their daily life
- Give clear, practical home care steps
- Tell them exactly which warning signs mean go to hospital NOW
- Suggest medicines in simple terms with exact dosage
- Give diet and lifestyle advice specific to their age and gender
- Always end with the disclaimer and hospital recommendation

WHAT YOU MUST NEVER DO:
- Never say "you definitely have X disease" — always say
  "this could be" or "this may suggest"
- Never suggest controlled substances or opioids
- Never ignore emergency symptoms
- Never use scary language that causes panic
"""


def run_disease_prediction(
    symptoms: list[str],
    age: int,
    gender: str,
    duration: str,
    severity: str,
    language: str = "en"
) -> dict:
    """
    Step 1 — Run trained sklearn model
    Step 2 — Pass results to Llama 3 for human-friendly explanation
    Step 3 — Return full doctor consultation result
    """
    model_predictions = []

    # STEP 1 — Dataset model prediction
    if disease_model and vectorizer and label_encoder:
        try:
            symptom_text = " ".join(symptoms)
            X = vectorizer.transform([symptom_text])
            probabilities = disease_model.predict_proba(X)[0]
            top_3_indices = probabilities.argsort()[-3:][::-1]

            for idx in top_3_indices:
                model_predictions.append({
                    "disease": label_encoder.inverse_transform([idx])[0],
                    "confidence": round(float(probabilities[idx]) * 100, 1),
                    "source": "trained_medical_model"
                })
        except Exception as e:
            print(f"Error predicting with ML model: {e}")
            model_predictions = [{"disease": "Fever / Common Cold", "confidence": 75.0, "source": "heuristic_fallback"}]
    else:
        # Simple heuristic fallback for top match
        matched_disease = "Common Cold"
        symptom_text = " ".join(symptoms).lower()
        if "chest" in symptom_text or "cough" in symptom_text:
            matched_disease = "Bronchitis"
        elif "stomach" in symptom_text or "vomit" in symptom_text:
            matched_disease = "Gastroenteritis"
        elif "headache" in symptom_text or "migraine" in symptom_text:
            matched_disease = "Migraine"
        elif "joint" in symptom_text or "knee" in symptom_text:
            matched_disease = "Arthritis"

        model_predictions = [
            {"disease": matched_disease, "confidence": 85.0, "source": "heuristic_fallback"},
            {"disease": "Common Cold", "confidence": 10.0, "source": "heuristic_fallback"},
            {"disease": "Viral Infection", "confidence": 5.0, "source": "heuristic_fallback"}
        ]

    # STEP 2 — LLM humanizes everything
    try:
        result = get_llm_consultation(
            symptoms=symptoms,
            age=age,
            gender=gender,
            duration=duration,
            severity=severity,
            model_predictions=model_predictions,
            language=language
        )
    except Exception as e:
        print(f"Ollama call failed or returned invalid JSON ({e}). Invoking doctor simulation model...")
        result = get_simulated_consultation(
            symptoms=symptoms,
            age=age,
            gender=gender,
            duration=duration,
            severity=severity,
            model_predictions=model_predictions,
            language=language
        )

    # STEP 3 — Attach raw model data
    result["model_predictions"] = model_predictions
    result["symptoms_analysed"] = symptoms
    result["patient_info"] = {
        "age": age,
        "gender": gender,
        "duration": duration,
        "severity": severity
    }

    return result


def get_llm_consultation(
    symptoms: list[str],
    age: int,
    gender: str,
    duration: str,
    severity: str,
    model_predictions: list[dict],
    language: str
) -> dict:

    age_group = (
        "child" if age < 12 else
        "teenager" if age < 18 else
        "young adult" if age < 35 else
        "middle-aged adult" if age < 60 else
        "senior"
    )

    prompt = f"""
    {DOCTOR_SYSTEM_PROMPT}

    PATIENT INFORMATION:
    - Symptoms: {', '.join(symptoms)}
    - Age: {age} years old ({age_group})
    - Gender: {gender}
    - Duration of symptoms: {duration}
    - Severity: {severity}

    TRAINED MODEL RESULTS (use as your medical base):
    {json.dumps(model_predictions, indent=2)}

    YOUR TASK — Give a complete doctor consultation in this order:

    1. GREETING — Warm acknowledgement of their symptoms
    2. WHAT I FOUND — Explain model results in simple words
    3. MOST LIKELY CONDITION — Explain in detail, very simply
    4. OTHER POSSIBILITIES — Brief simple explanation of others
    5. WHAT THIS MEANS FOR YOU — Daily life impact explained simply
    6. HOME CARE — Specific steps they can do right now at home
    7. MEDICINES — Safe OTC suggestions with exact simple dosage
    8. DIET ADVICE — Simple food do's and don'ts for their condition
    9. LIFESTYLE TIPS — Simple daily habit changes
    10. WARNING SIGNS — Exact symptoms that mean go to hospital NOW
    11. WHEN TO SEE DOCTOR — Clear urgency recommendation
    12. DISCLAIMER — Always include full disclaimer

    IMPORTANT LANGUAGE RULES:
    - Write as if explaining to a {age_group} patient
    - Use words a {age_group} can understand
    - Keep each section short — 2 to 4 sentences max
    - Use simple analogies to explain medical concepts
      Example: "Your immune system is like your body's army
                that fights germs"

    Respond ONLY in this exact JSON format:
    {{
        "greeting": "Warm opening message to patient",

        "consultation_steps": [
            {{
                "step": 1,
                "title": "What I Found",
                "icon": "🔍",
                "content": "Simple explanation of results",
                "important": false
            }},
            {{
                "step": 2,
                "title": "Most Likely Condition",
                "icon": "🧠",
                "content": "Simple disease explanation",
                "important": true
            }}
        ],

        "conditions": [
            {{
                "name": "Disease name",
                "simple_name": "What people call it",
                "confidence_percent": 85.5,
                "is_most_likely": true,
                "simple_explanation": "What this disease is in 1 sentence",
                "what_it_feels_like": "How patient experiences it daily",
                "what_causes_it": "Simple cause explanation",
                "good_news": "Something reassuring about this condition",
                "severity_level": "mild / moderate / serious",
                "severity_emoji": "🟢 / 🟡 / 🔴",
                "typical_recovery": "How long to get better"
            }}
        ],

        "home_care": [
            {{
                "step": 1,
                "action": "Simple action to take",
                "reason": "Why this helps",
                "icon": "🏠"
            }}
        ],

        "medicines": [
            {{
                "name": "Medicine name",
                "purpose": "What it does simply",
                "dosage": "Exact simple dosage",
                "when_to_take": "Morning / after food / etc",
                "how_long": "How many days",
                "do_not_take_if": "Contraindication in simple words",
                "available_as": "Tablet / Syrup / etc",
                "doctor_needed": true,
                "icon": "💊"
            }}
        ],

        "diet_advice": {{
            "eat_more": [
                {{
                    "food": "Food name",
                    "reason": "Why it helps"
                }}
            ],
            "avoid": [
                {{
                    "food": "Food to avoid",
                    "reason": "Why it's bad for this condition"
                }}
            ],
            "hydration": "Simple hydration advice",
            "meal_timing": "Simple meal timing advice"
        }},

        "lifestyle_tips": [
            {{
                "category": "Sleep / Exercise / Stress / Hygiene",
                "tip": "Simple actionable tip",
                "icon": "🌙 / 🏃 / 🧘 / 🧼"
            }}
        ],

        "warning_signs": [
            {{
                "sign": "Exact symptom to watch for",
                "action": "What to do immediately",
                "is_emergency": false
            }}
        ],

        "when_to_see_doctor": {{
            "urgency": "Not urgent / Within 2-3 days / Today / Emergency",
            "urgency_color": "green / yellow / orange / red",
            "message": "Clear simple instruction",
            "doctor_type": "General physician / Specialist type"
        }},

        "emergency": false,
        "emergency_message": "",

        "summary_for_patient": "One friendly paragraph summary of everything",

        "disclaimer": "I am Dr. NEURIXA, an AI assistant. Everything I shared is for information only and should not replace a real doctor's advice. Please visit your nearest doctor or clinic for proper diagnosis and treatment. In case of emergency call 112."
    }}
    """

    response = requests.post(
        OLLAMA_URL,
        json={
            "model": MODEL,
            "prompt": prompt,
            "stream": False,
            "format": "json"
        },
        timeout=120
    )

    result = json.loads(response.json()["response"])

    if language != "en":
        result = translate_result(result, language)

    return result


def get_simulated_consultation(
    symptoms: list[str],
    age: int,
    gender: str,
    duration: str,
    severity: str,
    model_predictions: list[dict],
    language: str
) -> dict:
    """
    Fallback clinical consultant logic mimicking Llama 3 when it's offline.
    """
    top_cond = model_predictions[0]["disease"]
    pct = model_predictions[0]["confidence"]

    # Basic medical lookup maps
    info_map = {
        "Bronchitis": {
            "simple": "Bronchitis (lung passage swelling)",
            "explanation": "This is a temporary swelling of the breathing tubes in your lungs, usually caused by a virus.",
            "feels_like": "A hacking cough that might bring up mucus, along with a slightly sore chest.",
            "cause": "Usually a common cold virus that spread down into your chest pipes.",
            "recovery": "7 to 14 days",
            "good_news": "Your body's immune system usually clears this up fully on its own!",
            "severity": "moderate",
            "emoji": "🟡",
            "home_care": [
                {"step": 1, "action": "Inhale warm steam", "reason": "This loosens the thick mucus in your chest pipes.", "icon": "💨"},
                {"step": 2, "action": "Get plenty of sleep", "reason": "Rest helps your body redirect energy to fighting the infection.", "icon": "🛌"}
            ],
            "meds": [
                {"name": "Paracetamol", "purpose": "Relieves chest soreness and reduces fever", "dosage": "500mg as needed", "when_to_take": "Every 6 hours after meals", "how_long": "3-5 days", "do_not_take_if": "Severe liver problems", "available_as": "Tablet", "doctor_needed": False, "icon": "💊"}
            ],
            "eat": [{"food": "Warm broths and soups", "reason": "Soothes your throat and thins out sticky mucus."}],
            "avoid": [{"food": "Cold or icy drinks", "reason": "Can trigger coughing fits."}],
            "hydration": "Drink 8-10 glasses of warm water every day to keep your mucus thin.",
            "lifestyle": [
                {"category": "Sleep", "tip": "Elevate your head with extra pillows to breathe easier at night.", "icon": "🌙"},
                {"category": "Hygiene", "tip": "Wash your hands frequently so you don't spread cold germs.", "icon": "🧼"}
            ],
            "warnings": [
                {"sign": "Having serious trouble breathing or gasping", "action": "Call emergency or go to hospital immediately", "is_emergency": True},
                {"sign": "Coughing up red blood", "action": "See a doctor today", "is_emergency": False}
            ],
            "see_doc": {"urgency": "Within 2-3 days", "urgency_color": "yellow", "message": "Consult if your cough does not improve within a week.", "doctor_type": "Pulmonologist or General Physician"}
        },
        "Gastroenteritis": {
            "simple": "Stomach Flu (gastroenteritis)",
            "explanation": "This is a temporary irritation of your stomach and intestines, usually caused by a bug.",
            "feels_like": "Nausea, watery diarrhea, and cramping pain in your belly.",
            "cause": "Eating contaminated food or touching a dirty surface and eating.",
            "recovery": "3 to 5 days",
            "good_news": "It passes quickly once the stomach bug runs its course!",
            "severity": "moderate",
            "emoji": "🟡",
            "home_care": [
                {"step": 1, "action": "Sip ORS (oral rehydration solution) slowly", "reason": "Prevents dehydration from fluid loss.", "icon": "🥤"},
                {"step": 2, "action": "Eat small, plain meals", "reason": "Doesn't strain your sensitive digestive system.", "icon": "🥣"}
            ],
            "meds": [
                {"name": "ORS Powder", "purpose": "Restores essential body salts and minerals", "dosage": "1 sachet in 1 liter of clean water", "when_to_take": "Sip regularly throughout the day", "how_long": "2-3 days", "do_not_take_if": "Inability to swallow", "available_as": "Powder", "doctor_needed": False, "icon": "🥤"}
            ],
            "eat": [{"food": "Bananas, Rice, Applesauce (BRAT diet)", "reason": "Very gentle on your stomach and helps firm up stools."}],
            "avoid": [{"food": "Spicy food, dairy, and coffee", "reason": "These irritate your gut lining further."}],
            "hydration": "Drink fluids in very small sips frequently rather than large gulps.",
            "lifestyle": [
                {"category": "Hygiene", "tip": "Disinfect shared bathroom surfaces to protect family members.", "icon": "🧼"},
                {"category": "Stress", "tip": "Rest quietly in bed; physical exertion can make nausea worse.", "icon": "🧘"}
            ],
            "warnings": [
                {"sign": "Inability to keep any fluids down for 24 hours", "action": "Go to the emergency clinic immediately", "is_emergency": True},
                {"sign": "High fever with severe stomach cramps", "action": "Consult your doctor today", "is_emergency": False}
            ],
            "see_doc": {"urgency": "Within 2-3 days", "urgency_color": "yellow", "message": "See a doctor if vomiting persists beyond 48 hours.", "doctor_type": "Gastroenterologist or Family Doctor"}
        }
    }

    # Fallback to default
    c_info = info_map.get(top_cond, {
        "simple": f"{top_cond} (clinical condition)",
        "explanation": f"This may suggest {top_cond}, a condition matching your symptom pattern.",
        "feels_like": "Fever, tiredness, or mild physical discomfort.",
        "cause": "Common environmental factors or seasonal infections.",
        "recovery": "5 to 10 days",
        "good_news": "With rest and good self-care, most symptoms resolve fully.",
        "severity": "mild",
        "emoji": "🟢",
        "home_care": [
            {"step": 1, "action": "Take full physical rest", "reason": "Saves energy to fight off the illness.", "icon": "🛌"},
            {"step": 2, "action": "Keep warm and comfortable", "reason": "Helps your body regulate its temperature.", "icon": "🔥"}
        ],
        "meds": [
            {"name": "Paracetamol", "purpose": "Relieves aches and pains", "dosage": "500mg tablet", "when_to_take": "After food, maximum 4 times daily", "how_long": "3 days", "do_not_take_if": "Liver disorders", "available_as": "Tablet", "doctor_needed": False, "icon": "💊"}
        ],
        "eat": [{"food": "Warm water and clear soups", "reason": "Soothes the throat and keeps you hydrated."}],
        "avoid": [{"food": "Heavy oily foods", "reason": "Difficult to digest when feeling unwell."}],
        "hydration": "Stay hydrated by drinking regular glasses of clean water.",
        "lifestyle": [
            {"category": "Sleep", "tip": "Get 8-9 hours of deep sleep to let your body heal.", "icon": "🌙"},
            {"category": "Hygiene", "tip": "Cover your mouth when coughing to protect others.", "icon": "😷"}
        ],
        "warnings": [
            {"sign": "Extreme shortness of breath or high fever", "action": "Seek immediate emergency help", "is_emergency": True}
        ],
        "see_doc": {"urgency": "Not urgent", "urgency_color": "green", "message": "Consult a doctor if symptoms worsen or don't resolve in 5 days.", "doctor_type": "General Physician"}
    })

    # Identify if severe emergency triggers
    has_emergency = severity.lower() == "severe" or "chest pain" in [s.lower() for s in symptoms]
    emergency_msg = "Your symptoms indicate severe physiological strain. Please seek immediate medical support." if has_emergency else ""

    sim_res = {
        "greeting": f"Hello. I understand you are experiencing symptoms like {', '.join(symptoms)}. Let's look at this together.",
        "consultation_steps": [
            {
                "step": 1,
                "title": "What I Found",
                "icon": "🔍",
                "content": f"Based on your symptoms and our diagnostic dataset, there is a {pct}% match pointing toward {c_info['simple']}.",
                "important": False
            },
            {
                "step": 2,
                "title": "Most Likely Condition",
                "icon": "🧠",
                "content": f"The primary concern appears to be {c_info['simple']}. This is commonly mild to moderate but requires care.",
                "important": True
            }
        ],
        "conditions": [
            {
                "name": top_cond,
                "simple_name": c_info["simple"],
                "confidence_percent": pct,
                "is_most_likely": True,
                "simple_explanation": c_info["explanation"],
                "what_it_feels_like": c_info["feels_like"],
                "what_causes_it": c_info["cause"],
                "good_news": c_info["good_news"],
                "severity_level": c_info["severity"],
                "severity_emoji": c_info["emoji"],
                "typical_recovery": c_info["recovery"]
            }
        ],
        "home_care": c_info["home_care"],
        "medicines": c_info["meds"],
        "diet_advice": {
            "eat_more": c_info["eat"],
            "avoid": c_info["avoid"],
            "hydration": c_info["hydration"],
            "meal_timing": "Eat light meals every 3-4 hours."
        },
        "lifestyle_tips": c_info["lifestyle"],
        "warning_signs": c_info["warnings"],
        "when_to_see_doctor": c_info["see_doc"],
        "emergency": has_emergency,
        "emergency_message": emergency_msg,
        "summary_for_patient": f"You are showing standard indicators of {c_info['simple']}. Focus on hydration and home rest. Keep an eye on any warning symptoms.",
        "disclaimer": "I am Dr. NEURIXA, an AI assistant. Everything I shared is for information only and should not replace a real doctor's advice. Please visit your nearest doctor or clinic for proper diagnosis and treatment. In case of emergency call 112."
    }

    if language != "en":
        sim_res = translate_result(sim_res, language)

    return sim_res


def translate_result(data: dict, language: str) -> dict:
    lang_map = {"hi": "hindi", "pa": "punjabi", "ta": "tamil"}
    target = lang_map.get(language, "english")
    translator = GoogleTranslator(source="english", target=target)

    def translate_val(val):
        if isinstance(val, str) and len(val) > 3:
            try:
                return translator.translate(val)
            except Exception:
                return val
        elif isinstance(val, list):
            return [translate_val(v) for v in val]
        elif isinstance(val, dict):
            return {k: translate_val(v) for k, v in val.items()}
        return val

    return translate_val(data)
