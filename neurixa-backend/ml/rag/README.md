# RAG Retrieval — NEURIXA

## Purpose
Retrieve clinical knowledge and medical guidelines for contextual chatbot generation.

## Dataset
- Source: Clinical prescription guidelines and pharmaceutical databases
- Size: 2931 indexed profiles
- Format: FAISS index with MiniLM embeddings

## Algorithm
- Model: FAISS vector database
- Embeddings: all-MiniLM-L6-v2 (HuggingFace)
- Saved format: index.faiss & index.pkl

## Notebook Order
Run notebooks in this exact order:
1. 01_load_documents.ipynb
2. 02_create_embeddings.ipynb
3. 03_build_faiss_index.ipynb
4. 04_test_retrieval.ipynb

## Model Files
- data/vector_db/index.faiss — FAISS binary index
- data/vector_db/index.pkl — FAISS metadata index
