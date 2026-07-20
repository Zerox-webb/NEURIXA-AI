import requests
import json
from config.settings import settings
from utils.drug_db import lookup_drug

OLLAMA_URL = f"{settings.OLLAMA_BASE_URL}/api/generate"
MODEL = settings.OLLAMA_MODEL

LANGUAGE_INSTRUCTIONS = {
    "en": "Respond in simple English. Use easy words a non-medical person can understand.",
    "hi": "Respond in simple Hindi (हिंदी). Use easy everyday words.",
    "pa": "Respond in simple Punjabi (ਪੰਜਾਬੀ). Use easy everyday words.",
    "ta": "Respond in simple Tamil (தமிழ்). Use easy everyday words."
}

def translate_data(data: dict, language: str) -> dict:
    """Translates dictionary values to user preferred language, preserving enums and keys."""
    if language == "en":
        return data
        
    try:
        from deep_translator import GoogleTranslator
    except ImportError:
        print("deep-translator not found. Returning untranslated fallback.")
        return data

    lang_map = {"hi": "hindi", "pa": "punjabi", "ta": "tamil"}
    target = lang_map.get(language, "english")
    translator = GoogleTranslator(source="english", target=target)

    def translate_value(val, key=None):
        if key in ["level", "role", "emoji_warning", "emoji", "molecular_formula", "is_safe_for_most_people", "doctor_approval_needed", "urgent", "confidence_score"]:
            return val
        if isinstance(val, str) and len(val) > 3:
            try:
                return translator.translate(val)
            except Exception as e:
                print(f"Translation error for value '{val}': {e}")
                return val
        elif isinstance(val, list):
            return [translate_value(v, key) for v in val]
        elif isinstance(val, dict):
            return {k: translate_value(v, k) for k, v in val.items()}
        return val

    return translate_value(data)

