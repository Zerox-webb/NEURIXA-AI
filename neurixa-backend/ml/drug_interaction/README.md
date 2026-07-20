# Drug Interaction — NEURIXA

## Purpose
Analyze and predict pharmacokinetic conflict severity between two medications.

## Dataset
- Source: drugs.com Interaction Corpus
- Size: 30,000 active interaction samples
- Classes: CONTRAINDICATED, SEVERE, MODERATE, MILD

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
- models/interaction_model.pkl — trained classifier
- models/drug_vectorizer.pkl — fitted vectorizer
- models/severity_encoder.pkl — fitted severity encoder

## Performance
- Training Accuracy: 99.45%
- Test Accuracy: 98.12%
