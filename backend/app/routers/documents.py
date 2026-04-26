from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from app.database import get_db
from app.models.models import Assistant, Document
from app.services.ingestion import ingest_document, has_azure_search, get_search_client
from app.services.blob_storage import upload_to_blob, delete_from_blob
import uuid

router = APIRouter()


class DocumentResponse(BaseModel):
    id: str
    assistant_id: str
    original_filename: str
    file_type: str
    chunk_count: int
    is_enabled: bool
    blob_url: Optional[str]
    created_at: str


class ToggleRequest(BaseModel):
    is_enabled: bool


ALLOWED_EXTENSIONS = {".pdf", ".docx", ".pptx", ".txt", ".md"}


@router.get("/{assistant_id}/documents", response_model=List[DocumentResponse])
def list_documents(assistant_id: str, db: Session = Depends(get_db)):
    assistant = db.query(Assistant).filter(Assistant.id == assistant_id).first()
    if not assistant:
        raise HTTPException(status_code=404, detail="Assistant not found")
    docs = db.query(Document).filter(Document.assistant_id == assistant_id).all()
    return [_to_response(d) for d in docs]


@router.post("/{assistant_id}/documents", response_model=DocumentResponse, status_code=201)
async def upload_document(
    assistant_id: str,
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    assistant = db.query(Assistant).filter(Assistant.id == assistant_id).first()
    if not assistant:
        raise HTTPException(status_code=404, detail="Assistant not found")

    import os
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"File type not supported. Allowed: {', '.join(ALLOWED_EXTENSIONS)}"
        )

    content = await file.read()
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Archivo demasiado grande. Máximo 10 MB.")

    doc_id = str(uuid.uuid4())
    blob_name = f"{doc_id}{ext}"

    chunk_count = await ingest_document(
        content=content,
        filename=file.filename,
        file_ext=ext,
        assistant_id=assistant_id,
        doc_id=doc_id
    )

    blob_url = upload_to_blob(content, blob_name)

    document = Document(
        id=doc_id,
        assistant_id=assistant_id,
        filename=blob_name,
        original_filename=file.filename,
        file_type=ext.lstrip("."),
        chunk_count=chunk_count,
        blob_url=blob_url,
        is_enabled=True
    )
    db.add(document)
    db.commit()
    db.refresh(document)

    return _to_response(document)


@router.patch("/{assistant_id}/documents/{document_id}", response_model=DocumentResponse)
def toggle_document(
    assistant_id: str,
    document_id: str,
    body: ToggleRequest,
    db: Session = Depends(get_db)
):
    document = db.query(Document).filter(
        Document.id == document_id,
        Document.assistant_id == assistant_id
    ).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    document.is_enabled = body.is_enabled
    db.commit()
    db.refresh(document)
    return _to_response(document)


@router.get("/{assistant_id}/documents/{document_id}/preview")
def preview_document(assistant_id: str, document_id: str, db: Session = Depends(get_db)):
    document = db.query(Document).filter(
        Document.id == document_id,
        Document.assistant_id == assistant_id
    ).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    if not has_azure_search():
        return {
            "document_id": document_id,
            "filename": document.original_filename,
            "content": "Preview no disponible: Azure AI Search no está configurado.",
            "chunk_count": document.chunk_count
        }

    try:
        search_client = get_search_client()
        results = list(search_client.search(
            search_text="*",
            filter=f"document_id eq '{document_id}'",
            select=["content", "chunk_index"],
            top=500
        ))
        results.sort(key=lambda r: r["chunk_index"])
        full_text = "\n\n".join(r["content"] for r in results)
        return {
            "document_id": document_id,
            "filename": document.original_filename,
            "content": full_text or "No se encontró contenido indexado para este documento.",
            "chunk_count": len(results)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al obtener preview: {str(e)}")


@router.delete("/{assistant_id}/documents/{document_id}", status_code=204)
def delete_document(assistant_id: str, document_id: str, db: Session = Depends(get_db)):
    document = db.query(Document).filter(
        Document.id == document_id,
        Document.assistant_id == assistant_id
    ).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    delete_from_blob(document.filename)
    db.delete(document)
    db.commit()


def _to_response(d: Document) -> DocumentResponse:
    return DocumentResponse(
        id=d.id,
        assistant_id=d.assistant_id,
        original_filename=d.original_filename,
        file_type=d.file_type,
        chunk_count=d.chunk_count,
        is_enabled=bool(d.is_enabled),
        blob_url=d.blob_url,
        created_at=str(d.created_at)
    )