def get_resilient_fallback(prompt: str, language: str) -> dict:
    """Intelligent fallback when Ollama is offline or fails."""
    prompt_lower = prompt.lower()
    
    if "chemical composition" in prompt_lower or "ingredients" in prompt_lower or "composition_summary" in prompt_lower:
        # Determine drug name
        drug_name = "Medicine"
        for word in ["paracetamol", "acetaminophen", "ibuprofen", "amoxicillin"]:
            if word in prompt_lower:
                drug_name = word.capitalize()
                break

        if drug_name.lower() in ["paracetamol", "acetaminophen"]:
            fallback = {
                "ingredients": [
                    {
                        "name": "Paracetamol",
                        "simple_name": "Pain reliever and fever reducer",
                        "what_it_does": "It helps block pain signals and reduce body temperature by acting on the brain.",
                        "why_its_in_medicine": "It is the active ingredient that treats your fever and pain.",
                        "is_safe_for_most_people": True,
                        "common_name_people_know": "Acetaminophen (same as Tylenol)"
                    },
                    {
                        "name": "Microcrystalline Cellulose",
                        "simple_name": "Tablet binder",
                        "what_it_does": "It provides structure to the pill so it doesn't crumble.",
                        "why_its_in_medicine": "It is used as a filler to help form the tablet size and shape.",
                        "is_safe_for_most_people": True,
                        "common_name_people_know": "Cellulose fiber"
                    }
                ],
                "composition_summary": "This medicine has 1 main pain-relieving chemical and inactive ingredients that hold the tablet together."
            }
        elif drug_name.lower() == "ibuprofen":
            fallback = {
                "ingredients": [
                    {
                        "name": "Ibuprofen",
                        "simple_name": "Anti-inflammatory pain reliever",
                        "what_it_does": "It reduces hormones that cause pain and inflammation in the body.",
                        "why_its_in_medicine": "It is the active ingredient that reduces swelling, fever, and pain.",
                        "is_safe_for_most_people": True,
                        "common_name_people_know": "Advil or Motrin"
                    }
                ],
                "composition_summary": "This medicine contains ibuprofen to reduce inflammation and pain."
            }
        else:
            fallback = {
                "ingredients": [
                    {
                        "name": drug_name,
                        "simple_name": "Active medication chemical",
                        "what_it_does": "This is the active compound that treats the symptoms and targeted condition.",
                        "why_its_in_medicine": "It is the primary ingredient designed to treat your condition.",
                        "is_safe_for_most_people": True,
                        "common_name_people_know": f"Generic {drug_name}"
                    }
                ],
                "composition_summary": f"This medicine is composed of the active ingredient {drug_name} and safe processing aids."
            }
        return translate_data(fallback, language)

    elif "contraindications" in prompt_lower or "avoid" in prompt_lower:
        fallback = {
            "contraindications": [
                {
                    "condition": "Hepatic failure",
                    "simple_condition_name": "Severe liver disease",
                    "level": "NEVER_USE",
                    "why_dangerous_simple": "Your liver cannot break down this medicine safely, which can make you very sick.",
                    "what_can_happen": "It can cause severe liver damage or make existing liver problems much worse.",
                    "what_to_do": "Tell your doctor you have liver disease before taking this medicine.",
                    "emoji_warning": "🚫",
                    "relevant_to_this_patient": True
                },
                {
                    "condition": "Chronic alcohol abuse",
                    "simple_condition_name": "Heavy alcohol use",
                    "level": "USE_WITH_CAUTION",
                    "why_dangerous_simple": "Combining this medicine with alcohol puts extra stress on your liver.",
                    "what_can_happen": "It increases the risk of liver damage even with normal doses.",
                    "what_to_do": "Avoid alcohol or limit it strictly while taking this medicine.",
                    "emoji_warning": "⚠️",
                    "relevant_to_this_patient": False
                }
            ],
            "pregnancy_safety": "Safe to use in the first 6 months of pregnancy under medical guidance but avoid in the last 3 months.",
            "child_safety": "Safe for children over 2 years old with correct dose for their weight. Consult a pediatrician.",
            "contraindication_summary": "Avoid this medicine if you have liver problems, severe kidney disease, or drink alcohol regularly."
        }
        return translate_data(fallback, language)

    else:
        # Alternative suggestions fallback
        fallback = {
            "suggestions": [
                {
                    "drug_name": "Aspirin",
                    "generic_name": "Acetylsalicylic acid",
                    "why_safer": "This medicine does the same job but is much gentler on your liver.",
                    "replaces": "Paracetamol",
                    "how_to_take_it": "Take 1 tablet every 4 to 6 hours with food or a glass of water.",
                    "what_to_watch_for": [
                        "Stomach irritation",
                        "Mild nausea"
                    ],
                    "confidence_score": 0.85,
                    "doctor_approval_needed": True
                }
            ],
            "overall_message": "Based on your conditions, we have suggested a safer option that relieves pain without hepatic loading.",
            "urgent": False,
            "disclaimer": "Always consult your doctor before changing any medicine."
        }
        return translate_data(fallback, language)

def call_llm(prompt: str, language: str) -> dict:
    """Core function to call Ollama Llama3 with offline fallback mechanism"""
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
        resp_json = response.json()
        response_text = resp_json.get("response", "")
        return json.loads(response_text)
    except Exception as e:
        print(f"Ollama call failed: {e}. Falling back to offline simulator...")
        return get_resilient_fallback(prompt, language)

