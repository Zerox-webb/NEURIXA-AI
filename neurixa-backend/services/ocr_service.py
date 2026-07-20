import easyocr
import spacy
from typing import Dict, Any, List
from utils.ocr_utils import preprocess_image_for_ocr

# Initialize EasyOCR reader once (lazy loading pattern)
reader = None

# Initialize spaCy model (using generic small model here, but ideally en_core_sci_lg)
nlp = None

def get_ocr_reader():
    global reader
    if reader is None:
        reader = easyocr.Reader(['en']) # Load English model
    return reader

def get_spacy_model():
    global nlp
    if nlp is None:
        try:
            nlp = spacy.load("en_core_sci_lg")
        except:
            try:
                nlp = spacy.load("en_core_web_sm")
            except:
                import spacy.cli
                spacy.cli.download("en_core_web_sm")
                nlp = spacy.load("en_core_web_sm")
    return nlp

def extract_text_from_image(image_path: str) -> str:
    """
    Use EasyOCR to extract raw text.
    """
    processed_img = preprocess_image_for_ocr(image_path)
    r = get_ocr_reader()
    results = r.readtext(processed_img, detail=0)
    return " ".join(results)

def nlp_extract_entities(text: str) -> Dict[str, List[str]]:
    """
    Use spaCy to extract biomedical entities like drugs and lab values.
    """
    model = get_spacy_model()
    doc = model(text)
    
    drugs = []
    diagnoses = []
    
    for ent in doc.ents:
        if ent.label_ in ["CHEMICAL", "DRUG", "PRODUCT", "ORG"]:
            drugs.append(ent.text)
        elif ent.label_ in ["DISEASE", "CONDITION"]:
            diagnoses.append(ent.text)
            
    return {
        "drugs": list(set(drugs)),
        "diagnoses": list(set(diagnoses))
    }

def process_file_ocr(file_path: str) -> Dict[str, Any]:
    """
    Stage 2 & 3: OCR & Image Processing Service + Data Processing
    """
    raw_text = extract_text_from_image(file_path)
    clean_text = raw_text.replace("\n", " ").strip()
    entities = nlp_extract_entities(clean_text)
    
    return {
        "extracted_text": clean_text,
        "detected_drugs": entities.get("drugs", []),
        "diagnoses": entities.get("diagnoses", []),
        "image_path": file_path
    }
