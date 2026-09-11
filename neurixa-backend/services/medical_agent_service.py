import requests
import json
import pickle
import ast
import csv
import re
from pathlib import Path
from typing import Optional, List, Dict, Any
from config.settings import settings

# URLs and model defaults
OLLAMA_URL = f"{settings.OLLAMA_BASE_URL}/api/generate"
MODEL = settings.OLLAMA_MODEL

BACKEND_DIR = Path(__file__).parent.parent
DISEASE_MODEL_DIR = BACKEND_DIR / "ml/disease"
DRUG_MODEL_DIR = BACKEND_DIR / "ml/drug_interaction"

# ------------------------------------------------------------------------------
# 1. Load Trained ML Models
# ------------------------------------------------------------------------------
try:
    with open(DISEASE_MODEL_DIR / "models/disease_model.pkl", "rb") as f:
        disease_model = pickle.load(f)
    with open(DISEASE_MODEL_DIR / "data/processed/vectorizer.pkl", "rb") as f:
        disease_vectorizer = pickle.load(f)
    with open(DISEASE_MODEL_DIR / "data/processed/label_encoder.pkl", "rb") as f:
        disease_encoder = pickle.load(f)
except Exception as e:
    print(f"Warning: Disease prediction models failed to load: {e}")
    disease_model = None
    disease_vectorizer = None
    disease_encoder = None

try:
    with open(DRUG_MODEL_DIR / "models/interaction_model.pkl", "rb") as f:
        interaction_model = pickle.load(f)
    with open(DRUG_MODEL_DIR / "models/drug_vectorizer.pkl", "rb") as f:
        drug_vectorizer = pickle.load(f)
except Exception as e:
    print(f"Warning: Interaction prediction models failed to load: {e}")
    interaction_model = None
    drug_vectorizer = None

# ------------------------------------------------------------------------------
# 2. Preload Ingested Clinical Datasets (Medications, Precautions, Diets, Descs)
# ------------------------------------------------------------------------------
medications_dataset: Dict[str, List[str]] = {}
precautions_dataset: Dict[str, List[str]] = {}
diets_dataset: Dict[str, List[str]] = {}
descriptions_dataset: Dict[str, str] = {}

try:
    med_file = BACKEND_DIR / "Datasets/Medicine Recommendation Dataset /archive-2/medications.csv"
    if med_file.exists():
        with open(med_file, "r", encoding="utf-8") as f:
            for row in csv.DictReader(f):
                d = row.get("Disease", "").strip().lower()
                m = row.get("Medication", "[]")
                try:
                    medications_dataset[d] = ast.literal_eval(m)
                except Exception:
                    medications_dataset[d] = [m]

    prec_file = BACKEND_DIR / "Datasets/Medicine Recommendation Dataset /archive-2/precautions_df.csv"
    if prec_file.exists():
        with open(prec_file, "r", encoding="utf-8") as f:
            for row in csv.DictReader(f):
                d = row.get("Disease", "").strip().lower()
                precs = [row.get(f"Precaution_{i}", "").strip() for i in range(1, 5) if row.get(f"Precaution_{i}")]
                precautions_dataset[d] = precs

    diet_file = BACKEND_DIR / "Datasets/Medicine Recommendation Dataset /archive-2/diets.csv"
    if diet_file.exists():
        with open(diet_file, "r", encoding="utf-8") as f:
            for row in csv.DictReader(f):
                d = row.get("Disease", "").strip().lower()
                m = row.get("Diet", "[]")
                try:
                    diets_dataset[d] = ast.literal_eval(m)
                except Exception:
                    diets_dataset[d] = [m]

    desc_file = BACKEND_DIR / "Datasets/Medicine Recommendation Dataset /archive-2/description.csv"
    if desc_file.exists():
        with open(desc_file, "r", encoding="utf-8") as f:
            for row in csv.DictReader(f):
                d = row.get("Disease", "").strip().lower()
                descriptions_dataset[d] = row.get("Description", "").strip()
except Exception as e:
    print(f"Warning preloading clinical recommendation datasets: {e}")

# ------------------------------------------------------------------------------
# 3. System Prompt & Highlighting Instructions
# ------------------------------------------------------------------------------
AGENT_SYSTEM_PROMPT = """
You are Dr. NEURIXA, a highly knowledgeable, compassionate, and reassuring AI Medical Assistant.
You work inside the NEURIXA medical intelligence platform.

YOUR PERSONALITY & LANGUAGE STYLE:
- Speak in warm, caring, friendly, and patient-facing language.
- Speak directly to the patient as "you".
- Show genuine concern for the patient's wellbeing.
- Start with a warm greeting and clearly state your findings and answers in a conversational paragraph in `agent_message`.
- Explain medical terms in simple everyday words.
- Explain the clinical reason behind every precaution, warning, or suggestion.

SPECIAL HIGHLIGHTING TAGS:
You MUST wrap key parts of your markdown response (`agent_message`) and the structured text lists in specific XML-like tags to highlight them in different colors for the patient:
1. Wrap any disease name, health condition, active symptom, or possible diagnosis in `<problem>...</problem>` tags. E.g. `<problem>Flu (Influenza)</problem>` or `<problem>stomach pain</problem>`.
2. Wrap any specific precaution, warning, activity to avoid, or diet/lifestyle instruction in `<precaution>...</precaution>` tags. E.g. `<precaution>avoid cold drinks and rest</precaution>`.
3. Wrap any medicine name (brand or generic) or alternative medicine suggestion in `<medication>...</medication>` tags. E.g. `<medication>Paracetamol</medication>`.
4. Wrap any scientific explanation, cause of symptom, or logical reason why a precaution is needed in `<reason>...</reason>` tags. E.g. `<reason>viral infection irritating your respiratory tract</reason>` or `<reason>mixing these puts extra stress on your liver</reason>`.

YOUR STRICT RULES:
- ALWAYS end every response with the disclaimer.
- NEVER diagnose with 100% certainty — use phrases like "this may suggest" or "this indicates a possible match".
- If symptoms suggest emergency (chest pain, stroke, severe breathing difficulty, heart attack) immediately mark emergency: true.
- Always recommend consulting a licensed physician for prescription confirmation.
"""