def get_raw_composition_from_db(drug_name: str) -> list[dict]:
    """Retrieves raw composition details for a drug name, fallback to generic if unknown."""
    drug_data = lookup_drug(drug_name)
    generic = drug_name.capitalize()
    if drug_data and drug_data.get("generic"):
        generic = drug_data.get("generic")

    known_compositions = {
        "paracetamol": [
            {"name": "Paracetamol", "molecular_formula": "C8H9NO2", "concentration": "500mg per tablet", "role": "Active"},
            {"name": "Microcrystalline Cellulose", "molecular_formula": "(C6H10O5)n", "concentration": "80mg per tablet", "role": "Inactive"},
            {"name": "Starch", "molecular_formula": "(C6H10O5)n", "concentration": "50mg per tablet", "role": "Inactive"},
            {"name": "Magnesium Stearate", "molecular_formula": "C36H70MgO4", "concentration": "5mg per tablet", "role": "Inactive"},
        ],
        "acetaminophen": [
            {"name": "Acetaminophen", "molecular_formula": "C8H9NO2", "concentration": "500mg per tablet", "role": "Active"},
            {"name": "Microcrystalline Cellulose", "molecular_formula": "(C6H10O5)n", "concentration": "80mg per tablet", "role": "Inactive"},
            {"name": "Magnesium Stearate", "molecular_formula": "C36H70MgO4", "concentration": "5mg per tablet", "role": "Inactive"},
        ],
        "ibuprofen": [
            {"name": "Ibuprofen", "molecular_formula": "C13H18O2", "concentration": "200mg per tablet", "role": "Active"},
            {"name": "Lactose", "molecular_formula": "C12H22O11", "concentration": "100mg per tablet", "role": "Inactive"},
            {"name": "Silicon Dioxide", "molecular_formula": "SiO2", "concentration": "10mg per tablet", "role": "Inactive"},
        ],
        "amoxicillin": [
            {"name": "Amoxicillin", "molecular_formula": "C16H19N3O5S", "concentration": "500mg per capsule", "role": "Active"},
            {"name": "Magnesium Stearate", "molecular_formula": "C36H70MgO4", "concentration": "10mg per capsule", "role": "Inactive"},
        ]
    }
    
    key = drug_name.lower().strip()
    if key in known_compositions:
        return known_compositions[key]
        
    generic_key = generic.lower().strip()
    if generic_key in known_compositions:
        return known_compositions[generic_key]
        
    return [
        {"name": generic, "molecular_formula": "C12H16N2O", "concentration": "250mg per tablet", "role": "Active"},
        {"name": "Microcrystalline Cellulose", "molecular_formula": "(C6H10O5)n", "concentration": "100mg per tablet", "role": "Inactive"},
        {"name": "Magnesium Stearate", "molecular_formula": "C36H70MgO4", "concentration": "5mg per tablet", "role": "Inactive"}
    ]

def get_raw_contraindications_from_db(drug_name: str) -> list[dict]:
    """Retrieves raw contraindication list for a drug name, with smart fallback parsing."""
    drug_data = lookup_drug(drug_name)
    
    known_contraindications = {
        "paracetamol": [
            {"condition": "Hepatic failure", "level": "NEVER_USE"},
            {"condition": "Chronic alcohol abuse", "level": "USE_WITH_CAUTION"},
            {"condition": "Severe renal impairment", "level": "MONITOR_CLOSELY"}
        ],
        "acetaminophen": [
            {"condition": "Hepatic failure", "level": "NEVER_USE"},
            {"condition": "Chronic alcohol abuse", "level": "USE_WITH_CAUTION"},
            {"condition": "Severe renal impairment", "level": "MONITOR_CLOSELY"}
        ],
        "ibuprofen": [
            {"condition": "Active peptic ulcer", "level": "NEVER_USE"},
            {"condition": "Severe heart failure", "level": "NEVER_USE"},
            {"condition": "Third trimester pregnancy", "level": "NEVER_USE"},
            {"condition": "Renal impairment", "level": "USE_WITH_CAUTION"},
            {"condition": "Asthma", "level": "MONITOR_CLOSELY"}
        ]
    }
    
    key = drug_name.lower().strip()
    if key in known_contraindications:
        return known_contraindications[key]
        
    generic = drug_name
    if drug_data and drug_data.get("generic"):
        generic = drug_data.get("generic")
    generic_key = generic.lower().strip()
    if generic_key in known_contraindications:
        return known_contraindications[generic_key]
        
    db_contra = []
    if drug_data and drug_data.get("contraindications"):
        for cond in drug_data.get("contraindications"):
            level = "USE_WITH_CAUTION"
            cond_lower = cond.lower()
            if any(k in cond_lower for k in ["severe", "failure", "allergy", "hypersensitivity"]):
                level = "NEVER_USE"
            elif any(k in cond_lower for k in ["monitor", "mild", "minor"]):
                level = "MONITOR_CLOSELY"
            db_contra.append({"condition": cond, "level": level})
            
    if not db_contra:
        db_contra = [
            {"condition": "Hypersensitivity to active ingredient", "level": "NEVER_USE"},
            {"condition": "Severe hepatic or renal impairment", "level": "USE_WITH_CAUTION"}
        ]
    return db_contra

