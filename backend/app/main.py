from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import engine, Base, run_migrations
from app.routers import assistants, documents, chat

Base.metadata.create_all(bind=engine)
run_migrations()

app = FastAPI(
    title="RAG Assistants API",
    description="Multi-assistant RAG platform with Azure AI Search",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(assistants.router, prefix="/api/assistants", tags=["Assistants"])
app.include_router(documents.router, prefix="/api/assistants", tags=["Documents"])
app.include_router(chat.router, prefix="/api/chat", tags=["Chat"])


@app.get("/")
def root():
    return {"status": "ok", "message": "RAG Assistants API running"}
