export type SeverityLevel = "NONE" | "MILD" | "MODERATE" | "SEVERE" | "CONTRAINDICATED";
export type UrgencyLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type AlertType = "INTERACTION" | "DISEASE" | "DOSAGE" | "OTHER";

export interface DrugProfile {
  name: string;
  generic?: string;
  category?: string;
  composition: string[];
  dosage?: string;
  contraindications: string[];
  purpose?: string;
  is_veterinary: boolean;
}

export interface InteractionResult {
  drug_a: string;
  drug_b: string;
  mechanism: string;
  effect: string;
  severity: SeverityLevel;
  recommendation: string;
}

export interface DiseasePrediction {
  disease_name: string;
  confidence: number;
  severity: UrgencyLevel;
}

export interface SafetyAlert {
  alert_type: AlertType;
  message: string;
  urgency_level: UrgencyLevel;
  action_required: string;
}

export interface AdverseEffect {
  drug_name: string;
  effects: string[];
}

export interface Disclaimer {
  is_ai_only: boolean;
  requires_doctor: boolean;
  emergency_number: string;
  text: string;
}

export interface FinalOutput {
  session_id: string;
  disease_predictions: DiseasePrediction[];
  medicine_details: DrugProfile[];
  drug_interactions: InteractionResult[];
  adverse_effects: AdverseEffect[];
  side_effects: string[];
  prevention_tips: string[];
  llm_recommendations: string;
  safety_alerts: SafetyAlert[];
  dosage_info: string;
  disclaimer: {
    is_ai_only: boolean;
    requires_doctor: boolean;
    emergency_number: string;
    text: string;
  };
  timestamp: string;
  scan_details?: {
    scan_type: string;
    findings: string[];
    confidence: number;
  };
}

export interface TranslatedOutput {
  original_output: FinalOutput;
  translated_output: FinalOutput;
  language: string;
}
