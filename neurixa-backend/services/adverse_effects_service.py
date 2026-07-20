import json
import requests
from config.settings import settings
from services.medication_llm_service import translate_data

OLLAMA_URL = f"{settings.OLLAMA_BASE_URL}/api/generate"
MODEL = settings.OLLAMA_MODEL

def get_adverse_effects(
    drug_name: str,
    patient_conditions: list[str],
    patient_age: int,
    language: str = "en"
) -> dict:
    prompt = f"""
    You are Dr. NEURIXA. A patient wants to know about adverse effects
    of {drug_name}.

    Patient conditions: {', '.join(patient_conditions) if patient_conditions else 'None'}
    Patient age: {patient_age}

    Explain ALL adverse effects in simple, human-friendly language.
    Group them by how common they are.
    For each effect explain what it feels like in everyday words.
    Highlight which effects are dangerous and need immediate attention.

    Respond ONLY in JSON:
    {{
        "summary": "Simple one paragraph summary for patient",
        "common_effects": [
            {{
                "effect": "Nausea",
                "simple_description": "Feeling like you want to vomit",
                "how_common": "1 in 10 people",
                "what_to_do": "Take with food to reduce this",
                "severity": "mild"
            }}
        ],
        "rare_but_serious": [
            {{
                "effect": "Severe allergic reaction",
                "simple_description": "Swelling, rash or trouble breathing",
                "warning_signs": ["rash", "difficulty swallowing", "breathlessness"],
                "action": "Stop taking and see doctor immediately",
                "severity": "high"
            }}
        ],
        "specific_to_this_patient": [
            {{
                "effect": "Increased risk warning",
                "reason": "Why this patient is at higher risk",
                "severity": "high"
            }}
        ],
        "disclaimer": "This information is AI-generated and not medical advice."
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
        print(f"Ollama call failed in adverse_effects_service: {e}. Using offline simulation...")
        
        dn = drug_name.lower().strip()
        if dn in ["paracetamol", "acetaminophen"]:
            fallback = {
                "summary": "Paracetamol is generally very safe when taken at the recommended dose, but excessive doses can be toxic.",
                "common_effects": [
                    {
                        "effect": "Mild nausea",
                        "simple_description": "A slight feeling of stomach upset or wanting to throw up.",
                        "how_common": "Less than 1 in 100 people",
                        "what_to_do": "Try taking the tablet with a light meal or glass of milk.",
                        "severity": "mild"
                    },
                    {
                        "effect": "Sleepiness",
                        "simple_description": "Feeling slightly drowsy or tired.",
                        "how_common": "Rare",
                        "what_to_do": "Avoid driving if you feel sleepy.",
                        "severity": "mild"
                    }
                ],
                "rare_but_serious": [
                    {
                        "effect": "Liver damage",
                        "simple_description": "Severe swelling and damage to liver cells.",
                        "warning_signs": ["Yellowing of skin or eyes", "Severe dark urine", "Upper right stomach pain"],
                        "action": "Stop taking the medicine and seek emergency medical care immediately.",
                        "severity": "high"
                    }
                ],
                "specific_to_this_patient": [],
                "disclaimer": "⚕️ This is a general guide. Always consult a healthcare provider."
            }
        elif dn in ["ibuprofen", "advil", "motrin"]:
            fallback = {
                "summary": "Ibuprofen is an anti-inflammatory drug that can sometimes cause stomach irritation, especially if taken on an empty stomach.",
                "common_effects": [
                    {
                        "effect": "Stomach irritation or heartburn",
                        "simple_description": "A burning sensation in your chest or upper stomach.",
                        "how_common": "1 in 10 people",
                        "what_to_do": "Always take ibuprofen with food or milk to protect your stomach.",
                        "severity": "mild"
                    }
                ],
                "rare_but_serious": [
                    {
                        "effect": "Stomach bleeding or ulcers",
                        "simple_description": "Sores in the lining of your stomach that can bleed.",
                        "warning_signs": ["Black, tarry stools", "Vomiting blood", "Severe sharp stomach pain"],
                        "action": "Stop taking immediately and see a doctor right away.",
                        "severity": "high"
                    }
                ],
                "specific_to_this_patient": [],
                "disclaimer": "⚕️ This is a general guide. Always consult a healthcare provider."
            }
        else:
            fallback = {
                "summary": f"Adverse effects overview for {drug_name}. Monitor your response closely.",
                "common_effects": [
                    {
                        "effect": "Mild stomach upset",
                        "simple_description": "A slight stomach ache or nausea.",
                        "how_common": "Common",
                        "what_to_do": "Take with water or food.",
                        "severity": "mild"
                    }
                ],
                "rare_but_serious": [
                    {
                        "effect": "Allergic reaction",
                        "simple_description": "Itchy skin rash, hives, swelling of face or throat.",
                        "warning_signs": ["Difficulty breathing", "Swollen lips or tongue"],
                        "action": "Seek emergency medical help immediately.",
                        "severity": "high"
                    }
                ],
                "specific_to_this_patient": [],
                "disclaimer": "⚕️ This is a general guide. Always consult a healthcare provider."
            }
            
        if patient_conditions:
            for cond in patient_conditions:
                cond_l = cond.lower()
                if "liver" in cond_l or "hepatic" in cond_l:
                    fallback["specific_to_this_patient"].append({
                        "effect": "Increased hepatic load",
                        "reason": f"Since you have {cond}, your liver might process medicines slower, raising toxicity risks.",
                        "severity": "high"
                    })
                if "kidney" in cond_l or "renal" in cond_l:
                    fallback["specific_to_this_patient"].append({
                        "effect": "Decreased drug clearance",
                        "reason": f"Your kidney clearance ({cond}) might prolong the action of {drug_name} in your body.",
                        "severity": "high"
                    })
                if "ulcer" in cond_l or "stomach" in cond_l or "gerd" in cond_l:
                    fallback["specific_to_this_patient"].append({
                        "effect": "Gastric mucosal irritation",
                        "reason": f"Your history of {cond} increases the risk of stomach irritation or bleeding.",
                        "severity": "high"
                    })
                    
        return translate_data(fallback, language)
