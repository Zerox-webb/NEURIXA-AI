from schemas.neurixa_schemas import DrugProfile
from utils.drug_db import lookup_drug

def identify_drug(drug_name: str) -> DrugProfile:
    """
    Stage 5: Medicine Detection Service.
    Queries local drug DB loaded from drugs.com CSV dataset.
    """
    drug_data = lookup_drug(drug_name)
    
    if drug_data:
        return DrugProfile(
            name=drug_name,
            generic=drug_data.get("generic"),
            category=drug_data.get("category"),
            composition=drug_data.get("composition", []),
            dosage=drug_data.get("dosage"),
            contraindications=drug_data.get("contraindications", []),
            purpose=drug_data.get("purpose"),
            is_veterinary=drug_data.get("is_veterinary", False)
        )
    else:
        return DrugProfile(
            name=drug_name,
            generic="Unknown",
            category="Unknown"
        )
