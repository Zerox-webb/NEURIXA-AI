import os
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_community.vectorstores import FAISS

from pathlib import Path

class RAGRetriever:
    def __init__(self, index_path: str = None):
        if index_path is None:
            index_path = str(Path(__file__).parent.parent / "ml/rag/data/vector_db")
        self.embeddings = HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")
        self.index_path = index_path
        self.db = None
        self.load_index()

    def load_index(self):
        if os.path.exists(self.index_path):
            try:
                try:
                    self.db = FAISS.load_local(self.index_path, self.embeddings, allow_dangerous_deserialization=True)
                except TypeError:
                    self.db = FAISS.load_local(self.index_path, self.embeddings)
                print("FAISS index loaded successfully.")
            except Exception as e:
                print(f"Failed to load FAISS index: {e}")
        else:
            print("FAISS index not found. Please run indexer.py.")

    def retrieve(self, query: str, top_k: int = 5) -> str:
        """
        Stage 7: Semantic search.
        """
        if not self.db:
            return "No local medical guidelines available (Index not built)."
            
        docs = self.db.similarity_search(query, k=top_k)
        context = "\n".join([doc.page_content for doc in docs])
        return context

retriever = RAGRetriever()
