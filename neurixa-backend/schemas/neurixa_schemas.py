from pydantic import BaseModel, Field
from typing import List, Optional, Any, Dict
from enum import Enum
from datetime import datetime

# --- ENUMS ---
class SeverityLevel(str, Enum):
    NONE = "NONE"
    MILD = "MILD"
    MODERATE = "MODERATE"
    SEVERE = "SEVERE"
    CONTRAINDICATED = "CONTRAINDICATED"

class AlertType(str, Enum):
    INTERACTION = "INTERACTION"
    DISEASE = "DISEASE"
    DOSAGE = "DOSAGE"
    OTHER = "OTHER"

class UrgencyLevel(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"

# --- INPUT MODELS ---
class UserInput(BaseModel):
    symptoms: List[str]

class DrugInput(BaseModel):
    names: List[str]

# --- DOMAIN MODELS ---
class DrugProfile(BaseModel):
    name: str
    generic: Optional[str] = None
    category: Optional[str] = None
    composition: List[str] = []
    dosage: Optional[str] = None
    contraindications: List[str] = []
    purpose: Optional[str] = None
    is_veterinary: bool = False

class InteractionResult(BaseModel):
    drug_a: str
    drug_b: str
    mechanism: str
    effect: str
    severity: SeverityLevel
    recommendation: str

class DiseasePrediction(BaseModel):
    disease_name: str
    confidence: float
    severity: UrgencyLevel

class ScanAnalysis(BaseModel):
    scan_type: str
    findings: List[str]
    confidence: float

class AdverseEffect(BaseModel):
    drug_name: str
    effects: List[str]

class SafetyAlert(BaseModel):
    alert_type: AlertType
    message: str
    urgency_level: UrgencyLevel
    action_required: str

class Disclaimer(BaseModel):
    is_ai_only: bool = True
    requires_doctor: bool = True
    emergency_number: str = "112"
    text: str = "This output is AI-generated and for informational purposes only. Consult a qualified healthcare professional."

class PatientContext(BaseModel):
    session_id: str
    symptoms: List[str] = []
    drugs: List[DrugProfile] = []
    lab_values: Dict[str, Any] = {}
    demographics: Dict[str, Any] = {}

# --- OUTPUT MODELS ---
class FinalOutput(BaseModel):
    session_id: str
    disease_predictions: List[DiseasePrediction] = []
    medicine_details: List[DrugProfile] = []
    drug_interactions: List[InteractionResult] = []
    adverse_effects: List[AdverseEffect] = []
    side_effects: List[str] = []
    prevention_tips: List[str] = []
    llm_recommendations: str = ""
    safety_alerts: List[SafetyAlert] = []
    dosage_info: str = ""
    disclaimer: Disclaimer = Disclaimer()
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    scan_details: Optional[ScanAnalysis] = None

class TranslatedOutput(BaseModel):
    original_output: FinalOutput
    translated_output: FinalOutput
    language: str

# --- ADVANCED DRUG SCHEMAS ---
class ChemicalIngredient(BaseModel):
    # Technical info (for database)
    name: str                        # "Paracetamol"
    molecular_formula: str           # "C8H9NO2"
    concentration: str               # "500mg per tablet"
    role: str                        # "Active" or "Inactive"

    # Human-friendly info (LLM generated)
    simple_name: str                 # "Pain reliever chemical"
    what_it_does: str                # "This ingredient stops pain signals in your brain"
    why_its_in_medicine: str         # "It's the main ingredient that treats your fever and pain"
    is_safe_for_most_people: bool
    common_name_people_know: str     # "Acetaminophen (same as Tylenol)"

class ContraindicationLevel(str, Enum):
    NEVER_USE = "NEVER_USE"          # Absolute contraindication
    USE_WITH_CAUTION = "USE_WITH_CAUTION"
    MONITOR_CLOSELY = "MONITOR_CLOSELY"

class Contraindication(BaseModel):
    condition: str                   # Medical term: "Hepatic failure"
    level: ContraindicationLevel

    # Human-friendly fields
    simple_condition_name: str       # "Liver disease"
    why_dangerous_simple: str        # "Your liver can't break down this medicine safely..."
    what_can_happen: str             # "It can cause liver damage..."
    what_to_do: str                  # "Tell your doctor..."
    emoji_warning: str               # "🚫" / "⚠️" / "👁️"
    relevant_to_this_patient: Optional[bool] = False

class SuggestedAlternative(BaseModel):
    drug_name: str
    generic_name: str
    why_safer: str                   # Human friendly explanation
    replaces: str                    # Which drug it replaces
    how_to_take: str                 # "Take 1 tablet..."
    what_to_watch_for: List[str]     # ["Mild stomach upset", "Drowsiness"]
    confidence_score: float
    doctor_approval_needed: bool

class MedicationProfile(BaseModel):
    # Basic Info
    brand_name: str
    generic_name: str
    drug_class: str
    what_this_medicine_does: str     # Human friendly summary
    when_doctors_prescribe_it: str   # "Doctors usually give this for fever..."
    how_to_take_it: str
    standard_dosage: str
    max_daily_dose: str
    is_veterinary: bool

    # Chemical Composition
    chemical_composition: List[ChemicalIngredient]
    composition_summary: str         # "This medicine has 1 main pain-relieving chemical..."

    # Contraindications
    contraindications: List[Contraindication]
    contraindication_summary: str    # "Avoid this medicine if you have liver problems..."
    pregnancy_safety: str            # Plain text
    child_safety: str                # Plain text

    # LLM Suggestions
    safer_alternatives: List[SuggestedAlternative]
    suggestion_reason: str           # Why alternatives were suggested
    disclaimer: str