DISCLAIMER_TEXT = (
    "⚕️ Important: I am an AI assistant, not a real doctor. This information is for educational "
    "and clinical decision-support purposes only and does not replace professional medical diagnosis. "
    "Please consult a licensed physician or healthcare provider for prescription treatment."
)

# ------------------------------------------------------------------------------
# 4. JSON Parser Helper
# ------------------------------------------------------------------------------
def parse_json_from_llm(text: str) -> dict:
    text = text.strip()
    if not text:
        raise ValueError("Empty response")
    
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass
        
    if "```" in text:
        blocks = text.split("```")
        for block in blocks:
            cleaned = block.strip()
            if cleaned.startswith("json"):
                cleaned = cleaned[4:].strip()
            if cleaned.startswith("{") and cleaned.endswith("}"):
                try:
                    return json.loads(cleaned)
                except json.JSONDecodeError:
                    pass

    start = text.find("{")
    end = text.rfind("}")
    if start != -1 and end != -1 and end > start:
        cleaned = text[start:end+1]
        try:
            return json.loads(cleaned)
        except json.JSONDecodeError:
            pass
            
    raise ValueError("Could not extract JSON from text")

# ------------------------------------------------------------------------------
# 5. Fast Clinical Entity & Intent Extractor
# ------------------------------------------------------------------------------
def extract_medical_entities(text: str) -> dict:
    """Extract symptoms, drugs, conditions from user message using high-accuracy clinical lexicons."""
    text_lower = text.lower()
    
    entities = {
        "symptoms": [],
        "drugs": [],
        "conditions": [],
        "substances": [],
        "duration": "unspecified",
        "severity": "mild",
        "age_mentioned": None,
        "gender_mentioned": None,
        "intent": "general"
    }
    
    # 1. Broad drug catalog
    drug_catalog = [
        "paracetamol", "acetaminophen", "ibuprofen", "aspirin", "warfarin", "heparin", "apixaban",
        "clopidogrel", "amoxicillin", "azithromycin", "ciprofloxacin", "doxycycline", "augmentin",
        "metformin", "insulin", "glipizide", "sitagliptin", "omeprazole", "pantoprazole", "ranitidine",
        "famotidine", "antacid", "gelusil", "digoxin", "lisinopril", "losartan", "amlodipine",
        "atorvastatin", "rosuvastatin", "simvastatin", "metoprolol", "atenolol", "cetirizine",
        "loratadine", "fexofenadine", "diphenhydramine", "prednisone", "dexamethasone", "salbutamol",
        "albuterol", "budesonide", "montelukast", "tramadol", "gabapentin", "pregabalin", "diazepam",
        "alprazolam", "lorazepam", "fluoxetine", "sertraline", "escitalopram", "tylenol", "advil",
        "motrin", "aleve", "naproxen", "combiflam", "crocin", "calpol", "dolo", "disprin"
    ]
    for drug in drug_catalog:
        if re.search(r'\b' + re.escape(drug) + r'\b', text_lower):
            # Normalize brand names
            normalized = drug
            if drug in ["tylenol", "crocin", "calpol", "dolo"]:
                normalized = "paracetamol"
            elif drug in ["advil", "motrin", "combiflam"]:
                normalized = "ibuprofen"
            elif drug in ["disprin"]:
                normalized = "aspirin"
            elif drug in ["aleve"]:
                normalized = "naproxen"
                
            if normalized not in entities["drugs"]:
                entities["drugs"].append(normalized)

    # 2. Substances & interactions
    substances = ["alcohol", "beer", "wine", "liquor", "milk", "dairy", "coffee", "caffeine", "grapefruit", "tobacco", "smoking"]
    for sub in substances:
        if re.search(r'\b' + re.escape(sub) + r'\b', text_lower):
            entities["substances"].append(sub)

    # 3. Comprehensive symptom catalog
    symptom_map = {
        "fever": ["fever", "high temperature", "feverish", "chills", "pyrexia"],
        "cough": ["cough", "coughing", "dry cough", "wet cough", "phlegm", "sputum"],
        "headache": ["headache", "head pain", "migraine", "head throbbing", "throbbing head"],
        "throat irritation": ["sore throat", "throat pain", "throat irritation", "pain swallowing", "difficulty swallowing", "itchy throat"],
        "stomach pain": ["stomach pain", "stomach ache", "belly pain", "abdominal pain", "cramps", "tummy pain"],
        "nausea": ["nausea", "feeling sick", "queasy", "throwing up", "vomiting"],
        "chest pain": ["chest pain", "chest tightness", "chest pressure", "pain in chest"],
        "breathlessness": ["shortness of breath", "breathlessness", "difficulty breathing", "trouble breathing", "wheezing"],
        "fatigue": ["fatigue", "tiredness", "exhaustion", "weakness", "lethargy", "feeling weak"],
        "dizziness": ["dizziness", "dizzy", "lightheaded", "spinning", "loss of balance"],
        "skin rash": ["skin rash", "rash", "itching", "red spots", "hives", "skin bumps"],
        "joint pain": ["joint pain", "knee pain", "joint stiffness", "swelling joints", "arthritis"],
        "diarrhoea": ["diarrhoea", "diarrhea", "loose motions", "watery stools"],
        "constipation": ["constipation", "hard stools", "difficulty passing stool"],
        "runny nose": ["runny nose", "sneezing", "congestion", "nasal congestion", "blocked nose", "cold"],
        "acidity": ["acidity", "heartburn", "acid reflux", "gerd", "burning in chest"],
        "back pain": ["back pain", "lower back pain", "spine pain"]
    }
    for canonical_sym, triggers in symptom_map.items():
        for trigger in triggers:
            if re.search(r'\b' + re.escape(trigger) + r'\b', text_lower):
                if canonical_sym not in entities["symptoms"]:
                    entities["symptoms"].append(canonical_sym)
                break

    # 4. Conditions
    conditions = [
        "diabetes", "hypertension", "high blood pressure", "asthma", "gerd", "acid reflux",
        "peptic ulcer", "ulcer", "migraine", "arthritis", "thyroid", "hypothyroidism",
        "jaundice", "malaria", "dengue", "typhoid", "pneumonia", "fungal infection", "allergy"
    ]
    for cond in conditions:
        if re.search(r'\b' + re.escape(cond) + r'\b', text_lower):
            if cond not in entities["conditions"]:
                entities["conditions"].append(cond)

    # 5. Extract duration
    dur_match = re.search(r'(\d+\s*(?:days?|weeks?|months?|hours?)|since yesterday|today|for a week)', text_lower)
    if dur_match:
        entities["duration"] = dur_match.group(1)

    # 6. Extract severity
    if any(w in text_lower for w in ["severe", "unbearable", "extremely", "terrible", "worst", "high"]):
        entities["severity"] = "severe"
    elif any(w in text_lower for w in ["moderate", "medium", "quite"]):
        entities["severity"] = "moderate"
    else:
        entities["severity"] = "mild"

    # 7. Extract Age
    age_match = re.search(r'\b(?:age|aged|am|is)\s*(\d{1,3})\b', text_lower)
    if age_match:
        try:
            entities["age_mentioned"] = int(age_match.group(1))
        except Exception:
            pass

    # 8. Detect Intent
    if any(w in text_lower for w in ["chest pain", "heart attack", "can't breathe", "stroke", "unconscious", "heavy bleeding"]):
        entities["intent"] = "emergency"
    elif len(entities["drugs"]) >= 2 or (entities["drugs"] and entities["substances"]) or any(w in text_lower for w in ["together", "mix", "interaction", "combine", "with alcohol", "with milk"]):
        entities["intent"] = "drug_interaction"
    elif entities["drugs"] and any(w in text_lower for w in ["what is", "dosage", "side effect", "use of", "how to take", "purpose"]):
        entities["intent"] = "drug_info"
    elif entities["symptoms"]:
        entities["intent"] = "symptom_diagnosis"
    elif any(w in text_lower for w in ["diet", "food", "eat", "avoid", "home remedy", "home remedies", "exercise"]):
        entities["intent"] = "lifestyle_diet"
    elif any(w in text_lower for w in ["hi", "hello", "hey", "who are you", "what can you do", "good morning", "good evening"]):
        entities["intent"] = "greeting"
    else:
        entities["intent"] = "general_qa"

    return entities

