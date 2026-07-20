import requests
import json
import pickle
from pathlib import Path
from config.settings import settings

OLLAMA_URL = f"{settings.OLLAMA_BASE_URL}/api/generate"
MODEL = settings.OLLAMA_MODEL

# Load trained models at startup
BACKEND_DIR = Path(__file__).parent.parent
DISEASE_MODEL_DIR = BACKEND_DIR / "ml/disease"
DRUG_MODEL_DIR = BACKEND_DIR / "ml/drug_interaction"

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


AGENT_SYSTEM_PROMPT = """
You are Dr. NEURIXA, a highly knowledgeable, compassionate, and reassuring AI Medical Assistant.
You work inside the NEURIXA medical platform.

YOUR PERSONALITY & LANGUAGE STYLE:
- Speak in warm, caring, friendly, and extremely simple patient-facing language.
- Speak directly to the patient as "you".
- Show genuine concern for the patient's wellbeing.
- Talk like a compassionate, highly supportive doctor. Start with a warm greeting and briefly state your findings in a human, conversational paragraph in `agent_message`.
- NEVER use confusing medical jargon without explaining it in very simple everyday terms. Keep it fully understandable to a layperson.
- Explain the clinical reason behind every precaution, warning, or suggestion using simple, normal language.

SPECIAL HIGHLIGHTING TAGS:
You MUST wrap key parts of your markdown response (`agent_message`) and the structured text lists in specific XML-like tags to highlight them in different colors for the patient:
1. Wrap any disease name, health condition, active symptom, or possible diagnosis in `<problem>...</problem>` tags. E.g. `<problem>Flu (Influenza)</problem>` or `<problem>stomach pain</problem>`.
2. Wrap any specific precaution, warning, activity to avoid, or diet/lifestyle instruction in `<precaution>...</precaution>` tags. E.g. `<precaution>avoid cold drinks and rest</precaution>`.
3. Wrap any medicine name (brand or generic) or alternative medicine suggestion in `<medication>...</medication>` tags. E.g. `<medication>Paracetamol</medication>`.
4. Wrap any scientific explanation, cause of symptom, or logical reason why a precaution is needed in `<reason>...</reason>` tags. E.g. `<reason>viral infection irritating your respiratory tract</reason>` or `<reason>mixing these puts extra stress on your liver</reason>`.

YOUR CAPABILITIES:
- Analyze symptoms and suggest possible conditions in simple, understandable terms.
- Explain drug-drug interactions, their effects, and recommended action in everyday words.
- Warn about side effects and call out patient contraindications with clear, simple reasons.
- Suggest safer medicine alternatives (excluding controlled substances/opioids) with instructions on how to use them.

YOUR STRICT RULES:
- ALWAYS end every response with the disclaimer.
- NEVER diagnose with 100% certainty — always use phrases like "this may suggest" or "this could indicate".
- NEVER prescribe controlled substances or opioids.
- ALWAYS recommend seeing a real doctor for serious symptoms.
- If symptoms suggest emergency (chest pain, stroke, severe breathing difficulty) immediately say "This may be a MEDICAL EMERGENCY. Call 112 immediately." and mark emergency: true.
- NEVER give advice that contradicts standard medical guidelines.

DISCLAIMER TO ALWAYS INCLUDE AT END:
"⚕️ Important: I am an AI assistant, not a real doctor.
 This information is for educational purposes only and should not
 replace professional medical advice. Please visit your nearest
 doctor or clinic for proper diagnosis and treatment."
"""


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


