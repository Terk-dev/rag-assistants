"""
Retrieval service — con fallback si Azure no está configurado
"""
from app.config import settings
from dataclasses import dataclass


@dataclass
class ContextChunk:
    content: str
    filename: str
    chunk_index: int
    score: float


def has_azure() -> bool:
    return bool(
        settings.azure_search_endpoint and
        settings.azure_search_api_key and
        settings.azure_openai_endpoint and
        settings.azure_openai_api_key
    )


async def retrieve_context(
    query: str,
    assistant_id: str,
    top_k: int = 5,
    enabled_document_ids: list[str] | None = None
) -> list[ContextChunk]:
    if not has_azure():
        print("⚠️  Azure no configurado — retrieval en modo local (sin contexto)")
        return []

    if enabled_document_ids is not None and len(enabled_document_ids) == 0:
        return []

    try:
        from azure.search.documents import SearchClient
        from azure.search.documents.models import VectorizedQuery
        from azure.core.credentials import AzureKeyCredential
        from openai import AzureOpenAI

        openai_client = AzureOpenAI(
            azure_endpoint=settings.azure_openai_endpoint,
            api_key=settings.azure_openai_api_key,
            api_version=settings.azure_openai_api_version
        )
        response = openai_client.embeddings.create(
            input=query,
            model=settings.azure_openai_embedding_deployment
        )
        query_embedding = response.data[0].embedding

        search_client = SearchClient(
            endpoint=settings.azure_search_endpoint,
            index_name=settings.azure_search_index_name,
            credential=AzureKeyCredential(settings.azure_search_api_key)
        )
        vector_query = VectorizedQuery(
            vector=query_embedding,
            k_nearest_neighbors=50,
            fields="content_vector"
        )

        search_filter = f"assistant_id eq '{assistant_id}'"
        if enabled_document_ids:
            ids_joined = "|".join(enabled_document_ids)
            search_filter += f" and search.in(document_id, '{ids_joined}', '|')"

        results = search_client.search(
            search_text=query,
            vector_queries=[vector_query],
            filter=search_filter,
            select=["content", "filename", "chunk_index"],
            top=top_k
        )
        return [
            ContextChunk(
                content=r["content"],
                filename=r["filename"],
                chunk_index=r["chunk_index"],
                score=r.get("@search.score", 0.0)
            )
            for r in results
        ]
    except Exception as e:
        print(f"Retrieval error: {e}")
        return []
