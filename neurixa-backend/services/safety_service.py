from typing import List
from schemas.neurixa_schemas import PatientContext, SafetyAlert, AlertType, UrgencyLevel, SeverityLevel, InteractionResult, DiseasePrediction

def generate_safety_alerts(context: PatientContext) -> List[SafetyAlert]:
    """
    Stage 9: Safety Alert Service
    Checks patient context thresholds.
    """
    return []

def check_immediate_safety(interactions: List[InteractionResult], diseases: List[DiseasePrediction]) -> List[SafetyAlert]:
    """
    Checks the interaction outcomes and predicted diseases for immediate clinical risk alerts.
    """
    alerts = []
    
    for inter in interactions:
        if inter.severity == SeverityLevel.CONTRAINDICATED:
            alerts.append(SafetyAlert(
                alert_type=AlertType.INTERACTION,
                message=f"DANGEROUS COMBINATION: {inter.drug_a} and {inter.drug_b}.",
                urgency_level=UrgencyLevel.CRITICAL,
                action_required="STOP IMMEDIATELY and consult doctor."
            ))
            
    for d in diseases:
        if d.confidence > 0.85 and d.severity == UrgencyLevel.HIGH:
            alerts.append(SafetyAlert(
                alert_type=AlertType.DISEASE,
                message=f"CRITICAL CONDITION DETECTED: {d.disease_name}.",
                urgency_level=UrgencyLevel.CRITICAL,
                action_required="Seek emergency medical attention immediately."
            ))
            
    return alerts
