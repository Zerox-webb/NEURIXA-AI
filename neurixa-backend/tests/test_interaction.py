import pytest
from services.interaction_service import analyze_interactions
from schemas.neurixa_schemas import DrugProfile, SeverityLevel

def test_analyze_interactions_contraindicated():
    drugs = [
        DrugProfile(name="Aspirin"),
        DrugProfile(name="Warfarin")
    ]
    results = analyze_interactions(drugs)
    assert len(results) == 1
    assert results[0].severity == SeverityLevel.CONTRAINDICATED
    assert "bleeding" in results[0].effect.lower()

def test_analyze_interactions_moderate():
    drugs = [
        DrugProfile(name="Aspirin"),
        DrugProfile(name="Ibuprofen")
    ]
    results = analyze_interactions(drugs)
    assert len(results) == 1
    assert results[0].severity == SeverityLevel.MODERATE

def test_no_interactions():
    drugs = [
        DrugProfile(name="Aspirin"),
        DrugProfile(name="Vitamin C")
    ]
    results = analyze_interactions(drugs)
    assert len(results) == 0