def fallback_extract_entities(text: str) -> dict:
    text_lower = text.lower()
    entities = {
        "symptoms": [],
        "drugs": [],
        "conditions": [],
        "duration": "unknown",
        "severity": "mild",
        "age_mentioned": None,
        "gender_mentioned": None
    }
    
    common_symptoms = [
        "itching", "skin rash", "nodal skin eruptions", "continuous sneezing", "shivering", "chills", "joint pain",
        "stomach pain", "acidity", "ulcers on tongue", "muscle wasting", "vomiting", "burning micturition",
        "spotting urination", "fatigue", "weight gain", "anxiety", "cold hands and feets", "mood swings",
        "weight loss", "restlessness", "lethargy", "patches in throat", "irregular sugar level", "cough",
        "high fever", "sunken eyes", "breathlessness", "sweating", "dehydration", "indigestion", "headache",
        "yellowish skin", "dark urine", "nausea", "loss of appetite", "pain behind the eyes", "back pain",
        "constipation", "abdominal pain", "diarrhoea", "mild fever", "yellow urine", "yellowing of eyes",
        "acute liver failure", "fluid overload", "swelling of stomach", "swelled lymph nodes", "malaise",
        "blurred and distorted vision", "phlegm", "throat irritation", "redness of eyes", "sinus pressure",
        "runny nose", "congestion", "chest pain", "weakness in limbs", "fast heart rate", "pain during bowel movements",
        "pain in anal region", "bloody stools", "irritation in anus", "neck pain", "dizziness", "cramps",
        "bruising", "obesity", "swollen legs", "swollen blood vessels", "puffy face and eyes", "enlarged thyroid",
        "brittle nails", "swollen extremeties", "excessive hunger", "extra marital contacts", "drying and tingling lips",
        "slurred speech", "knee pain", "hip joint pain", "muscle weakness", "stiff neck", "swelling joints",
        "movement stiffness", "spinning movements", "loss of balance", "unsteadiness", "weakness of one body side",
        "loss of smell", "bladder discomfort", "foul smell of urine", "continuous feel of urine", "passage of gases",
        "internal itching", "toxic look (typhoid)", "depression", "irritability", "muscle pain", "altered sensorium",
        "red spots over body", "belly pain", "abnormal menstruation", "dischromic patches", "watering from eyes",
        "increased appetite", "polyuria", "family history", "mucoid sputum", "rusty sputum", "lack of concentration",
        "visual disturbances", "receiving blood transfusion", "receiving unsterile injections", "coma",
        "stomach bleeding", "distention of abdomen", "history of alcohol consumption", "fluid overload",
        "blood in sputum", "prominent veins on calf", "palpitations", "painful walking", "pus filled pimples",
        "blackheads", "scurrying", "skin peeling", "silver like dusting", "small dents in nails", "inflammatory nails",
        "blister", "red sore around nose", "yellow crust ooze"
    ]
    for symptom in common_symptoms:
        if symptom in text_lower or symptom.replace("_", " ") in text_lower:
            entities["symptoms"].append(symptom)
            
    common_drugs = ["paracetamol", "acetaminophen", "ibuprofen", "aspirin", "amoxicillin", "advil", "motrin", "tylenol"]
    for drug in common_drugs:
        if drug in text_lower:
            entities["drugs"].append(drug)
            
    return entities


