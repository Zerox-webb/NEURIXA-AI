import os
import csv
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, accuracy_score
import joblib

def train_symptom_classifier(
    dataset_path: str = "./Datasets/Symptom-to-Disease NLP Dataset   /Symptom2Disease.csv",
    output_dir: str = "./models"
):
    """
    Supervised Machine Learning Training Script.
    Loads Symptom2Disease narrative CSV, trains a TF-IDF + Logistic Regression multi-class model,
    and serializes the joblib weights to the target directory.
    """
    print(f"=== Starting Machine Learning Training Pipeline ===")
    print(f"Ingesting narrative symptom corpus from: {dataset_path}")
    
    if not os.path.exists(dataset_path):
        raise FileNotFoundError(f"CRITICAL ERROR: Training corpus not found at {dataset_path}")
        
    X_texts = []
    y_labels = []
    
    # 1. Parse CSV rows
    try:
        with open(dataset_path, 'r', encoding='utf-8', errors='ignore') as f:
            reader = csv.DictReader(f)
            for row in reader:
                text = row.get("text", "").strip()
                label = row.get("label", "").strip()
                if text and label:
                    X_texts.append(text)
                    y_labels.append(label)
    except Exception as e:
        raise IOError(f"Failed to read symptom dataset: {e}")
        
    print(f"Total labeled training specimens loaded: {len(X_texts)}")
    unique_labels = sorted(list(set(y_labels)))
    print(f"Unique disease categories detected: {len(unique_labels)} classes.")
    
    # 2. Perform train/test validation split
    X_train, X_test, y_train, y_test = train_test_split(
        X_texts, y_labels, test_size=0.15, random_state=42, stratify=y_labels
    )
    print(f"Training split: {len(X_train)} samples. Validation split: {len(X_test)} samples.")
    
    # 3. Fit TF-IDF Vectorizer
    print("Vectorizing text using TF-IDF n-grams (ngram_range=(1,2))...")
    vectorizer = TfidfVectorizer(
        max_features=3000, 
        stop_words='english', 
        ngram_range=(1, 2),
        sublinear_tf=True
    )
    X_train_vec = vectorizer.fit_transform(X_train)
    X_test_vec = vectorizer.transform(X_test)
    
    # 4. Fit Logistic Regression Classifier
    print("Fitting Logistic Regression classifier with balanced class weights...")
    model = LogisticRegression(
        C=1.5,
        max_iter=1000,
        class_weight='balanced',
        random_state=42
    )
    model.fit(X_train_vec, y_train)
    
    # 5. Evaluate accuracy metrics
    y_pred = model.predict(X_test_vec)
    accuracy = accuracy_score(y_test, y_pred)
    print(f"\nTraining Successful! Validation Accuracy: {accuracy * 100:.2f}%")
    print("\nDetailed Classification Evaluation:")
    print(classification_report(y_test, y_pred))
    
    # 6. Serialize and save weights
    os.makedirs(output_dir, exist_ok=True)
    model_path = os.path.join(output_dir, "disease_model.joblib")
    vectorizer_path = os.path.join(output_dir, "vectorizer.joblib")
    
    print(f"Saving serialized model pipeline weights to: {output_dir}...")
    joblib.dump(model, model_path)
    joblib.dump(vectorizer, vectorizer_path)
    print(f"SUCCESS: Machine learning weights written successfully.")
    print("=== Training Pipeline Complete ===")

if __name__ == "__main__":
    train_symptom_classifier()
