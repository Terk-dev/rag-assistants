"""
LLM service — con fallback si Azure OpenAI no está configurado
"""
from app.config import settings
from app.services.retrieval import ContextChunk
from pydantic import BaseModel


class SourceCitation(BaseModel):
    document_name: str
    chunk_index: int
    content_preview: str


def has_azure_openai() -> bool:
    return bool(settings.azure_openai_endpoint and settings.azure_openai_api_key)


def build_system_prompt(instructions: str, context_chunks: list[ContextChunk]) -> str:
    base = f"""{instructions}

---
INSTRUCCIONES RAG:
- Responde basándote principalmente en los documentos de contexto proporcionados.
- Si los documentos contienen información relacionada aunque sea parcialmente, úsala para responder.
- Solo di "No tengo información suficiente" si el tema no aparece EN ABSOLUTO en los documentos.
- NO inventes datos técnicos que no estén en el contexto.
- Sé útil y responde de forma completa usando lo que hay disponible.
- Responde siempre en español.
"""
    if not context_chunks:
        base += "\n\nCONTEXTO: No se encontraron documentos relevantes para esta consulta."
        return base

    context_text = "\n\n--- DOCUMENTOS DE REFERENCIA ---\n"
    for i, chunk in enumerate(context_chunks, 1):
        context_text += f"\n[Fragmento {i} - {chunk.filename}]\n{chunk.content}\n"

    return base + context_text


async def generate_response(
    user_message: str,
    assistant_instructions: str,
    history: list[dict],
    context_chunks: list[ContextChunk]
) -> tuple[str, list[SourceCitation]]:

    if not has_azure_openai():
        answer = "⚠️ Azure OpenAI no está configurado. Añade AZURE_OPENAI_ENDPOINT y AZURE_OPENAI_API_KEY en el archivo .env para activar el chat."
        return answer, []

    try:
        from openai import AzureOpenAI
        client = AzureOpenAI(
            azure_endpoint=settings.azure_openai_endpoint,
            api_key=settings.azure_openai_api_key,
            api_version=settings.azure_openai_api_version
        )
        system_prompt = build_system_prompt(assistant_instructions, context_chunks)
        messages = [{"role": "system", "content": system_prompt}]
        messages.extend(history)
        messages.append({"role": "user", "content": user_message})

        response = client.chat.completions.create(
            model=settings.azure_openai_chat_deployment,
            messages=messages,
            temperature=0.1,
            max_tokens=1500
        )
        answer = response.choices[0].message.content
        sources = [
            SourceCitation(
                document_name=chunk.filename,
                chunk_index=chunk.chunk_index,
                content_preview=chunk.content[:200] + "..." if len(chunk.content) > 200 else chunk.content
            )
            for chunk in context_chunks
        ]
        return answer, sources

    except Exception as e:
        print(f"LLM error: {e}")
        return f"Error al generar respuesta: {str(e)}", []
