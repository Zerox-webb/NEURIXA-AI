import os
import pickle
from pathlib import Path
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.svm import SVC
from sklearn.metrics import accuracy_score, classification_report

def train_improved_classifier(
    data_dir: str = "./ml/disease/data/processed",
    output_dir: str = "./ml/disease/models"
):
    print("=== Starting Improved Disease Classifier Training ===")
    
    data_path = Path(data_dir)
    output_path = Path(output_dir)
    
    # 1. Load the preprocessed splits
    print(f"Loading preprocessed data splits from: {data_path.resolve()}")
    try:
        with open(data_path / "X_train.pkl", "rb") as f:
            X_train = pickle.load(f)
        with open(data_path / "X_test.pkl", "rb") as f:
            X_test = pickle.load(f)
        with open(data_path / "y_train.pkl", "rb") as f:
            y_train = pickle.load(f)
        with open(data_path / "y_test.pkl", "rb") as f:
            y_test = pickle.load(f)
    except FileNotFoundError as e:
        print(f"CRITICAL ERROR: Preprocessed files not found. {e}")
        return
        
    print(f"Training set: {X_train.shape[0]} samples with {X_train.shape[1]} features.")
    print(f"Test set: {X_test.shape[0]} samples.")
    
    # 2. Define candidates for comparison
    candidates = {
        "Random Forest (Baseline)": RandomForestClassifier(n_estimators=100, random_state=42),
        "Logistic Regression (C=1.0)": LogisticRegression(C=1.0, max_iter=1000, random_state=42, class_weight='balanced'),
        "Logistic Regression (C=10.0)": LogisticRegression(C=10.0, max_iter=1000, random_state=42, class_weight='balanced'),
        "Linear SVM (C=1.0)": SVC(kernel='linear', C=1.0, probability=True, random_state=42, class_weight='balanced'),
        "Linear SVM (C=5.0)": SVC(kernel='linear', C=5.0, probability=True, random_state=42, class_weight='balanced')
    }
    
    best_name = None
    best_model = None
    best_acc = 0.0
    best_report = None
    best_train_acc = 0.0
    
    # 3. Evaluate each model
    print("\n--- Evaluating Models ---")
    for name, model in candidates.items():
        model.fit(X_train, y_train)
        
        y_pred_train = model.predict(X_train)
        y_pred_test = model.predict(X_test)
        
        train_acc = accuracy_score(y_train, y_pred_train)
        test_acc = accuracy_score(y_test, y_pred_test)
        
        print(f"{name:<30} | Train Acc: {train_acc * 100:.2f}% | Test Acc: {test_acc * 100:.2f}%")
        
        if test_acc > best_acc:
            best_acc = test_acc
            best_train_acc = train_acc
            best_name = name
            best_model = model
            best_report = classification_report(y_test, y_pred_test, output_dict=True)
            
    print(f"\n---> Best Performing Model: {best_name} ({best_acc * 100:.2f}%)")
    
    # 4. Serialize and save the best model and evaluations
    os.makedirs(output_path, exist_ok=True)
    model_file = output_path / "disease_model.pkl"
    eval_file = output_path / "evaluation_results.pkl"
    
    print(f"Saving serialized model to: {model_file}")
    with open(model_file, "wb") as f:
        pickle.dump(best_model, f)
        
    print(f"Saving evaluation results to: {eval_file}")
    evals = {
        "accuracy": best_acc,
        "train_accuracy": best_train_acc,
        "model_name": best_name,
        "report": best_report
    }
    with open(eval_file, "wb") as f:
        pickle.dump(evals, f)
        
    print("=== Improved Training Complete ===")

if __name__ == "__main__":
    train_improved_classifier()