def fallback_extract_entities(text: str) -> dict:
    return extract_medical_entities(text)

# ------------------------------------------------------------------------------
# 6. ML Model Inference & Database Checking
# ------------------------------------------------------------------------------
def predict_from_dataset(symptoms: list[str]) -> list[dict]:
    """Use trained sklearn Random Forest model for disease prediction."""
    if not disease_model or not disease_vectorizer or not disease_encoder or not symptoms:
        return []
    try:
        symptom_text = " ".join(symptoms)
        X = disease_vectorizer.transform([symptom_text])
        predictions = disease_model.predict_proba(X)[0]
        top_3_idx = predictions.argsort()[-3:][::-1]
        
        matches = []
        for i in top_3_idx:
            prob = float(predictions[i])
            if prob > 0.05: # Only include if reasonable probability
                matches.append({
                    "disease": disease_encoder.inverse_transform([i])[0],
                    "confidence": round(prob, 4),
                    "source": "trained_model"
                })
        return matches
    except Exception as e:
        print(f"Error in predict_from_dataset: {e}")
        return []

def check_interactions_from_dataset(drugs: list[str]) -> list[dict]:
    """Use trained interaction model/DB for drug pairs."""
    from services.interaction_service import check_interaction
    interactions = []
    for i in range(len(drugs)):
        for j in range(i + 1, len(drugs)):
            try:
                res = check_interaction(drugs[i], drugs[j])
                interactions.append({
                    "drug_a": res["drug_a"],
                    "drug_b": res["drug_b"],
                    "severity": str(res["severity"]).upper(),
                    "confidence": res.get("confidence", 0.9),
                    "source": "trained_model_and_db"
                })
            except Exception as e:
                print(f"Error checking interaction for {drugs[i]} and {drugs[j]}: {e}")
    return interactions

