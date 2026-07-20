# Vision Scan Analysis — NEURIXA

## Purpose
Classify diagnostic X-ray and MRI scans to extract findings and potential abnormalities.

## Dataset
- Source: Synthetic image matrices for chest X-ray and brain MRI features
- Size: 40 image specimen vectors
- Classes: Normal Chest X-Ray, Pneumonia Detected, Brain Tumor Negative, Brain Tumor Positive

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
- models/vision_model.pkl — trained classifier
- models/class_labels.pkl — list of target finding classes

## Performance
- Training Accuracy: 100.00%
- Test Accuracy: 100.00%
