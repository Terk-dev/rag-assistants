from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List
from app.database import get_db
from app.models.models import Assistant, Conversation, Message
from app.services.retrieval import retrieve_context
from app.services.llm import generate_response, SourceCitation
import json
import uuid

router = APIRouter()


class ChatRequest(BaseModel):
    message: str
    conversation_id: Optional[str] = None


class ChatResponse(BaseModel):
    conversation_id: str
    message_id: str
    answer: str
    sources: List[SourceCitation]


class ConversationResponse(BaseModel):
    id: str
    assistant_id: str
    title: Optional[str]
    created_at: str
    message_count: int


@router.post("/{assistant_id}", response_model=ChatResponse)
async def chat(assistant_id: str, request: ChatRequest, db: Session = Depends(get_db)):
    assistant = db.query(Assistant).filter(Assistant.id == assistant_id).first()
    if not assistant:
        raise HTTPException(status_code=404, detail="Assistant not found")

    # Get or create conversation
    if request.conversation_id:
        conversation = db.query(Conversation).filter(
            Conversation.id == request.conversation_id,
            Conversation.assistant_id == assistant_id
        ).first()
        if not conversation:
            raise HTTPException(status_code=404, detail="Conversation not found")
    else:
        conversation = Conversation(
            id=str(uuid.uuid4()),
            assistant_id=assistant_id,
            title=request.message[:60] + "..." if len(request.message) > 60 else request.message
        )
        db.add(conversation)
        db.commit()

    # Get conversation history
    history = db.query(Message).filter(
        Message.conversation_id == conversation.id
    ).order_by(Message.created_at.asc()).all()

    history_messages = [
        {"role": m.role, "content": m.content}
        for m in history[-10:]  # last 10 messages for context window
    ]

    # Only retrieve context from enabled documents
    from app.models.models import Document as DocumentModel
    enabled_ids = [
        d.id for d in db.query(DocumentModel).filter(
            DocumentModel.assistant_id == assistant_id,
            DocumentModel.is_enabled == True
        ).all()
    ]

    context_chunks = await retrieve_context(
        query=request.message,
        assistant_id=assistant_id,
        enabled_document_ids=enabled_ids
    )

    # Generate response with LLM
    answer, sources = await generate_response(
        user_message=request.message,
        assistant_instructions=assistant.instructions,
        history=history_messages,
        context_chunks=context_chunks
    )

    # Save user message
    user_msg = Message(
        conversation_id=conversation.id,
        role="user",
        content=request.message
    )
    db.add(user_msg)

    # Save assistant message
    assistant_msg = Message(
        conversation_id=conversation.id,
        role="assistant",
        content=answer,
        sources=json.dumps([s.model_dump() for s in sources])
    )
    db.add(assistant_msg)
    db.commit()
    db.refresh(assistant_msg)

    return ChatResponse(
        conversation_id=conversation.id,
        message_id=assistant_msg.id,
        answer=answer,
        sources=sources
    )


@router.get("/{assistant_id}/conversations", response_model=List[ConversationResponse])
def list_conversations(assistant_id: str, db: Session = Depends(get_db)):
    conversations = db.query(Conversation).filter(
        Conversation.assistant_id == assistant_id
    ).order_by(Conversation.created_at.desc()).all()

    return [
        ConversationResponse(
            id=c.id,
            assistant_id=c.assistant_id,
            title=c.title,
            created_at=str(c.created_at),
            message_count=len(c.messages)
        )
        for c in conversations
    ]


@router.get("/{assistant_id}/conversations/{conversation_id}/messages")
def get_conversation_messages(assistant_id: str, conversation_id: str, db: Session = Depends(get_db)):
    conversation = db.query(Conversation).filter(
        Conversation.id == conversation_id,
        Conversation.assistant_id == assistant_id
    ).first()
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")

    return [
        {
            "id": m.id,
            "role": m.role,
            "content": m.content,
            "sources": json.loads(m.sources) if m.sources else [],
            "created_at": str(m.created_at)
        }
        for m in conversation.messages
    ]


@router.delete("/{assistant_id}/conversations/{conversation_id}", status_code=204)
def delete_conversation(assistant_id: str, conversation_id: str, db: Session = Depends(get_db)):
    conversation = db.query(Conversation).filter(
        Conversation.id == conversation_id,
        Conversation.assistant_id == assistant_id
    ).first()
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    db.delete(conversation)
    db.commit()