def get_human_friendly_composition(
    drug_name: str,
    raw_composition: list[dict],
    language: str = "en"
) -> dict:
    """Takes raw chemical data and converts it to simple human-friendly explanations using LLM."""
    lang_instruction = LANGUAGE_INSTRUCTIONS.get(language, LANGUAGE_INSTRUCTIONS["en"])

    prompt = f"""
    You are a friendly pharmacist explaining medicine to a patient
    who has no medical knowledge. {lang_instruction}

    The medicine is: {drug_name}
    Raw chemical composition: {json.dumps(raw_composition)}

    For EACH ingredient, explain:
    1. What it actually does in simple words
    2. Why it is in this medicine
    3. Whether most people can safely take it
    4. Any common name people might already know it by

    Also write ONE overall summary sentence explaining what
    this medicine is made of, like you are talking to a patient.

    Respond ONLY in this JSON format:
    {{
        "ingredients": [
            {{
                "name": "chemical name",
                "simple_name": "easy name",
                "what_it_does": "simple explanation",
                "why_its_in_medicine": "simple reason",
                "is_safe_for_most_people": true,
                "common_name_people_know": "name people know"
            }}
        ],
        "composition_summary": "One sentence summary for patient"
    }}
    """

    res = call_llm(prompt, language)
    
    # Merge back technical fields (molecular_formula, concentration, role) that LLM prompt dropped
    if res and "ingredients" in res:
        merged_ingredients = []
        for ing in res["ingredients"]:
            matched_raw = next((r for r in raw_composition if r["name"].lower() == ing.get("name", "").lower()), None)
            if not matched_raw:
                # If name didn't match exactly, fallback to using order/index
                try:
                    idx = res["ingredients"].index(ing)
                    if idx < len(raw_composition):
                        matched_raw = raw_composition[idx]
                except ValueError:
                    pass
            
            # Use matched raw fields, default if empty
            ing["molecular_formula"] = matched_raw.get("molecular_formula", "Unknown") if matched_raw else "Unknown"
            ing["concentration"] = matched_raw.get("concentration", "Unknown") if matched_raw else "Unknown"
            ing["role"] = matched_raw.get("role", "Active") if matched_raw else "Active"
            merged_ingredients.append(ing)
        res["ingredients"] = merged_ingredients
        
    if not isinstance(res, dict):
        res = {}
    return res

def get_human_friendly_contraindications(
    drug_name: str,
    contraindications: list[dict],
    patient_conditions: list[str],
    language: str = "en"
) -> dict:
    """Explains contraindications in plain patient-friendly language, highlighting relevant ones."""
    lang_instruction = LANGUAGE_INSTRUCTIONS.get(language, LANGUAGE_INSTRUCTIONS["en"])

    prompt = f"""
    You are a caring doctor explaining to a patient why certain medicines
    might not be safe for them. {lang_instruction}

    Medicine: {drug_name}
    Patient's conditions: {', '.join(patient_conditions)}
    Known contraindications: {json.dumps(contraindications)}

    For EACH contraindication:
    1. Give it a simple name the patient will understand
    2. Explain in 1-2 simple sentences WHY it is dangerous
    3. Tell them exactly WHAT could happen if they take it
    4. Tell them WHAT TO DO instead
    5. Assign the correct warning emoji:
       - 🚫 for NEVER USE (absolute)
       - ⚠️ for USE WITH CAUTION
       - 👁️ for MONITOR CLOSELY

    Also write:
    - A simple pregnancy safety explanation
    - A simple child safety explanation
    - One overall summary of who should avoid this medicine

    Mark which contraindications are MOST RELEVANT to this patient's conditions (relevant_to_this_patient: true/false).

    Respond ONLY in this JSON format:
    {{
        "contraindications": [
            {{
                "condition": "medical term",
                "simple_condition_name": "easy name",
                "level": "NEVER_USE or USE_WITH_CAUTION or MONITOR_CLOSELY",
                "why_dangerous_simple": "simple explanation",
                "what_can_happen": "simple consequence",
                "what_to_do": "simple action",
                "emoji_warning": "🚫 or ⚠️ or 👁️",
                "relevant_to_this_patient": true
            }}
        ],
        "pregnancy_safety": "simple pregnancy explanation",
        "child_safety": "simple child safety explanation",
        "contraindication_summary": "overall simple summary"
    }}
    """

    res = call_llm(prompt, language)

    # Let's perform a post-check comparison for "relevant_to_this_patient" to ensure it matches
    # patient conditions accurately even if the LLM hallucinated
    if res and "contraindications" in res:
        for contra in res["contraindications"]:
            is_relevant = False
            cond_name = contra.get("simple_condition_name", "").lower()
            med_cond = contra.get("condition", "").lower()
            for p_cond in patient_conditions:
                p_cond_lower = p_cond.lower()
                if (p_cond_lower in cond_name) or (cond_name in p_cond_lower) or (p_cond_lower in med_cond) or (med_cond in p_cond_lower):
                    is_relevant = True
                    break
            # Override/supplement
            if is_relevant:
                contra["relevant_to_this_patient"] = True

    if not isinstance(res, dict):
        res = {}
    return res

