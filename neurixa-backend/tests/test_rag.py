import pytest
from rag.retriever import RAGRetriever

def test_retriever_no_index():
    # If index does not exist, it should return a specific string without crashing
    retriever = RAGRetriever(index_path="./invalid_path_to_force_fail")
    result = retriever.retrieve("What is asthma?")
    assert "No local medical guidelines available" in result