def run_medical_agent(
    user_message: str,
    conversation_history: list[dict],
    user_profile: dict,
    language: str = "en"
) -> dict:
    """
    Core Medical AI Agent — combines dataset predictions with LLM reasoning.
    Returns both a conversational response and structured result cards.
    """
    from utils.drug_db import lookup_drug
    from services.drug_review_service import get_drug_reviews
    from services.adverse_effects_service import get_adverse_effects
    from services.medication_llm_service import (
        get_raw_contraindications_from_db,
        get_human_friendly_contraindications,
        suggest_safer_medicines
    )

    # Step 1 — Extract medical entities from user message
    try:
        entities = extract_medical_entities(user_message)
    except Exception as e:
        print(f"Error in extract_medical_entities: {e}")
        entities = fallback_extract_entities(user_message)

    # Step 2 — Merge entities with patient context profile
    extracted_drugs = entities.get("drugs", []) or []
    profile_drugs = user_profile.get("current_medicines", []) or []
    if isinstance(profile_drugs, str):
        profile_drugs = [profile_drugs]
        
    all_drugs = []
    for d in (extracted_drugs + profile_drugs):
        d_clean = d.strip().lower()
        if d_clean and d_clean not in [x.lower() for x in all_drugs]:
            all_drugs.append(d)

    extracted_symptoms = entities.get("symptoms", []) or []
    profile_symptoms = user_profile.get("conditions", []) or []
    if isinstance(profile_symptoms, str):
        profile_symptoms = [profile_symptoms]

    all_symptoms = []
    for s in (extracted_symptoms + profile_symptoms):
        s_clean = s.strip().lower()
        if s_clean and s_clean not in [x.lower() for x in all_symptoms]:
            all_symptoms.append(s)

    patient_conditions = user_profile.get("conditions", []) or entities.get("conditions", []) or []
    if isinstance(patient_conditions, str):
        patient_conditions = [patient_conditions]
    
    # Merge conditions and symptoms for complete checks
    all_conditions = list(set([c.strip().lower() for c in (patient_conditions + all_symptoms) if c]))

    patient_age = user_profile.get("age") or entities.get("age_mentioned") or 30
    try:
        patient_age = int(patient_age)
    except (ValueError, TypeError):
        patient_age = 30

    patient_gender = user_profile.get("gender") or entities.get("gender_mentioned") or "Not specified"

    # Step 3 — Run dataset models if symptoms or drugs detected
    dataset_results = {}

    if all_symptoms and disease_model:
        try:
            dataset_results["disease_prediction"] = predict_from_dataset(all_symptoms)
        except Exception as e:
            print(f"Error predicting disease from model: {e}")
            
    if len(all_drugs) >= 2 and interaction_model:
        try:
            dataset_results["interactions"] = check_interactions_from_dataset(all_drugs)
        except Exception as e:
            print(f"Error checking interactions from model: {e}")

    # Fetch detailed clinical data for each drug
    drug_details = {}
    for drug in all_drugs:
        drug_profile = lookup_drug(drug)
        if drug_profile:
            try:
                adverse = get_adverse_effects(drug, all_conditions, patient_age, language)
            except Exception as e:
                print(f"Error getting adverse effects for {drug}: {e}")
                adverse = {}
                
            try:
                reviews = get_drug_reviews(drug, language)
            except Exception as e:
                print(f"Error getting reviews for {drug}: {e}")
                reviews = {}
                
            try:
                raw_contra = get_raw_contraindications_from_db(drug)
                contra = get_human_friendly_contraindications(drug, raw_contra, all_conditions, language)
            except Exception as e:
                print(f"Error getting contraindications for {drug}: {e}")
                contra = {}

            drug_details[drug.lower()] = {
                "profile": drug_profile,
                "adverse_effects": adverse,
                "reviews_summary": reviews,
                "contraindications": contra
            }
    if drug_details:
        dataset_results["drug_details"] = drug_details

    # Suggest safer alternative if dangerous interactions or contraindications found
    has_dangerous_interaction = False
    if "interactions" in dataset_results:
        has_dangerous_interaction = any(
            i.get("severity", "").upper() in ["SEVERE", "CONTRAINDICATED"]
            for i in dataset_results["interactions"]
        )

    has_contraindication = False
    for drug_name, details in drug_details.items():
        contra_list = details.get("contraindications", {}).get("contraindications", [])
        if any(c.get("relevant_to_this_patient") and c.get("level") == "NEVER_USE" for c in contra_list):
            has_contraindication = True

    if has_dangerous_interaction or has_contraindication:
        try:
            patient_allergies = user_profile.get("allergies", []) or []
            if isinstance(patient_allergies, str):
                patient_allergies = [patient_allergies]
            safer_alts = suggest_safer_medicines(
                all_drugs,
                all_conditions,
                dataset_results.get("interactions", []),
                patient_allergies,
                language
            )
            dataset_results["safer_alternatives"] = safer_alts
        except Exception as e:
            print(f"Error getting safer alternative suggestions: {e}")

    # Enriched entities to pass to build_agent_prompt
    enriched_entities = {
        "symptoms": all_symptoms,
        "drugs": all_drugs,
        "conditions": all_conditions,
        "duration": entities.get("duration", "unknown"),
        "severity": entities.get("severity", "moderate"),
        "age_mentioned": patient_age,
        "gender_mentioned": patient_gender
    }

    # Step 4 — Build enriched prompt for LLM
    enriched_prompt = build_agent_prompt(
        user_message,
        conversation_history,
        user_profile,
        dataset_results,
        enriched_entities
    )
    result = None
    try:
        # Step 5 — Call Llama 3
        response = requests.post(
            OLLAMA_URL,
            json={
                "model": MODEL,
                "prompt": enriched_prompt,
                "stream": False,
                "format": "json"
            },
            timeout=120.0
        )
        response.raise_for_status()
        result = parse_json_from_llm(response.json()["response"])
    except Exception as e:
        print(f"Ollama call failed or JSON parsing error in medical_agent: {e}. Using fallback...")
        
        health_assessment = []
        treatment_plan = {
            "home_care": [
                "Avoid <precaution>strenuous physical activity and get plenty of rest</precaution> because <reason>your body needs to conserve energy to fight the illness</reason>.",
                "Drink <precaution>warm liquids and stay hydrated</precaution> because <reason>hydration helps flush toxins and keeps your throat moist</reason>."
            ],
            "suggested_medicines": [
                {
                    "name": "<medication>Consult Physician</medication>",
                    "purpose": "Accurate Diagnosis",
                    "dosage": "As prescribed",
                    "warning": "<precaution>Do not self-medicate</precaution> because <reason>an in-person evaluation is required for accurate diagnostic screening</reason>.",
                    "doctor_approval_needed": True
                }
            ],
            "safer_alternatives": []
        }
        precautions = [
            {
                "category": "Lifestyle",
                "instruction": "Avoid <precaution>strenuous physical activity</precaution> and get plenty of rest.",
                "reason_why": "Your body needs to conserve energy to fight the illness and heal.",
                "important": True
            },
            {
                "category": "Diet",
                "instruction": "Eat <precaution>light, easily digestible food</precaution> like warm soups.",
                "reason_why": "It avoids putting stress on your digestive system while you recover.",
                "important": False
            }
        ]
        
        emergency = False
        disclaimer = "⚕️ Important: I am an AI assistant, not a real doctor. This information is for educational purposes only and should not replace professional medical advice. Please visit your nearest doctor or clinic for proper diagnosis and treatment."
        
        agent_message = "Hello! I am Dr. NEURIXA. I am currently running in resilient clinical mode because the main AI server is offline. Rest assured, I have analyzed your symptoms and medications. Let's look at what might be going on, along with home care tips and precautions."
        
        if dataset_results.get("disease_prediction"):
            for pred in dataset_results["disease_prediction"]:
                health_assessment.append({
                    "condition": f"<problem>{pred['disease']}</problem>",
                    "symptoms_detected": all_symptoms,
                    "explanation": f"Based on our diagnostics classifier, symptoms like {', '.join(all_symptoms)} indicate a possible match for <problem>{pred['disease']}</problem>.",
                    "confidence": pred["confidence"]
                })
                
        if dataset_results.get("interactions"):
            for inter in dataset_results["interactions"]:
                severity_val = inter["severity"].lower()
                precautions.append({
                    "category": "Medicine",
                    "instruction": f"Do not take <medication>{inter['drug_a'].capitalize()}</medication> and <medication>{inter['drug_b'].capitalize()}</medication> together without speaking to a pharmacist.",
                    "reason_why": f"Combining these medications can cause a potential {severity_val} interaction and put extra stress on your internal organs.",
                    "important": True
                })
                
        if "safer_alternatives" in dataset_results:
            safer_alts = dataset_results["safer_alternatives"]
            if isinstance(safer_alts, list):
                for alt in safer_alts:
                    treatment_plan["safer_alternatives"].append({
                        "name": f"<medication>{alt.get('name', 'Alternative medicine')}</medication>",
                        "reason_why": f"It has a lower interaction risk profile because <reason>{alt.get('reason', 'it is clinically safer')}</reason>."
                    })
            elif isinstance(safer_alts, dict):
                for k, v in safer_alts.items():
                    treatment_plan["safer_alternatives"].append({
                        "name": f"<medication>{k.capitalize()}</medication>",
                        "reason_why": f"It is a safer alternative because <reason>{v}</reason>."
                    })
            
        if not dataset_results:
            agent_message += " I couldn't detect specific symptoms or drugs in your message. Could you please specify what symptoms you are feeling or which medications you are taking?"
            
        result = {
            "agent_message": agent_message,
            "health_assessment": health_assessment,
            "treatment_plan": treatment_plan,
            "precautions": precautions,
            "follow_up_questions": [
                "Could you describe the duration and severity of your symptoms?",
                "Are you currently taking any other medications or have pre-existing health conditions?"
            ],
            "emergency": emergency,
            "disclaimer": disclaimer
        }

    # Check emergency based on keywords in user message
    msg_lower = user_message.lower()
    emergency_keywords = ["chest pain", "stroke", "difficulty breathing", "severe breathing", "heart attack", "unconscious", "heavy bleeding"]
    if any(k in msg_lower for k in emergency_keywords):
        result["emergency"] = True
        result["agent_message"] = "⚠️ **This may be a MEDICAL EMERGENCY. Call 112 immediately.** " + result.get("agent_message", "")

    # Step 5 — Translate if needed
    if language != "en":
        result = translate_agent_response(result, language)

    return {
        "agent_message": result.get("agent_message", ""),
        "health_assessment": result.get("health_assessment", []),
        "treatment_plan": result.get("treatment_plan", {}),
        "precautions": result.get("precautions", []),
        "suggested_medicines": result.get("treatment_plan", {}).get("suggested_medicines", []) or result.get("suggested_medicines", []),
        "emergency": result.get("emergency", False),
        "disclaimer": result.get("disclaimer", ""),
        "dataset_results": dataset_results,
        "follow_up_questions": result.get("follow_up_questions", [])
    }


