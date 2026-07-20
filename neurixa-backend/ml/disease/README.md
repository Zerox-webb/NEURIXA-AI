# Disease Prediction — NEURIXA

## Purpose
Classify patient diagnostic categories based on narrative clinical symptoms.

## Dataset
- Source: Symptom2Disease NLP Dataset
- Size: 1200 patient records
- Classes: 24 distinct clinical diagnoses

## Algorithm
- Model: Random Forest Classifier
- Library: scikit-learn
- Saved format: .pkl

## Notebook Order
Run notebooks in this exact order:
1. 01_data_exploration.ipynb
2. 02_preprocessing.ipynb
3. 03_training.ipynb
4. 04_evaluation.ipynb
5. 05_export_model.ipynb

## Model Files
- models/disease_model.pkl — trained classifier
- data/processed/vectorizer.pkl — fitted vectorizer
- data/processed/label_encoder.pkl — fitted label encoder

## Performance
- Training Accuracy: 100.00%
- Test Accuracy: 93.75%