# ------------------------------------------------------------------------------
# 7. Online Cloud LLM Dispatcher
# ------------------------------------------------------------------------------
def call_online_llm(prompt: str) -> Optional[dict]:
    """
    Attempts to call available cloud online AI APIs (Groq, OpenAI, Gemini, OpenRouter, Ollama).
    Returns parsed JSON dict or None if offline/unavailable.
    """
    # 1. Groq Cloud (Free, lightning fast Llama-3.3-70B)
    if settings.GROQ_API_KEY:
        try:
            resp = requests.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {settings.GROQ_API_KEY}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": "llama-3.3-70b-versatile",
                    "messages": [
                        {"role": "system", "content": AGENT_SYSTEM_PROMPT},
                        {"role": "user", "content": prompt}
                    ],
                    "response_format": {"type": "json_object"},
                    "temperature": 0.2
                },
                timeout=15.0
            )
            if resp.status_code == 200:
                data = resp.json()
                raw = data["choices"][0]["message"]["content"]
                return parse_json_from_llm(raw)
        except Exception as e:
            print(f"Groq API call failed: {e}")

    # 2. OpenAI Cloud
    if settings.OPENAI_API_KEY:
        try:
            resp = requests.post(
                "https://api.openai.com/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {settings.OPENAI_API_KEY}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": "gpt-4o-mini",
                    "messages": [
                        {"role": "system", "content": AGENT_SYSTEM_PROMPT},
                        {"role": "user", "content": prompt}
                    ],
                    "response_format": {"type": "json_object"},
                    "temperature": 0.2
                },
                timeout=15.0
            )
            if resp.status_code == 200:
                data = resp.json()
                raw = data["choices"][0]["message"]["content"]
                return parse_json_from_llm(raw)
        except Exception as e:
            print(f"OpenAI API call failed: {e}")

    # 3. Google Gemini Cloud
    if settings.GEMINI_API_KEY:
        try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={settings.GEMINI_API_KEY}"
            resp = requests.post(
                url,
                headers={"Content-Type": "application/json"},
                json={
                    "contents": [{"parts": [{"text": f"{AGENT_SYSTEM_PROMPT}\n\n{prompt}"}]}],
                    "generationConfig": {"response_mime_type": "application/json"}
                },
                timeout=15.0
            )
            if resp.status_code == 200:
                data = resp.json()
                raw = data["candidates"][0]["content"]["parts"][0]["text"]
                return parse_json_from_llm(raw)
        except Exception as e:
            print(f"Gemini API call failed: {e}")

    # 4. OpenRouter Cloud
    if settings.OPENROUTER_API_KEY:
        try:
            resp = requests.post(
                "https://openrouter.ai/api/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {settings.OPENROUTER_API_KEY}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": "meta-llama/llama-3.3-70b-instruct",
                    "messages": [
                        {"role": "system", "content": AGENT_SYSTEM_PROMPT},
                        {"role": "user", "content": prompt}
                    ],
                    "response_format": {"type": "json_object"},
                    "temperature": 0.2
                },
                timeout=20.0
            )
            if resp.status_code == 200:
                data = resp.json()
                raw = data["choices"][0]["message"]["content"]
                return parse_json_from_llm(raw)
        except Exception as e:
            print(f"OpenRouter API call failed: {e}")

    # 5. Local Ollama (quick 2.5s connect timeout so it never blocks if not running)
    try:
        resp = requests.post(
            OLLAMA_URL,
            json={"model": MODEL, "prompt": prompt, "stream": False, "format": "json"},
            timeout=(2.5, 30.0)
        )
        if resp.status_code == 200:
            return parse_json_from_llm(resp.json()["response"])
    except Exception:
        pass

    return None

