from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List
from app.database import get_db
from app.models.models import Assistant

router = APIRouter()


class AssistantCreate(BaseModel):
    name: str
    instructions: str
    description: Optional[str] = None


class AssistantUpdate(BaseModel):
    name: Optional[str] = None
    instructions: Optional[str] = None
    description: Optional[str] = None


class AssistantResponse(BaseModel):
    id: str
    name: str
    instructions: str
    description: Optional[str]
    created_at: str

    class Config:
        from_attributes = True


@router.get("/", response_model=List[AssistantResponse])
def list_assistants(db: Session = Depends(get_db)):
    assistants = db.query(Assistant).order_by(Assistant.created_at.desc()).all()
    return [
        AssistantResponse(
            id=a.id,
            name=a.name,
            instructions=a.instructions,
            description=a.description,
            created_at=str(a.created_at)
        )
        for a in assistants
    ]


@router.post("/", response_model=AssistantResponse, status_code=201)
def create_assistant(data: AssistantCreate, db: Session = Depends(get_db)):
    assistant = Assistant(
        name=data.name,
        instructions=data.instructions,
        description=data.description
    )
    db.add(assistant)
    db.commit()
    db.refresh(assistant)
    return AssistantResponse(
        id=assistant.id,
        name=assistant.name,
        instructions=assistant.instructions,
        description=assistant.description,
        created_at=str(assistant.created_at)
    )


@router.get("/{assistant_id}", response_model=AssistantResponse)
def get_assistant(assistant_id: str, db: Session = Depends(get_db)):
    assistant = db.query(Assistant).filter(Assistant.id == assistant_id).first()
    if not assistant:
        raise HTTPException(status_code=404, detail="Assistant not found")
    return AssistantResponse(
        id=assistant.id,
        name=assistant.name,
        instructions=assistant.instructions,
        description=assistant.description,
        created_at=str(assistant.created_at)
    )


@router.put("/{assistant_id}", response_model=AssistantResponse)
def update_assistant(assistant_id: str, data: AssistantUpdate, db: Session = Depends(get_db)):
    assistant = db.query(Assistant).filter(Assistant.id == assistant_id).first()
    if not assistant:
        raise HTTPException(status_code=404, detail="Assistant not found")
    if data.name is not None:
        assistant.name = data.name
    if data.instructions is not None:
        assistant.instructions = data.instructions
    if data.description is not None:
        assistant.description = data.description
    db.commit()
    db.refresh(assistant)
    return AssistantResponse(
        id=assistant.id,
        name=assistant.name,
        instructions=assistant.instructions,
        description=assistant.description,
        created_at=str(assistant.created_at)
    )


@router.delete("/{assistant_id}", status_code=204)
def delete_assistant(assistant_id: str, db: Session = Depends(get_db)):
    assistant = db.query(Assistant).filter(Assistant.id == assistant_id).first()
    if not assistant:
        raise HTTPException(status_code=404, detail="Assistant not found")
    db.delete(assistant)
    db.commit()
