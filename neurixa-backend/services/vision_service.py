import pickle
import numpy as np
from pathlib import Path
from PIL import Image
from schemas.neurixa_schemas import ScanAnalysis

MODEL_DIR = Path(__file__).parent.parent / "ml/vision"

with open(MODEL_DIR / "models/vision_model.pkl", "rb") as f:
    vision_model = pickle.load(f)
with open(MODEL_DIR / "models/class_labels.pkl", "rb") as f:
    class_labels = pickle.load(f)

def analyze_scan(image_path: str) -> dict:
    """
    Direct model inference on raw image file.
    """
    img = Image.open(image_path).convert("L").resize((128, 128))
    X = np.array(img).flatten().reshape(1, -1)
    pred = vision_model.predict(X)
    proba = vision_model.predict_proba(X)[0].max()
    label = class_labels[pred[0]]
    return {
        "finding": label,
        "confidence": round(float(proba), 4),
        "severity": "HIGH" if proba > 0.8 else "MEDIUM"
    }

def analyze_medical_image(image_path: str) -> ScanAnalysis:
    """
    Uses the trained Random Forest model to perform scan classification.
    """
    res = analyze_scan(image_path)
    finding = res["finding"]
    confidence = res["confidence"]
    
    # Determine scan type
    scan_type = "MRI Scan" if "tumor" in finding.lower() else "Chest X-Ray"
    
    return ScanAnalysis(
        scan_type=scan_type,
        findings=[finding],
        confidence=confidence
    )