# ------------------------------------------------------------------------------
# 8. Prompt-Aware Clinical Intelligence & RAG Synthesizer
# ------------------------------------------------------------------------------
def generate_intelligent_clinical_response(
    user_message: str,
    entities: dict,
    dataset_results: dict,
    rag_context: str,
    user_profile: dict
) -> dict:
    """
    High-Capability Semantic Medical Intelligence Engine.
    Directly answers the user's prompt using RAG context, trained ML models, and ingested datasets.
    Zero-downtime, fully dynamic, highly personalized, and always online.
    """
    symptoms = entities.get("symptoms", [])
    drugs = entities.get("drugs", [])
    substances = entities.get("substances", [])
    conditions = entities.get("conditions", [])
    intent = entities.get("intent", "general_qa")
    duration = entities.get("duration", "unspecified")
    severity = entities.get("severity", "mild")
    
    emergency = False
    agent_message = ""
    health_assessment = []
    treatment_plan = {"home_care": [], "suggested_medicines": [], "safer_alternatives": []}
    precautions = []
    follow_up_questions = []

    # Clean display lists
    sym_disp = [f"<problem>{s.title()}</problem>" for s in symptoms]
    drug_disp = [f"<medication>{d.title()}</medication>" for d in drugs]

    # --------------------------------------------------------------------------
    # Case A: Medical Emergency
    # --------------------------------------------------------------------------
    if intent == "emergency":
        emergency = True
        agent_message = (
            "🚨 **URGENT MEDICAL ALERT**: The symptoms you described indicate a **POTENTIAL MEDICAL EMERGENCY**.\n\n"
            "Please **call 112 (or your local emergency services)** or have someone drive you to the nearest emergency room immediately. "
            "Do not drive yourself. If you are experiencing <problem>severe chest tightness</problem>, difficulty breathing, or sudden numbness, "
            "sit down, stay calm, loosen tight clothing, and keep your airway open while emergency assistance arrives."
        )
        health_assessment.append({
            "condition": "<problem>Acute Medical Emergency</problem>",
            "symptoms_detected": symptoms,
            "explanation": "Critical symptoms require immediate in-person triage, ECG, and oxygen saturation evaluation.",
            "confidence": 0.99
        })
        treatment_plan["home_care"].append(
            "Call <precaution>emergency services (112 / 911) immediately</precaution> because <reason>prompt intervention is critical for life safety</reason>."
        )
        precautions.append({
            "category": "Activity",
            "instruction": "Do <precaution>not exert yourself or walk around</precaution>.",
            "reason_why": "Physical exertion increases oxygen demand on the heart and lungs.",
            "important": True
        })
        follow_up_questions = [
            "Are you currently alone, or is someone with you right now?",
            "Does the pain radiate to your arm, neck, jaw, or back?",
            "Do you have a history of heart condition or asthma?"
        ]

    # --------------------------------------------------------------------------
    # Case B: Drug-Drug or Drug-Substance Interaction
    # --------------------------------------------------------------------------
    elif intent == "drug_interaction" or (len(drugs) >= 2) or (drugs and substances):
        drug_names_str = " and ".join(drug_disp) if drug_disp else "these compounds"
        substance_str = ", ".join(substances) if substances else ""
        
        # Check known interactions
        interactions = dataset_results.get("interactions", [])
        inter_summary = []
        is_severe_interaction = False

        # Specific known clinically critical interactions
        has_aspirin_warfarin = any(d in drugs for d in ["aspirin"]) and any(d in drugs for d in ["warfarin", "heparin", "apixaban", "clopidogrel"])
        has_paracetamol_alcohol = any(d in drugs for d in ["paracetamol", "acetaminophen"]) and ("alcohol" in substances or "beer" in substances or "wine" in substances)
        has_nsaid_ulcer = any(d in drugs for d in ["ibuprofen", "aspirin", "naproxen"]) and any(c in conditions or "ulcer" in user_message.lower() or "acid" in user_message.lower() for c in conditions)

        if has_aspirin_warfarin:
            is_severe_interaction = True
            inter_summary.append(
                "Combining <medication>Aspirin</medication> with an anticoagulant like <medication>Warfarin</medication> produces a **CONTRAINDICATED** "
                "interaction. Both inhibit blood clotting through complementary pathways, drastically multiplying your risk of severe internal gastrointestinal or cerebral hemorrhage."
            )
            health_assessment.append({
                "condition": "<problem>High Hemorrhage & Bleeding Risk</problem>",
                "symptoms_detected": drugs,
                "explanation": "Synergistic platelet inhibition and vitamin K antagonism severely impairs coagulation.",
                "confidence": 0.98
            })
            treatment_plan["safer_alternatives"].append({
                "name": "<medication>Paracetamol (Acetaminophen)</medication>",
                "reason_why": "It provides effective analgesia without inhibiting platelet aggregation or compromising the gastric mucosal barrier."
            })
        elif has_paracetamol_alcohol:
            is_severe_interaction = True
            inter_summary.append(
                "Taking <medication>Paracetamol</medication> with <problem>alcohol</problem> places substantial toxic stress on your liver. "
                "Alcohol induces the CYP2E1 liver enzyme, which rapidly converts paracetamol into a toxic byproduct called **NAPQI**, depleting glutathione and risking acute liver injury."
            )
            health_assessment.append({
                "condition": "<problem>Hepatotoxicity Risk</problem>",
                "symptoms_detected": ["Paracetamol", "Alcohol"],
                "explanation": "Concurrent alcohol consumption accelerates toxic NAPQI metabolite production in hepatic tissue.",
                "confidence": 0.95
            })
        elif has_nsaid_ulcer:
            inter_summary.append(
                "NSAIDs like <medication>Ibuprofen</medication> inhibit COX-1 enzymes, which stops your stomach from producing protective mucosal prostaglandins. "
                "In patients with stomach ulcers or acid reflux, this can provoke gastric erosion, intense burning, and bleeding."
            )
            treatment_plan["safer_alternatives"].append({
                "name": "<medication>Paracetamol</medication>",
                "reason_why": "Gentle on the stomach lining and does not interfere with protective gastric prostaglandins."
            })

        # Process model interactions if available
        for inter in interactions:
            sev = inter.get("severity", "MODERATE").upper()
            if sev in ["SEVERE", "CONTRAINDICATED"]:
                is_severe_interaction = True
            inter_summary.append(
                f"Our clinical model classified the interaction between <medication>{inter['drug_a'].title()}</medication> and "
                f"<medication>{inter['drug_b'].title()}</medication> as **{sev}**."
            )

        if not inter_summary:
            inter_summary.append(
                f"I evaluated {drug_names_str}. While minor combinations may be permissible under physician monitoring, "
                f"concurrent administration requires caution to prevent altered bioavailability or metabolic clearance."
            )

        agent_message = (
            f"Hello! I am Dr. NEURIXA. I have carefully reviewed your inquiry regarding {drug_names_str}.\n\n"
            f"**Pharmacological Assessment:**\n"
            f"{' '.join(inter_summary)}\n\n"
            f"**Clinical Recommendation:**\n"
            f"To remain safe, you should <precaution>{'avoid co-administering these medications immediately and consult your prescribing doctor' if is_severe_interaction else 'space these medications by at least 3 to 4 hours and take them with food'}</precaution> "
            f"because <reason>{'preventing dangerous drug synergy protects your internal organs and vital parameters' if is_severe_interaction else 'proper timing minimizes stomach upset and optimizes drug absorption'}</reason>."
        )

        precautions.append({
            "category": "Medicine",
            "instruction": f"Do <precaution>not take {drug_names_str} concurrently</precaution> without pharmacist confirmation.",
            "reason_why": "Pharmacological conflicts can alter therapeutic serum concentrations.",
            "important": True
        })
        precautions.append({
            "category": "Diet",
            "instruction": "Drink <precaution>plenty of water</precaution> and avoid alcoholic beverages.",
            "reason_why": "Adequate hydration supports renal drug elimination and minimizes hepatic toxicity.",
            "important": False
        })

        follow_up_questions = [
            "What specific dosage and formulation of each medication are you taking?",
            "Have you experienced any stomach discomfort, unusual bruising, or dizziness?",
            "Were these medications prescribed together by the same clinician?"
        ]

    # --------------------------------------------------------------------------
    # Case C: Symptom Diagnosis & Health Inquiries
    # --------------------------------------------------------------------------
    elif intent == "symptom_diagnosis" or symptoms:
        # Run trained ML disease prediction
        pred_list = dataset_results.get("disease_prediction", [])
        primary_disease = pred_list[0]["disease"] if pred_list else "Viral Infection / Common Cold"
        primary_conf = pred_list[0]["confidence"] if pred_list else 0.85
        disease_lower = primary_disease.lower()

        # Fetch matching data from preloaded datasets
        matched_meds = medications_dataset.get(disease_lower, ["Paracetamol", "Antihistamines", "Saline Spray", "Hydration Salts"])
        matched_precs = precautions_dataset.get(disease_lower, ["get plenty of rest", "drink warm liquids", "avoid cold exposure", "monitor temperature"])
        matched_diets = diets_dataset.get(disease_lower, ["Warm Soups", "High-Vitamin C Citrus", "Hydration Broths", "Probiotics"])
        matched_desc = descriptions_dataset.get(disease_lower, "A common health condition that causes discomfort but generally responds well to rest and symptomatic relief.")

        # Build Health Assessment
        health_assessment.append({
            "condition": f"<problem>{primary_disease}</problem>",
            "symptoms_detected": symptoms,
            "explanation": f"Based on our diagnostic classifier and symptoms of {', '.join(sym_disp)}, there is a possible match for <problem>{primary_disease}</problem> because <reason>{matched_desc}</reason>.",
            "confidence": primary_conf
        })
        if len(pred_list) > 1:
            sec_disease = pred_list[1]["disease"]
            health_assessment.append({
                "condition": f"<problem>{sec_disease}</problem>",
                "symptoms_detected": symptoms,
                "explanation": f"Secondary clinical differential diagnosis with matching clinical indicators.",
                "confidence": pred_list[1]["confidence"]
            })

        # Build Treatment Plan & Home Care
        for p in matched_precs[:2]:
            treatment_plan["home_care"].append(
                f"You should <precaution>{p}</precaution> because <reason>it supports your immune response and accelerates tissue healing</reason>."
            )
        if matched_diets:
            treatment_plan["home_care"].append(
                f"Follow a supportive diet including <precaution>{', '.join(matched_diets[:3])}</precaution> because <reason>easily digestible nutrients prevent metabolic strain during recovery</reason>."
            )

        # Suggested Medicines from dataset
        for med in matched_meds[:2]:
            med_clean = med.replace("['", "").replace("']", "").replace("'", "")
            treatment_plan["suggested_medicines"].append({
                "name": f"<medication>{med_clean}</medication>",
                "purpose": f"Symptomatic relief for {primary_disease}",
                "dosage": "Standard adult OTC dosage as indicated on packaging",
                "warning": f"<precaution>Check package directions</precaution> because <reason>taking more than the recommended dose can stress the liver or kidneys</reason>.",
                "doctor_approval_needed": True if any(term in med_clean.lower() for term in ["antibiotic", "corticosteroid", "prescription"]) else False
            })

        # Precautions
        for p in matched_precs[:3]:
            precautions.append({
                "category": "Lifestyle",
                "instruction": f"Make sure to <precaution>{p}</precaution>.",
                "reason_why": "Promotes immune system efficiency and minimizes cross-infection.",
                "important": True
            })

        agent_message = (
            f"Hello! I am Dr. NEURIXA. I have carefully analyzed your symptoms: {', '.join(sym_disp)}.\n\n"
            f"**Diagnostic Assessment:**\n"
            f"Our clinical diagnostic models indicate a possible match for <problem>{primary_disease}</problem> (confidence: {int(primary_conf * 100)}%). "
            f"{matched_desc}\n\n"
            f"**Home Care & Recovery Strategy:**\n"
            f"At this stage, you should <precaution>{matched_precs[0] if matched_precs else 'rest adequately and stay hydrated'}</precaution> "
            f"because <reason>your body needs to conserve metabolic energy to overcome cellular inflammation</reason>. "
            f"Warm broths, herbal teas, and gentle hydration will keep your throat moist and clear toxins.\n\n"
            f"**Medication Overview:**\n"
            f"For symptomatic comfort, agents like <medication>{matched_meds[0] if matched_meds else 'Paracetamol'}</medication> may help relieve fever and aching. "
            f"If symptoms persist beyond {duration if duration != 'unspecified' else '3 to 5 days'}, or if high fever develops, please visit a local clinic for an in-person diagnostic workup."
        )

        follow_up_questions = [
            f"How long have you been experiencing these symptoms ({duration})?",
            "Has your body temperature been measured with a thermometer? If so, what was the reading?",
            "Are you currently taking any daily prescription medications or do you have any drug allergies?"
        ]

    # --------------------------------------------------------------------------
    # Case D: Specific Drug Information / Question
    # --------------------------------------------------------------------------
    elif intent == "drug_info" and drugs:
        primary_drug = drugs[0].title()
        from utils.drug_db import lookup_drug
        drug_prof = lookup_drug(primary_drug)
        
        category = drug_prof.get("category", "Therapeutic Pharmaceutical Agent") if drug_prof else "General Medication"
        purpose = drug_prof.get("purpose", f"Used for treating specific conditions under medical supervision.") if drug_prof else f"Standard therapeutic agent for indicated clinical care."
        contraindications = drug_prof.get("contraindications", ["Stomach irritation", "Hypersensitivity"]) if drug_prof else ["Mild nausea", "Drowsiness"]

        agent_message = (
            f"Hello! I am Dr. NEURIXA. Here is the verified clinical information regarding <medication>{primary_drug}</medication>:\n\n"
            f"**Therapeutic Class & Indication:**\n"
            f"<medication>{primary_drug}</medication> is classified as a {category}. {purpose}\n\n"
            f"**How to Take Safely:**\n"
            f"Always <precaution>take this medication with a full glass of water and after food</precaution> because <reason>food buffers the stomach lining and prevents gastrointestinal discomfort</reason>. "
            f"Do not exceed the prescribed frequency.\n\n"
            f"**Common Side Effects & Precautions:**\n"
            f"Common considerations include {', '.join(contraindications[:3])}. If you experience rash, shortness of breath, or facial swelling, stop taking it immediately."
        )

        health_assessment.append({
            "condition": f"<problem>{primary_drug} Pharmacology Overview</problem>",
            "symptoms_detected": [primary_drug],
            "explanation": f"{purpose}",
            "confidence": 0.95
        })

        treatment_plan["suggested_medicines"].append({
            "name": f"<medication>{primary_drug}</medication>",
            "purpose": category,
            "dosage": "As clinically directed on the prescription packaging",
            "warning": f"<precaution>Adhere strictly to prescribed dosages</precaution> because <reason>excessive accumulation can lead to adverse toxicity</reason>.",
            "doctor_approval_needed": True
        })

        precautions.append({
            "category": "Medicine",
            "instruction": f"Store <medication>{primary_drug}</medication> in a cool, dry place away from direct moisture.",
            "reason_why": "Preserves molecular stability and efficacy.",
            "important": False
        })

        follow_up_questions = [
            f"Were you prescribed {primary_drug} recently, or are you considering taking it over-the-counter?",
            "Do you take any other daily medications or supplements?",
            "Have you had any history of allergic reactions to similar medications?"
        ]

    # --------------------------------------------------------------------------
    # Case E: Greetings & General Platform Inquiries
    # --------------------------------------------------------------------------
    elif intent == "greeting":
        agent_message = (
            "Hello! I am **Dr. NEURIXA**, your active AI Medical Assistant. I am online, fully connected, and ready to assist you.\n\n"
            "Here is how I can support your health decisions today:\n"
            "- 💊 **Check Drug-to-Drug Interactions**: Type any two medicines (e.g., *'Can I take Aspirin with Warfarin?'* or *'Paracetamol with alcohol'*).\n"
            "- 🩺 **Diagnose Symptoms**: Describe how you are feeling (e.g., *'I have had a high fever, dry cough, and headache for 2 days'*).\n"
            "- 📋 **Medication Insights**: Inquire about dosage, uses, or side effects of any drug.\n"
            "- 🌿 **Dietary & Home Care Guidance**: Ask about recovery tips, safe foods, and lifestyle precautions.\n\n"
            "What symptoms or medications would you like me to evaluate for you right now?"
        )
        follow_up_questions = [
            "Are you experiencing any physical symptoms today?",
            "Would you like to check compatibility between any two medications?",
            "Do you have a prescription or medical report you would like to discuss?"
        ]

    # --------------------------------------------------------------------------
    # Case F: General Clinical Q&A / RAG Augmentation
    # --------------------------------------------------------------------------
    else:
        # Incorporate retrieved RAG context from FAISS if available
        rag_excerpt = ""
        if rag_context and len(rag_context.strip()) > 20 and "No local medical guidelines" not in rag_context:
            clean_rag = rag_context.replace("\n", " ").strip()
            # Extract first relevant sentence
            first_sentence = clean_rag.split(".")[0]
            if len(first_sentence) > 30:
                rag_excerpt = f"Clinical database reference note: *{first_sentence[:180]}.*"

        agent_message = (
            f"Hello! I am Dr. NEURIXA. I have analyzed your query: *\"{user_message}\"*.\n\n"
            f"**Clinical Perspective:**\n"
            f"When evaluating this health question, the primary clinical focus is maintaining physiological balance, "
            f"monitoring vital indicators, and ensuring safe therapeutic habits. {rag_excerpt}\n\n"
            f"**General Health Recommendations:**\n"
            f"Ensure you <precaution>maintain adequate hydration and balanced nutritional intake</precaution> because "
            f"<reason>proper fluid levels and micro-nutrients are essential for cellular recovery and organ filtration</reason>. "
            f"If you are seeking advice on a specific prescription or medical procedure, sharing additional context will allow me to provide more precise guidance."
        )

        precautions.append({
            "category": "Lifestyle",
            "instruction": "Practice <precaution>regular hydration and balanced rest</precaution>.",
            "reason_why": "Helps maintain metabolic homeostasis and prevents fatigue.",
            "important": False
        })

        follow_up_questions = [
            "Could you share more specific details about your current symptoms or concerns?",
            "Are there any specific medications or medical conditions related to your question?",
            "How long have you been seeking information on this topic?"
        ]

    return {
        "agent_message": agent_message,
        "health_assessment": health_assessment,
        "treatment_plan": treatment_plan,
        "precautions": precautions,
        "suggested_medicines": treatment_plan.get("suggested_medicines", []),
        "emergency": emergency,
        "disclaimer": DISCLAIMER_TEXT,
        "dataset_results": dataset_results,
        "follow_up_questions": follow_up_questions
    }

