"""
Ingestion service: extract text → chunk → embed → index in Azure AI Search
Si no hay credenciales de Azure configuradas, guarda el documento sin vectorizar.
"""
from app.config import settings
from app.utils.parsers import extract_text

CHUNK_SIZE = 800
CHUNK_OVERLAP = 150


def chunk_text(text: str) -> list[str]:
    chunks = []
    start = 0
    text_len = len(text)
    while start < text_len:
        end = min(start + CHUNK_SIZE, text_len)
        chunk = text[start:end]
        chunks.append(chunk.strip())
        start = end  # avance fijo, sin overlap problemático
    return [c for c in chunks if len(c.strip()) > 50]


def has_azure_search() -> bool:
    return bool(settings.azure_search_endpoint and settings.azure_search_api_key)


def has_azure_openai() -> bool:
    return bool(settings.azure_openai_endpoint and settings.azure_openai_api_key)


def get_search_client():
    from azure.search.documents import SearchClient
    from azure.core.credentials import AzureKeyCredential
    return SearchClient(
        endpoint=settings.azure_search_endpoint,
        index_name=settings.azure_search_index_name,
        credential=AzureKeyCredential(settings.azure_search_api_key)
    )


def ensure_index_exists():
    from azure.search.documents.indexes import SearchIndexClient
    from azure.search.documents.indexes.models import (
        SearchIndex, SimpleField, SearchableField, SearchField,
        SearchFieldDataType, VectorSearch, HnswAlgorithmConfiguration,
        VectorSearchProfile
    )
    from azure.core.credentials import AzureKeyCredential

    index_client = SearchIndexClient(
        endpoint=settings.azure_search_endpoint,
        credential=AzureKeyCredential(settings.azure_search_api_key)
    )
    fields = [
        SimpleField(name="id", type=SearchFieldDataType.String, key=True),
        SimpleField(name="assistant_id", type=SearchFieldDataType.String, filterable=True),
        SimpleField(name="document_id", type=SearchFieldDataType.String, filterable=True),
        SimpleField(name="filename", type=SearchFieldDataType.String),
        SimpleField(name="chunk_index", type=SearchFieldDataType.Int32),
        SearchableField(name="content", type=SearchFieldDataType.String),
        SearchField(
            name="content_vector",
            type=SearchFieldDataType.Collection(SearchFieldDataType.Single),
            searchable=True,
            vector_search_dimensions=1536,
            vector_search_profile_name="default-profile"
        ),
    ]
    from azure.search.documents.indexes.models import HnswAlgorithmConfiguration, VectorSearchProfile
    vector_search = VectorSearch(
        algorithms=[HnswAlgorithmConfiguration(name="default-hnsw")],
        profiles=[VectorSearchProfile(name="default-profile", algorithm_configuration_name="default-hnsw")]
    )
    index = SearchIndex(
        name=settings.azure_search_index_name,
        fields=fields,
        vector_search=vector_search
    )
    try:
        index_client.create_or_update_index(index)
    except Exception as e:
        print(f"Warning: Could not create/update index: {e}")


def get_embedding(text: str) -> list[float]:
    from openai import AzureOpenAI
    client = AzureOpenAI(
        azure_endpoint=settings.azure_openai_endpoint,
        api_key=settings.azure_openai_api_key,
        api_version=settings.azure_openai_api_version
    )
    response = client.embeddings.create(
        input=text,
        model=settings.azure_openai_embedding_deployment
    )
    return response.data[0].embedding


async def ingest_document(
    content: bytes,
    filename: str,
    file_ext: str,
    assistant_id: str,
    doc_id: str
) -> int:
    # 1. Extraer texto
    text = extract_text(content, file_ext)
    if not text.strip():
        return 0

    # 2. Chunking
    chunks = chunk_text(text)

    # Si no hay Azure configurado, devuelve el número de chunks sin indexar
    if not has_azure_search() or not has_azure_openai():
        print(f"⚠️  Azure no configurado — documento '{filename}' procesado en modo local ({len(chunks)} chunks, sin vectorizar)")
        return len(chunks)

    # 3. Embed + indexar en Azure AI Search
    try:
        ensure_index_exists()
        search_client = get_search_client()
        search_docs = []
        for i, chunk in enumerate(chunks):
            embedding = get_embedding(chunk)
            search_docs.append({
                "id": f"{doc_id}-chunk-{i}",
                "assistant_id": assistant_id,
                "document_id": doc_id,
                "filename": filename,
                "chunk_index": i,
                "content": chunk,
                "content_vector": embedding
            })
        if search_docs:
            search_client.upload_documents(documents=search_docs)
        print(f"✅ Documento '{filename}' indexado: {len(chunks)} chunks en Azure AI Search")
    except Exception as e:
        print(f"❌ Error indexando en Azure Search: {e}")
        # No lanzamos excepción — el documento queda registrado aunque no esté vectorizado

    return len(chunks)


async def delete_document_chunks(doc_id: str):
    if not has_azure_search():
        return
    try:
        search_client = get_search_client()
        results = search_client.search(
            search_text="*",
            filter=f"document_id eq '{doc_id}'",
            select=["id"]
        )
        ids_to_delete = [{"id": r["id"]} for r in results]
        if ids_to_delete:
            search_client.delete_documents(documents=ids_to_delete)
    except Exception as e:
        print(f"Warning: Could not delete chunks for doc {doc_id}: {e}")