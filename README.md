# Cogsworth — Multi-Assistant RAG Platform

> Create multiple AI assistants, each with its own document knowledge base. Isolated retrieval, persistent chat history, and source citations — built on Azure.

---

## Table of Contents

1. [Product Description](#product-description)
2. [Tech Stack](#tech-stack)
3. [Architecture](#architecture)
4. [Design Decisions](#design-decisions)
5. [Local Setup Guide](#local-setup-guide)
6. [Core Guarantees](#core-guarantees)

---

## Product Description

**Problem it solves:** Teams and developers need multiple AI assistants with different domains of knowledge — a legal assistant should only know about contracts, a technical support assistant should only know about manuals, etc. Off-the-shelf solutions either mix all knowledge together or require expensive isolated deployments per assistant.

**What it does:** Cogsworth lets you create N independent AI assistants from a single deployment. Each assistant has:

- Its own system instructions (persona, tone, rules)
- Its own document corpus (PDF, DOCX, PPTX, TXT, Markdown)
- Its own isolated retrieval — it never sees another assistant's documents
- Persistent conversation history with selectable past conversations
- Source citations shown inline after each answer
- Per-document enable/disable toggle (include or exclude a document from RAG without deleting it)
- Document content preview (reconstructed from indexed chunks)

---

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | React 18 + TypeScript + Vite | SPA with HMR dev proxy |
| **Backend** | Python 3.12 + FastAPI | REST API, async endpoints |
| **LLM** | Azure OpenAI — `gpt-4o-mini` | Chat completion |
| **Embeddings** | Azure OpenAI — `text-embedding-3-small` | 1536-dim vectors |
| **Vector Store** | Azure AI Search (Hybrid: Vector + BM25) | Semantic + keyword retrieval |
| **File Storage** | Azure Blob Storage (optional) | Original document backup |
| **Database** | SQLite (dev) / PostgreSQL (prod) via SQLAlchemy | Metadata, conversations, messages |
| **ORM** | SQLAlchemy 2.0 + Pydantic v2 | Models and validation |
| **HTTP Client** | Axios (frontend) / httpx 0.27.x (backend) | API communication |

---

## Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                        BROWSER (React SPA)                        │
│                                                                   │
│   HomePage   AssistantsPage   AssistantDetailPage                 │
│                               ├── Chat Tab (conversations)        │
│                               └── Documents Tab (upload/manage)   │
└────────────────────────┬─────────────────────────────────────────┘
                         │  HTTP/REST  (port 5173 → proxy → 8000)
┌────────────────────────▼─────────────────────────────────────────┐
│                      FASTAPI BACKEND (port 8000)                   │
│                                                                   │
│  GET/POST/PUT/DELETE  /api/assistants/                            │
│  GET/POST/DELETE      /api/assistants/:id/documents               │
│  PATCH                /api/assistants/:id/documents/:doc_id       │
│  GET                  /api/assistants/:id/documents/:doc_id/preview│
│  POST                 /api/chat/:id                               │
│  GET/DELETE           /api/chat/:id/conversations                 │
│  GET                  /api/chat/:id/conversations/:conv_id/messages│
│                                                                   │
│  ┌─────────────────────────────────────────────────────────┐     │
│  │                  INGESTION PIPELINE                      │     │
│  │                                                          │     │
│  │  File Upload → parsers.py (PDF/DOCX/PPTX/TXT/MD)       │     │
│  │  → chunk_text (800 chars) → get_embedding (1536-dim)    │     │
│  │  → Azure AI Search (document_id + assistant_id tags)    │     │
│  │  → Azure Blob Storage (original file backup, optional)  │     │
│  │  → SQLite/PG (document metadata + chunk_count)          │     │
│  └─────────────────────────────────────────────────────────┘     │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────┐     │
│  │                    RAG PIPELINE                          │     │
│  │                                                          │     │
│  │  User message → embed query → Azure AI Search           │     │
│  │  filter: assistant_id + enabled document_ids only       │     │
│  │  → top-5 chunks (hybrid vector + BM25)                  │     │
│  │  → build system prompt with context                     │     │
│  │  → GPT-4o-mini → answer + structured sources            │     │
│  │  → save to DB → return to frontend                      │     │
│  └─────────────────────────────────────────────────────────┘     │
└──────────────────────────────────────────────────────────────────┘
          │                      │                     │
   Azure OpenAI           Azure AI Search       Azure Blob Storage
  (GPT + Embeddings)    (1 index, N spaces)    (raw files, optional)
          │
    SQLite / PostgreSQL
   (assistants, docs,
    conversations, messages)
```

### Data model

```
Assistant ─── has many ──► Document (is_enabled, blob_url, chunk_count)
          └── has many ──► Conversation ─── has many ──► Message (role, content, sources JSON)
```

---

## Design Decisions

### Technical

**Single Azure AI Search index, multiple logical spaces**
One index holds chunks from all assistants. Each chunk is tagged with `assistant_id` (filterable field). Every search query adds `filter=f"assistant_id eq '{id}'"` — the isolation is enforced at query time, not index time. This avoids the cost of N separate search services while maintaining complete isolation.

**Enable/disable documents without re-indexing**
The `is_enabled` flag lives in SQLite only. When disabled, the document's `document_id` is excluded from the Azure AI Search filter at query time (`search.in(document_id, ...)`). The vectors stay in the index — re-enabling is instant, no re-embedding needed.

**Hybrid retrieval (vector + BM25)**
`VectorizedQuery` sends the embedding for semantic matching while `search_text=query` activates BM25 keyword scoring in parallel. Azure AI Search merges them with RRF (Reciprocal Rank Fusion). This handles both concept-level queries ("cómo reiniciar") and exact-term queries ("error 0x800").

**httpx version pin**
`openai==1.51.0` internally passes `proxies=` to `httpx.Client`. This argument was removed in `httpx>=0.28`. Pinning `httpx==0.27.2` in `requirements.txt` prevents a silent runtime error where the LLM response would contain the exception message as the answer text.

**Vite proxy instead of CORS on every endpoint**
The frontend uses `baseURL: ''` in axios, so all `/api/...` requests go to `localhost:5173` and Vite's dev proxy forwards them to `localhost:8000`. This avoids per-origin CORS configuration during development and mirrors production behavior (single-origin nginx reverse proxy).

**Automatic SQLite column migration**
`Base.metadata.create_all()` only creates tables, it does not add columns to existing ones. A lightweight `run_migrations()` function runs at startup and issues `ALTER TABLE ... ADD COLUMN` only if the column is missing, using `PRAGMA table_info`. This keeps development friction low without requiring Alembic.

### UX / Product

**Neo-Victorian Steampunk aesthetic**
A deliberate visual identity (copper/gold/amber on dark carbon, Playfair Display + Roboto Mono, glassmorphism cards, animated SVG gears) that differentiates the product from generic chat UIs and makes the "knowledge engine" metaphor concrete.

**Tabbed detail page (Chat + Documents)**
Keeping both concerns in one page lets the user iterate quickly: upload a document in the Documents tab, switch to Chat, test the result — without navigating away.

**Optimistic UI for chat messages**
User messages appear immediately in the UI before the server responds, giving instant feedback during LLM latency (typically 2–5 s). If the request fails, the optimistic message is replaced with an error bubble.

**Per-document active/inactive toggle**
Rather than forcing the user to delete and re-upload documents to A/B test different knowledge sets, a simple toggle enables or disables a document from the RAG context without losing the indexed embeddings.

---

## Local Setup Guide

### Prerequisites

- Python 3.11 or 3.12
- Node.js 18+
- An Azure subscription with:
  - Azure OpenAI resource with `gpt-4o-mini` and `text-embedding-3-small` deployments
  - Azure AI Search service (Basic tier or above)
  - *(Optional)* Azure Blob Storage account

### 1. Clone the repository

```bash
git clone https://github.com/<your-username>/rag-assistants.git
cd rag-assistants
```

### 2. Backend

```bash
cd backend

# Create and activate virtual environment
python -m venv venv
source venv/bin/activate        # macOS/Linux
# venv\Scripts\Activate.ps1    # Windows PowerShell

# Install dependencies
pip install -r requirements.txt

# Configure environment variables
cp .env.example .env
# Open .env and fill in your Azure credentials

# Start the server (no --reload to see all logs in the same terminal)
uvicorn app.main:app --port 8000
```

The API will be available at `http://localhost:8000`.  
Interactive docs: `http://localhost:8000/docs`

### 3. Frontend

```bash
# In a separate terminal
cd frontend

npm install

# The frontend .env only needs the API URL if not using the Vite proxy
# Leave it as-is for local development
cp .env.example .env

npm run dev
# → http://localhost:5173
```

> The Vite dev server proxies all `/api/*` requests to `http://localhost:8000`, so both services communicate without CORS issues.

### 4. Azure resources setup

| Resource | Minimum tier | Config key |
|----------|-------------|-----------|
| Azure OpenAI | Standard S0 | `AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_API_KEY` |
| Azure AI Search | Basic | `AZURE_SEARCH_ENDPOINT`, `AZURE_SEARCH_API_KEY` |
| Azure Blob Storage | LRS | `AZURE_STORAGE_CONNECTION_STRING` *(optional)* |

The AI Search index (`AZURE_SEARCH_INDEX_NAME`) is created automatically on first document upload.

### 5. Verify it works

1. Open `http://localhost:5173`
2. Create an assistant with a name and instructions
3. Upload a `.txt` or `.pdf` document in the Documents tab
4. Switch to the Chat tab and ask a question about the document
5. The answer should include source chips referencing the document

---

## Core Guarantees

### Retrieval isolation per assistant

Every chunk stored in Azure AI Search carries two filterable fields:

```json
{
  "id": "doc-uuid-chunk-0",
  "assistant_id": "a7ac3e12-...",
  "document_id": "452712de-...",
  "filename": "manual.pdf",
  "chunk_index": 0,
  "content": "...",
  "content_vector": [...]
}
```

Every retrieval query applies a mandatory filter **before** vector scoring:

```python
# retrieval.py
search_filter = f"assistant_id eq '{assistant_id}'"
if enabled_document_ids:
    ids = "|".join(enabled_document_ids)
    search_filter += f" and search.in(document_id, '{ids}', '|')"

results = search_client.search(
    search_text=query,
    vector_queries=[vector_query],
    filter=search_filter,   # ← enforced isolation
    top=top_k
)
```

There is no code path that bypasses this filter. An assistant cannot retrieve a chunk unless both `assistant_id` matches **and** the `document_id` is in the enabled list.

### Chat persistence / memory

Conversations and messages are stored in a relational database:

```
conversations (id, assistant_id, title, created_at)
    └── messages (id, conversation_id, role, content, sources, created_at)
```

At each turn, the last 10 messages are loaded and sent to the LLM as history:

```python
# chat.py
history = db.query(Message).filter(
    Message.conversation_id == conversation.id
).order_by(Message.created_at.asc()).all()

history_messages = [
    {"role": m.role, "content": m.content}
    for m in history[-10:]
]
```

Users can start a new conversation (blank context) or resume any past one from the sidebar. Titles are auto-generated from the first user message.

### Citations and no-hallucination behavior

The system prompt injected before every LLM call includes explicit grounding rules:

```python
# llm.py — build_system_prompt()
"""
INSTRUCCIONES RAG:
- Responde basándote principalmente en los documentos de contexto proporcionados.
- Si los documentos contienen información relacionada aunque sea parcialmente, úsala para responder.
- Solo di "No tengo información suficiente" si el tema no aparece EN ABSOLUTO en los documentos.
- NO inventes datos técnicos que no estén en el contexto.
- Responde siempre en español.
"""
```

Retrieved chunks are appended verbatim as numbered reference blocks. The model is instructed to answer only from those blocks.

Sources are returned as structured objects alongside the answer:

```python
sources = [
    SourceCitation(
        document_name=chunk.filename,
        chunk_index=chunk.chunk_index,
        content_preview=chunk.content[:200]
    )
    for chunk in context_chunks
]
```

The frontend renders each source as an inline chip showing the document name and fragment index, so the user can always trace which document a statement came from.

---

## Project Structure

```
rag-assistants/
├── .gitignore
├── README.md
│
├── backend/
│   ├── requirements.txt
│   ├── .env.example
│   └── app/
│       ├── main.py           # FastAPI entry point + middleware
│       ├── config.py         # Pydantic settings (reads .env)
│       ├── database.py       # SQLAlchemy engine + auto-migration
│       ├── models/
│       │   └── models.py     # Assistant, Document, Conversation, Message
│       ├── routers/
│       │   ├── assistants.py # CRUD /api/assistants/
│       │   ├── documents.py  # Upload, toggle, preview, delete
│       │   └── chat.py       # RAG chat + conversation management
│       ├── services/
│       │   ├── ingestion.py  # Parse → chunk → embed → index
│       │   ├── retrieval.py  # Hybrid search with assistant isolation
│       │   ├── llm.py        # System prompt builder + GPT completion
│       │   └── blob_storage.py # Azure Blob upload/delete (optional)
│       └── utils/
│           └── parsers.py    # PDF / DOCX / PPTX / TXT / MD extraction
│
└── frontend/
    ├── package.json
    ├── vite.config.ts        # Dev proxy /api → localhost:8000
    ├── .env.example
    └── src/
        ├── App.tsx           # React Router (/, /assistants, /assistants/:id)
        ├── api/
        │   └── client.ts     # Axios instance + typed API functions
        ├── components/
        │   ├── UI.tsx        # Button, Badge, Spinner, Modal, EmptyState, ...
        │   ├── Navbar.tsx
        │   └── SteampunkBackground.tsx
        ├── pages/
        │   ├── HomePage.tsx
        │   ├── AssistantsPage.tsx
        │   └── AssistantDetailPage.tsx  # Chat tab + Documents tab
        └── styles/
            └── globals.css   # CSS variables, animations, typography
```
