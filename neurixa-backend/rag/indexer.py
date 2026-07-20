import os
import csv
from langchain.docstore.document import Document
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_community.vectorstores import FAISS

def build_index(datasets_dir: str = "./Datasets", index_path: str = "./knowledge_base/faiss_index"):
    """
    Ingests provided medical datasets, converts rows to rich semantic documents,
    builds a comprehensive FAISS vector store, and persists it.
    """
    print(f"Initializing clinical data ingestion from directory: {datasets_dir}")
    documents = []

    # 1. Ingest Diseases_Symptoms.csv
    diseases_symptoms_path = os.path.join(datasets_dir, "Symptom-to-Disease NLP Dataset   ", "Diseases_Symptoms.csv")
    if os.path.exists(diseases_symptoms_path):
        print(f"Loading {diseases_symptoms_path}...")
        try:
            with open(diseases_symptoms_path, 'r', encoding='utf-8', errors='ignore') as f:
                reader = csv.DictReader(f)
                count = 0
                for row in reader:
                    text = (
                        f"Disease Clinical Profile: {row.get('Name')}\n"
                        f"Symptoms Checklist: {row.get('Symptoms')}\n"
                        f"Standard Treatments: {row.get('Treatments')}"
                    )
                    documents.append(Document(page_content=text, metadata={"source": "Diseases_Symptoms.csv", "disease": row.get("Name")}))
                    count += 1
                print(f"Ingested {count} disease profiles.")
        except Exception as e:
            print(f"Failed parsing Diseases_Symptoms.csv: {e}")

    # 2. Ingest Symptom2Disease.csv
    symptom2disease_path = os.path.join(datasets_dir, "Symptom-to-Disease NLP Dataset   ", "Symptom2Disease.csv")
    if os.path.exists(symptom2disease_path):
        print(f"Loading {symptom2disease_path}...")
        try:
            with open(symptom2disease_path, 'r', encoding='utf-8', errors='ignore') as f:
                reader = csv.DictReader(f)
                count = 0
                for row in reader:
                    text = (
                        f"Patient Presentation Case Study\n"
                        f"Target Diagnosis: {row.get('label')}\n"
                        f"Symptom Narrative Description: {row.get('text')}"
                    )
                    documents.append(Document(page_content=text, metadata={"source": "Symptom2Disease.csv", "disease": row.get("label")}))
                    count += 1
                print(f"Ingested {count} symptom narratives.")
        except Exception as e:
            print(f"Failed parsing Symptom2Disease.csv: {e}")

    # 3. Ingest drugs_side_effects_drugs_com.csv
    side_effects_path = os.path.join(datasets_dir, "Adverse Effects : Side Effects Dataset ", "drugs_side_effects_drugs_com.csv")
    if os.path.exists(side_effects_path):
        print(f"Loading {side_effects_path}...")
        try:
            with open(side_effects_path, 'r', encoding='utf-8', errors='ignore') as f:
                reader = csv.DictReader(f)
                count = 0
                for row in reader:
                    # Ingest top 800 products to keep embedding footprint light and performant
                    if count >= 800:
                        break
                    text = (
                        f"Drug Formulation: {row.get('drug_name')}\n"
                        f"Generic Name: {row.get('generic_name')}\n"
                        f"Drug Classes: {row.get('drug_classes')}\n"
                        f"Primary Medical Indication: {row.get('medical_condition')}\n"
                        f"Contraindications & Side Effects Profile: {row.get('side_effects')}\n"
                        f"Alcohol Warning: {row.get('alcohol')}\n"
                        f"Brand Equivalents: {row.get('brand_names')}"
                    )
                    documents.append(Document(page_content=text, metadata={"source": "drugs_side_effects_drugs_com.csv", "drug": row.get("drug_name")}))
                    count += 1
                print(f"Ingested {count} side effect profiles.")
        except Exception as e:
            print(f"Failed parsing side effects: {e}")

    # 4. Ingest db_drug_interactions.csv
    interactions_path = os.path.join(datasets_dir, "Drug Interaction Dataset", "db_drug_interactions.csv")
    if os.path.exists(interactions_path):
        print(f"Loading {interactions_path}...")
        try:
            with open(interactions_path, 'r', encoding='utf-8', errors='ignore') as f:
                reader = csv.DictReader(f)
                count = 0
                for row in reader:
                    # Ingest top 1500 drug interaction pairs for stable, fast semantic indexing
                    if count >= 1500:
                        break
                    text = (
                        f"Drug Conflict: {row.get('Drug 1')} combined with {row.get('Drug 2')}\n"
                        f"Interaction Risk Vector: {row.get('Interaction Description')}"
                    )
                    documents.append(Document(page_content=text, metadata={"source": "db_drug_interactions.csv", "drug1": row.get("Drug 1"), "drug2": row.get("Drug 2")}))
                    count += 1
                print(f"Ingested {count} interaction pairs.")
        except Exception as e:
            print(f"Failed parsing drug interactions: {e}")

    # 5. Ingest ai-medical-chatbot.csv (High-quality chat log sample)
    chatbot_path = os.path.join(datasets_dir, "Medical Chatbot : RAG Dataset", "ai-medical-chatbot.csv")
    if os.path.exists(chatbot_path):
        print(f"Loading {chatbot_path}...")
        try:
            with open(chatbot_path, 'r', encoding='utf-8', errors='ignore') as f:
                reader = csv.DictReader(f)
                count = 0
                for row in reader:
                    if count >= 1000: # Index 1000 premium QA exchanges for dense conversational advice
                        break
                    text = (
                        f"Clinical Consultation Scenario: {row.get('Description')}\n"
                        f"Patient Query: {row.get('Patient')}\n"
                        f"Physician Clinical Verdict: {row.get('Doctor')}"
                    )
                    documents.append(Document(page_content=text, metadata={"source": "ai-medical-chatbot.csv"}))
                    count += 1
                print(f"Ingested {count} chatbot consultations.")
        except Exception as e:
            print(f"Failed parsing ai-medical-chatbot.csv: {e}")

    if not documents:
        print("No documents were loaded. Please verify dataset folder structure.")
        return

    print(f"Total documents prepared for vectorization: {len(documents)}")
    print("Initializing HuggingFace Embeddings model: all-MiniLM-L6-v2...")
    embeddings = HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")

    print("Building high-performance FAISS semantic index database...")
    db = FAISS.from_documents(documents, embeddings)

    os.makedirs(os.path.dirname(index_path), exist_ok=True)
    db.save_local(index_path)
    print(f"SUCCESS: Unified FAISS semantic RAG index compiled and saved to {index_path}")

if __name__ == "__main__":
    build_index()
