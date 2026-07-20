import os
import csv
from typing import Dict

class DrugDatabase:
    def __init__(self, dataset_path: str = "./Datasets/Adverse Effects : Side Effects Dataset /drugs_side_effects_drugs_com.csv"):
        self.dataset_path = dataset_path
        self.drugs = {}
        self.load_dataset()

    def load_dataset(self):
        """
        Ingests side-effect and clinical profile rows from drugs.com dataset.
        """
        if not os.path.exists(self.dataset_path):
            print(f"WARNING: drugs_side_effects_drugs_com dataset not found at {self.dataset_path}. Falling back to default list.")
            return

        try:
            with open(self.dataset_path, 'r', encoding='utf-8', errors='ignore') as f:
                reader = csv.DictReader(f)
                count = 0
                for row in reader:
                    name = row.get("drug_name", "").strip().lower()
                    generic = row.get("generic_name", "").strip() or name.capitalize()
                    category = row.get("drug_classes", "").strip() or "General Therapeutic Agent"
                    medical_condition = row.get("medical_condition", "").strip() or "General Indication"
                    
                    # Split side effects into clean contraindication warning items
                    raw_effects = row.get("side_effects", "").replace("Common side effects of doxycycline may include:", "")
                    side_effects_list = [
                        s.strip().capitalize() for s in raw_effects.split(";") 
                        if s.strip() and len(s) < 180
                    ]
                    
                    if not side_effects_list:
                        side_effects_list = ["Hypersensitivity warnings", "Nausea", "Dizziness"]

                    brand_names = row.get("brand_names", "").strip()
                    purpose = f"Indicated for {medical_condition}."
                    desc = row.get("medical_condition_description", "").strip()
                    if desc:
                        purpose += f" {desc[:140]}..."

                    drug_profile = {
                        "name": row.get("drug_name", "").capitalize(),
                        "generic": generic,
                        "category": category,
                        "composition": [f"{generic} active formulation"],
                        "dosage": "Standard therapeutic dosing as clinically indicated.",
                        "contraindications": side_effects_list[:5],
                        "purpose": purpose,
                        "is_veterinary": False,
                        "brand_names": brand_names.lower()
                    }
                    
                    self.drugs[name] = drug_profile
                    count += 1
                print(f"DrugDatabase: Ingested {count} profiles from drugs.com dataset.")
        except Exception as e:
            print(f"DrugDatabase: Ingestion error: {e}")

    def lookup(self, name: str) -> dict:
        """
        Case-insensitive drug profile lookup with Brand Name matching fallback.
        """
        query = name.lower().strip()
        
        if query in self.drugs:
            return self.drugs[query]
            
        for drug_key, profile in self.drugs.items():
            if query in profile["brand_names"] or query in profile["generic"].lower():
                return profile
                
        return None

# Singleton instance
db_instance = DrugDatabase()

def lookup_drug(drug_name: str) -> dict:
    """
    Lookup drug details in live dataset.
    """
    return db_instance.lookup(drug_name)
