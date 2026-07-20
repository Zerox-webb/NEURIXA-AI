from rag.retriever import retriever
# Pipeline logic can be expanded here for complex chain building.
# In Stage 8, LLM Service will directly call retriever.

def get_context_for_query(query: str) -> str:
    return retriever.retrieve(query)