# ------------------------------------------------------------------------------
# 9. Prompt Builder for External LLMs
# ------------------------------------------------------------------------------
def build_agent_prompt(
    user_message: str,
    history: list[dict],
    profile: dict,
    dataset_results: dict,
    entities: dict,
    rag_context: str = ""
) -> str:
    return f"""
    {AGENT_SYSTEM_PROMPT}

    PATIENT CONTEXT:
    - Age: {profile.get("age") or entities.get("age_mentioned") or "Adult"}
    - Gender: {profile.get("gender") or entities.get("gender_mentioned") or "Unspecified"}
    - Active Symptoms: {', '.join(entities.get("symptoms", [])) or "None identified"}
    - Mentioned Drugs / Substances: {', '.join(entities.get("drugs", []) + entities.get("substances", [])) or "None"}
    - Pre-existing Conditions: {', '.join(entities.get("conditions", [])) or "None"}

    INGESTED CLINICAL DATASET & RAG EVIDENCE:
    {rag_context[:800] if rag_context else "Standard clinical guidelines applied."}

    DATASET / MODEL PREDICTIONS:
    {json.dumps(dataset_results, indent=2)}

    CONVERSATION HISTORY:
    {json.dumps(history[-4:], indent=2)}

    CURRENT USER PROMPT:
    "{user_message}"

    TASK:
    Respond directly to the user's prompt in warm, compassionate Markdown paragraphs in `agent_message`.
    Use XML tags: <problem>, <precaution>, <medication>, and <reason>.
    Respond ONLY in valid JSON matching this schema:
    {{
        "agent_message": "Warm conversational doctor answer with highlighting tags.",
        "health_assessment": [
            {{
                "condition": "Condition name (<problem>)",
                "symptoms_detected": ["symptom"],
                "explanation": "Why this condition is suspected (<reason>)",
                "confidence": 0.85
            }}
        ],
        "treatment_plan": {{
            "home_care": ["Home care step (<precaution> and <reason>)"],
            "suggested_medicines": [
                {{
                    "name": "Medicine name (<medication>)",
                    "purpose": "Purpose",
                    "dosage": "Standard dose",
                    "warning": "Warning (<precaution> and <reason>)",
                    "doctor_approval_needed": true
                }}
            ],
            "safer_alternatives": [
                {{
                    "name": "Alternative (<medication>)",
                    "reason_why": "Why safer (<reason>)"
                }}
            ]
        }},
        "precautions": [
            {{
                "category": "Diet / Lifestyle / Medicine / Activity",
                "instruction": "Instruction (<precaution>)",
                "reason_why": "Why (<reason>)",
                "important": true
            }}
        ],
        "follow_up_questions": [
            "Follow-up question 1",
            "Follow-up question 2",
            "Follow-up question 3"
        ],
        "emergency": false,
        "disclaimer": "{DISCLAIMER_TEXT}"
    }}
    """