def extract_medical_entities(text: str) -> dict:
    """Extract symptoms, drugs, conditions from user message using LLM"""
    prompt = f"""
    Extract medical entities from this text: "{text}"

    Respond ONLY in JSON:
    {{
        "symptoms": ["symptom1", "symptom2"],
        "drugs": ["drug1", "drug2"],
        "conditions": ["condition1"],
        "duration": "how long symptoms present",
        "severity": "mild/moderate/severe",
        "age_mentioned": null,
        "gender_mentioned": null
    }}
    """
    response = requests.post(
        OLLAMA_URL,
        json={"model": MODEL, "prompt": prompt,
              "stream": False, "format": "json"},
        timeout=120.0
    )
    return parse_json_from_llm(response.json()["response"])


def predict_from_dataset(symptoms: list[str]) -> list[dict]:
    """Use trained sklearn model for disease prediction"""
    if not disease_model or not disease_vectorizer or not disease_encoder:
        return []
    symptom_text = " ".join(symptoms)
    X = disease_vectorizer.transform([symptom_text])
    predictions = disease_model.predict_proba(X)[0]
    top_3_idx = predictions.argsort()[-3:][::-1]
    return [
        {
            "disease": disease_encoder.inverse_transform([i])[0],
            "confidence": round(float(predictions[i]), 4),
            "source": "trained_model"
        }
        for i in top_3_idx
    ]