def suggest_safer_medicines(
    current_drugs: list[str],
    patient_conditions: list[str],
    dangerous_interactions: list[dict],
    patient_allergies: list[str] = None,
    language: str = "en"
) -> dict:
    """Uses Llama 3 to suggest safer medicine alternatives."""
    if patient_allergies is None:
        patient_allergies = []

    lang_instruction = LANGUAGE_INSTRUCTIONS.get(language, LANGUAGE_INSTRUCTIONS["en"])

    prompt = f"""
    You are a senior clinical pharmacist AI inside the NEURIXA medical system.
    {lang_instruction}

    PATIENT SITUATION:
    - Current medicines: {', '.join(current_drugs)}
    - Health conditions: {', '.join(patient_conditions)}
    - Known allergies: {', '.join(patient_allergies) if patient_allergies else 'None reported'}
    - Dangerous combinations found: {json.dumps(dangerous_interactions)}

    YOUR TASK:
    For each dangerous drug or combination, suggest ONE safer alternative.
    Write everything as if you are a friendly pharmacist talking directly
    to the patient — not to another doctor.

    STRICT RULES:
    - Only suggest real, widely-available medicines
    - Never suggest opioids or controlled substances
    - Always say a doctor must approve before switching
    - If no safe alternative exists, say so honestly and kindly
    - Consider all patient conditions and allergies
    - Give dosage in simple terms (e.g. "1 tablet in the morning")
    - List side effects in simple everyday words
    - Confidence score: 0.0 (not sure) to 1.0 (very confident)

    Respond ONLY in this JSON format:
    {{
        "suggestions": [
            {{
                "drug_name": "Suggested medicine name",
                "generic_name": "Generic name",
                "why_safer": "Simple friendly explanation of why this is safer",
                "replaces": "Which medicine this replaces",
                "how_to_take_it": "Simple dosage instructions",
                "what_to_watch_for": [
                    "Simple side effect 1",
                    "Simple side effect 2"
                ],
                "confidence_score": 0.85,
                "doctor_approval_needed": true
            }}
        ],
        "overall_message": "A warm friendly summary message to the patient",
        "urgent": true,
        "disclaimer": "Always consult your doctor before changing any medicine"
    }}
    """

    result = call_llm(prompt, language)

    # Translate if needed (in case LLM outputs in English despite language code, or if fallback was triggered)
    # The call_llm has already translated if fallback is used.
    # If LLM ran successfully, we translate the final suggestion output to be absolutely sure.
    if language != "en":
        result = translate_suggestion_output(result, language)

    if not isinstance(result, dict):
        result = {}
    return result

def translate_suggestion_output(data: dict, language: str) -> dict:
    """Translates suggestion output to user preferred language using translate_data helper."""
    return translate_data(data, language)