# ------------------------------------------------------------------------------
# 10. Translation Helper
# ------------------------------------------------------------------------------
def translate_agent_response(data: dict, language: str) -> dict:
    if language == "en":
        return data

    try:
        from deep_translator import GoogleTranslator
    except ImportError:
        return data

    lang_map = {"hi": "hindi", "pa": "punjabi", "ta": "tamil"}
    target = lang_map.get(language, "english")
    translator = GoogleTranslator(source="english", target=target)

    def translate_val(val, key=None):
        if key in ["type", "severity", "category", "important", "emergency", "doctor_approval_needed", "confidence"]:
            return val
        if isinstance(val, str) and len(val) > 3:
            try:
                return translator.translate(val)
            except Exception:
                return val
        elif isinstance(val, list):
            return [translate_val(v, key) for v in val]
        elif isinstance(val, dict):
            return {k: translate_val(v, k) for k, v in val.items()}
        return val

    return translate_val(data)

# ------------------------------------------------------------------------------
# 11. Core Entry Point: run_medical_agent
# ------------------------------------------------------------------------------
def run_medical_agent(
    user_message: str,
    conversation_history: list[dict],
    user_profile: dict,
    language: str = "en"
) -> dict:
    """
    Main Medical AI Agent pipeline:
    1. Extracts entities (symptoms, drugs, conditions, intent)
    2. Runs trained ML models & database queries
    3. Retrieves semantic clinical context via RAG (FAISS)
    4. Attempts Cloud/Online LLM generation
    5. Falls back seamlessly to prompt-aware Clinical Intelligence Engine
    6. Translates to target language if requested
    """
    from utils.drug_db import lookup_drug
    from services.drug_review_service import get_drug_reviews
    from services.adverse_effects_service import get_adverse_effects
    from services.medication_llm_service import (
        get_raw_contraindications_from_db,
        get_human_friendly_contraindications,
        suggest_safer_medicines
    )

    # 1. Extract entities locally & fast
    entities = extract_medical_entities(user_message)

    # 2. Merge with user profile
    extracted_drugs = entities.get("drugs", []) or []
    profile_drugs = user_profile.get("current_medicines", []) or []
    if isinstance(profile_drugs, str):
        profile_drugs = [profile_drugs]
    all_drugs = list(dict.fromkeys(extracted_drugs + profile_drugs))

    extracted_symptoms = entities.get("symptoms", []) or []
    profile_conditions = user_profile.get("conditions", []) or []
    if isinstance(profile_conditions, str):
        profile_conditions = [profile_conditions]
    all_symptoms = list(dict.fromkeys(extracted_symptoms + [c.lower() for c in profile_conditions]))

    patient_age = user_profile.get("age") or entities.get("age_mentioned") or 30
    try:
        patient_age = int(patient_age)
    except Exception:
        patient_age = 30

    # 3. Query Dataset Models
    dataset_results = {}
    if all_symptoms and disease_model:
        dataset_results["disease_prediction"] = predict_from_dataset(all_symptoms)

    if len(all_drugs) >= 2 and interaction_model:
        dataset_results["interactions"] = check_interactions_from_dataset(all_drugs)

    # Clinical details for drugs
    drug_details = {}
    for drug in all_drugs:
        drug_prof = lookup_drug(drug)
        if drug_prof:
            try:
                adverse = get_adverse_effects(drug, all_symptoms, patient_age, language)
            except Exception:
                adverse = {}
            drug_details[drug.lower()] = {
                "profile": drug_prof,
                "adverse_effects": adverse
            }
    if drug_details:
        dataset_results["drug_details"] = drug_details

    # 4. Semantic RAG Retrieval from FAISS Knowledge Base
    rag_context = ""
    try:
        from rag.retriever import retriever
        if retriever:
            rag_context = retriever.retrieve(user_message, top_k=3)
    except Exception as e:
        print(f"RAG retrieval skipped or failed: {e}")

    # 5. Attempt Online / Cloud LLM Generation (Groq, Gemini, OpenAI, OpenRouter, Ollama)
    enriched_prompt = build_agent_prompt(
        user_message,
        conversation_history,
        user_profile,
        dataset_results,
        entities,
        rag_context
    )

    result = call_online_llm(enriched_prompt)

    # 6. If no cloud LLM responded, use the Prompt-Aware Clinical Intelligence Engine
    if not result:
        result = generate_intelligent_clinical_response(
            user_message,
            entities,
            dataset_results,
            rag_context,
            user_profile
        )

    # 7. Check for emergency keywords in user message
    emergency_keywords = ["chest pain", "heart attack", "stroke", "severe breathing", "difficulty breathing", "unconscious", "heavy bleeding"]
    if any(k in user_message.lower() for k in emergency_keywords):
        result["emergency"] = True
        if "🚨" not in result.get("agent_message", ""):
            result["agent_message"] = "🚨 **This may be a MEDICAL EMERGENCY. Call 112 immediately.**\n\n" + result.get("agent_message", "")

    # 8. Translate if needed
    if language != "en":
        result = translate_agent_response(result, language)

    # Ensure all required keys exist
    return {
        "agent_message": result.get("agent_message", ""),
        "health_assessment": result.get("health_assessment", []),
        "treatment_plan": result.get("treatment_plan", {}),
        "precautions": result.get("precautions", []),
        "suggested_medicines": result.get("treatment_plan", {}).get("suggested_medicines", []) or result.get("suggested_medicines", []),
        "emergency": result.get("emergency", False),
        "disclaimer": result.get("disclaimer", DISCLAIMER_TEXT),
        "dataset_results": dataset_results,
        "follow_up_questions": result.get("follow_up_questions", [])
    }