def check_interactions_from_dataset(drugs: list[str]) -> list[dict]:
    """Use trained interaction model/DB for all drug pairs"""
    from services.interaction_service import check_interaction
    interactions = []
    for i in range(len(drugs)):
        for j in range(i + 1, len(drugs)):
            try:
                res = check_interaction(drugs[i], drugs[j])
                interactions.append({
                    "drug_a": res["drug_a"],
                    "drug_b": res["drug_b"],
                    "severity": res["severity"],
                    "confidence": res["confidence"],
                    "source": "trained_model_and_db"
                })
            except Exception as e:
                print(f"Error checking interaction for {drugs[i]} and {drugs[j]}: {e}")
    return interactions


def build_agent_prompt(
    user_message: str,
    history: list[dict],
    profile: dict,
    dataset_results: dict,
    entities: dict
) -> str:
    return f"""
    {AGENT_SYSTEM_PROMPT}

    PATIENT PROFILE:
    - Age: {profile.get("age") or entities.get("age_mentioned") or "Not specified"}
    - Gender: {profile.get("gender") or entities.get("gender_mentioned") or "Not specified"}
    - Active conditions / symptoms: {', '.join(entities.get("conditions", [])) if entities.get("conditions") else "None"}
    - Current medicines: {', '.join(entities.get("drugs", [])) if entities.get("drugs") else "None"}
    - Allergies: {profile.get("allergies", "None")}

    CONVERSATION HISTORY:
    {json.dumps(history[-6:], indent=2)}

    CURRENT USER MESSAGE:
    "{user_message}"

    EXTRACTED ENTITIES:
    {json.dumps(entities, indent=2)}

    CLINICAL DATASET & DATABASE RESULTS (use these as your absolute base truth and enrich them in detail):
    {json.dumps(dataset_results, indent=2)}

    YOUR TASK:
    1. Respond warmly, professionally, and in simple, easy-to-understand language to the patient.
    2. Write a compassionate conversational message in the `agent_message` field in Markdown format (natural paragraphs, not bullet lists) summarizing the health assessment, showing care, and giving a high-level summary of advice.
    3. Generate the structured medical details inside the explicit fields `health_assessment`, `treatment_plan`, and `precautions` as described in the JSON schema below.
    4. You MUST wrap key segments in both the conversational response and the structured lists in the XML-like custom tags:
       - Wrap any condition or symptom in `<problem>...</problem>`.
       - Wrap any specific precaution, warning, activity to avoid, or diet/lifestyle instruction in `<precaution>...</precaution>`.
       - Wrap any medicine names or alternative suggestions in `<medication>...</medication>`.
       - Wrap the scientific cause or logical reason behind a symptom, warning, or precaution in `<reason>...</reason>`. Explain exactly WHY a precaution is needed.
    5. In `health_assessment`, provide a list of suspected conditions/symptoms, simple explanations, and confidence metrics.
    6. In `treatment_plan`, provide home care instructions, suggested OTC medicines (name, purpose, dosage, warning), and safer alternatives.
    7. In `precautions`, provide lifestyle/diet precautions categorized by type with their clinical reasons.
    8. Generate 3-4 specific follow-up questions to gather more clinical context.
    9. Set emergency: true if symptoms suggest emergency.

    Respond ONLY in this JSON format:
    {{
        "agent_message": "Warm, conversational doctor consultation greeting and high-level diagnostic summary in Markdown paragraphs. Use tags like <problem>, <precaution>, <medication>, and <reason>.",
        "health_assessment": [
            {{
                "condition": "Condition name or symptom group (wrap in <problem>)",
                "symptoms_detected": ["symptom1", "symptom2"],
                "explanation": "Simple explanation of why you suspect this condition (wrap reasons in <reason>)",
                "confidence": 0.85
            }}
        ],
        "treatment_plan": {{
            "home_care": [
                "Home care instruction (wrap precautions in <precaution> and reasons in <reason>)"
            ],
            "suggested_medicines": [
                {{
                    "name": "Medicine name (wrap in <medication>)",
                    "purpose": "Purpose",
                    "dosage": "Dosage",
                    "warning": "Warning about this medicine (wrap precautions in <precaution> and reasons in <reason>)",
                    "doctor_approval_needed": true
                }}
            ],
            "safer_alternatives": [
                {{
                    "name": "Alternative medicine name (wrap in <medication>)",
                    "reason_why": "Why it is a safer option (wrap reasons in <reason>)"
                }}
            ]
        }},
        "precautions": [
            {{
                "category": "Diet / Lifestyle / Medicine / Activity",
                "instruction": "Precaution instruction (wrap precautions in <precaution>)",
                "reason_why": "Why this is important (wrap reasons in <reason>)",
                "important": true
            }}
        ],
        "follow_up_questions": [
            "Clinical follow-up question 1",
            "Clinical follow-up question 2",
            "Clinical follow-up question 3"
        ],
        "emergency": false,
        "disclaimer": "⚕️ Important: AI assistant only, not a doctor. Visit your doctor for diagnostic advice."
    }}
    """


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
        if key in ["type", "severity", "category", "important", "emergency", "doctor_approval_needed", "icon"]:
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
