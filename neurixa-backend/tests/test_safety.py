import pytest
from services.safety_service import check_immediate_safety
from schemas.neurixa_schemas import InteractionResult, SeverityLevel, DiseasePrediction, UrgencyLevel, AlertType

def test_safety_contraindicated_interaction():
    interactions = [
        InteractionResult(
            drug_a="A", drug_b="B", mechanism="Test", effect="Test", 
            severity=SeverityLevel.CONTRAINDICATED, recommendation="Test"
        )
    ]
    alerts = check_immediate_safety(interactions, [])
    assert len(alerts) == 1
    assert alerts[0].alert_type == AlertType.INTERACTION
    assert alerts[0].urgency_level == UrgencyLevel.CRITICAL

def test_safety_critical_disease():
    diseases = [
        DiseasePrediction(disease_name="Heart Attack", confidence=0.9, severity=UrgencyLevel.HIGH)
    ]
    alerts = check_immediate_safety([], diseases)
    assert len(alerts) == 1
    assert alerts[0].alert_type == AlertType.DISEASE
    assert alerts[0].urgency_level == UrgencyLevel.CRITICAL

def test_safety_no_alerts():
    diseases = [
        DiseasePrediction(disease_name="Cold", confidence=0.9, severity=UrgencyLevel.LOW)
    ]
    interactions = [
        InteractionResult(
            drug_a="A", drug_b="B", mechanism="Test", effect="Test", 
            severity=SeverityLevel.MILD, recommendation="Test"
        )
    ]
    alerts = check_immediate_safety(interactions, diseases)
    assert len(alerts) == 0
