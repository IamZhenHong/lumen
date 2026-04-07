# Lumen Backend Architecture Design

**Date:** 2026-04-03
**Status:** Draft
**Scope:** Backend API, processing pipeline, database schema, agent architecture

---

## 1. Overview

Lumen's backend powers the core loop: Capture → Process → Connect → Surface. It is a single FastAPI server running LangGraph agent graphs for AI processing, backed by Supabase (Postgres + pgvector) for storage, auth, and realtime updates.

### Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| API Server | FastAPI (Python, async) | REST endpoints, SSE for chat streaming |
| Agent Orchestration | LangGraph | Processing pipeline graphs |
| Database | Supabase Postgres + pgvector | Storage, vector search, auth, realtime |
| Reasoning LLM | Claude (Anthropic API) | Extraction, concepts, connections, chat, synthesis |
| Embeddings | OpenAI text-embedding-3-small | 1536-dim vectors for semantic search |
| Frontend | React + Vite (existing) | Talks to FastAPI via HTTP + Supabase Realtime |

### Design Principles

- **Single process for MVP** — one FastAPI server handles both API requests and background processing via `asyncio`. Decompose into workers later if needed.
- **Async processing** — captures return immediately to the user; LangGraph pipeline runs in background tasks.
- **Supabase Realtime** — frontend subscribes to table changes; when processing completes or connections are detected, the UI updates automatically.
- **AI organises, never shapes** — agents extract, connect, and synthesize but never alter the user's original content or inject opinions.

---

## 2. Database Schema

All tables live in Supabase Postgres. RLS (Row-Level Security) policies scoped to `auth.uid()` on every table.

### 2.1 profiles

Extends Supabase auth. Stores the user's craft context.

```sql
CREATE TABLE profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id),
  craft       TEXT NOT NULL,
  niche       TEXT,
  current_focus TEXT,
  open_questions TEXT[],
  created_at  TIMESTAMPTZ DEFAULT now(),
  updated_at  TIMESTAMPTZ DEFAULT now()
);
```

### 2.2 captures

The core content unit. Everything the user feeds into Lumen.

```sql
CREATE TYPE capture_type AS ENUM ('text', 'url', 'voice', 'image');
CREATE TYPE capture_category AS ENUM ('note', 'reference', 'reflection', 'uncategorized');
CREATE TYPE capture_status AS ENUM ('pending', 'processing', 'ready', 'error');

CREATE TABLE captures (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES profiles(id),
  type              capture_type NOT NULL,
  category          capture_category DEFAULT 'uncategorized',
  raw_content       TEXT NOT NULL,
  processed_content TEXT,
  title             TEXT,
  source            TEXT,
  domain            TEXT,
  status            capture_status DEFAULT 'pending',
  embedding         vector(1536),
  created_at        TIMESTAMPTZ DEFAULT now(),
  updated_at        TIMESTAMPTZ DEFAULT now()
);

-- Note: `type` is the ingestion method (text, url, voice, image).
-- `category` is the content classification (note, reference, reflection),
-- assigned by the extraction agent based on content analysis.

CREATE INDEX idx_captures_user_time ON captures(user_id, created_at DESC);
CREATE INDEX idx_captures_embedding ON captures USING hnsw (embedding vector_cosine_ops);
```

### 2.3 concepts

Reusable knowledge tags identified by AI across captures.

```sql
CREATE TABLE concepts (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES profiles(id),
  name             TEXT NOT NULL,
  description      TEXT,
  embedding        vector(1536),
  occurrence_count INT DEFAULT 1,
  created_at       TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, name)
);

CREATE INDEX idx_concepts_embedding ON concepts USING hnsw (embedding vector_cosine_ops);
```

### 2.4 capture_concepts

Junction table linking captures to their identified concepts.

```sql
CREATE TABLE capture_concepts (
  capture_id UUID REFERENCES captures(id) ON DELETE CASCADE,
  concept_id UUID REFERENCES concepts(id) ON DELETE CASCADE,
  relevance  FLOAT CHECK (relevance >= 0 AND relevance <= 1),
  PRIMARY KEY (capture_id, concept_id)
);
```

### 2.5 connections

AI-detected links between captures. The killer feature.

```sql
CREATE TYPE connection_status AS ENUM ('pending', 'committed', 'dismissed');

CREATE TABLE connections (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            UUID NOT NULL REFERENCES profiles(id),
  source_capture_id  UUID NOT NULL REFERENCES captures(id) ON DELETE CASCADE,
  target_capture_id  UUID NOT NULL REFERENCES captures(id) ON DELETE CASCADE,
  reasoning          TEXT NOT NULL,
  strength           FLOAT CHECK (strength >= 0 AND strength <= 1),
  status             connection_status DEFAULT 'pending',
  created_at         TIMESTAMPTZ DEFAULT now(),
  resolved_at        TIMESTAMPTZ
);

CREATE INDEX idx_connections_feed ON connections(user_id, status, created_at DESC);
CREATE INDEX idx_connections_source ON connections(source_capture_id);
CREATE INDEX idx_connections_target ON connections(target_capture_id);
```

### 2.6 chat_sessions & chat_messages

Conversational interface over the knowledge landscape.

```sql
CREATE TABLE chat_sessions (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES profiles(id),
  title      TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE chat_messages (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id          UUID NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
  user_id             UUID NOT NULL REFERENCES profiles(id),
  role                TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content             TEXT NOT NULL,
  context_capture_ids UUID[],
  created_at          TIMESTAMPTZ DEFAULT now()
);
```

### 2.7 syntheses

AI-generated thematic insights across multiple captures.

```sql
CREATE TYPE synthesis_status AS ENUM ('pending', 'committed', 'dismissed');

CREATE TABLE syntheses (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            UUID NOT NULL REFERENCES profiles(id),
  type               TEXT NOT NULL DEFAULT 'synthesis',
  content            TEXT NOT NULL,
  source_capture_ids UUID[],
  status             synthesis_status DEFAULT 'pending',
  created_at         TIMESTAMPTZ DEFAULT now()
);
```

### 2.8 processing_jobs

Tracks async pipeline execution for observability and frontend status.

```sql
CREATE TYPE job_type AS ENUM ('extract', 'embed', 'connect', 'synthesize');
CREATE TYPE job_status AS ENUM ('queued', 'running', 'done', 'error');

CREATE TABLE processing_jobs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES profiles(id),
  capture_id    UUID REFERENCES captures(id),
  type          job_type NOT NULL,
  status        job_status DEFAULT 'queued',
  error_message TEXT,
  metadata      JSONB,
  created_at    TIMESTAMPTZ DEFAULT now(),
  completed_at  TIMESTAMPTZ
);

CREATE INDEX idx_jobs_queue ON processing_jobs(status, created_at);
```

---

## 3. API Endpoints

FastAPI async server. All endpoints require Supabase JWT auth (via `Authorization: Bearer <token>` header). The backend validates the JWT against Supabase and extracts `user_id`.

### 3.1 Captures

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/captures` | Create a new capture. Accepts `{ raw_content, type }`. Returns capture with `status: pending`. Triggers processing pipeline in background. |
| `GET` | `/api/captures` | List user's captures. Supports `?status=`, `?type=`, `?limit=`, `?offset=`, `?sort=`. |
| `GET` | `/api/captures/{id}` | Get single capture with concepts and connections. |
| `DELETE` | `/api/captures/{id}` | Hard-delete a capture. Cascades to capture_concepts and connections via ON DELETE CASCADE. Dangling UUIDs in syntheses.source_capture_ids are acceptable (no FK on array elements). |

### 3.2 Feed

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/feed` | Returns paginated feed. Supports `?limit=`, `?cursor=` (cursor-based pagination). |

**Feed response shape:** A polymorphic list with a `type` discriminator:

```json
{
  "items": [
    { "type": "capture", "data": { /* capture object */ }, "sort_key": "2026-04-03T..." },
    { "type": "connection", "data": { /* connection + both captures */ }, "sort_key": "2026-04-03T..." },
    { "type": "synthesis", "data": { /* synthesis object */ }, "sort_key": "2026-04-03T..." },
    { "type": "job", "data": { /* processing_job object */ }, "sort_key": "2026-04-03T..." }
  ],
  "next_cursor": "...",
  "has_more": true
}
```

**Interleaving strategy:** Application-level merge. Query each table separately (captures, pending connections, pending syntheses, active jobs), merge into a single list sorted by `created_at` DESC, then apply cursor-based pagination. Pending connections and syntheses are boosted to appear near the top (within the last 24h window) so the user sees actionable items first.

### 3.3 Connections

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/connections` | List connections. Supports `?status=pending`. |
| `POST` | `/api/connections/{id}/commit` | Commit a connection (user confirms it's valuable). |
| `POST` | `/api/connections/{id}/dismiss` | Dismiss a connection. |

### 3.4 Syntheses

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/syntheses/{id}/commit` | Commit a synthesis (user finds it valuable). |
| `POST` | `/api/syntheses/{id}/dismiss` | Dismiss a synthesis. |

### 3.5 Chat

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/chat/sessions` | Create new chat session. |
| `GET` | `/api/chat/sessions` | List user's chat sessions. |
| `POST` | `/api/chat/sessions/{id}/messages` | Send a message. Returns AI response streamed via SSE. Event format: `data: {"token": "...", "done": false}` per chunk, final event: `data: {"token": "", "done": true, "message_id": "..."}`. |
| `GET` | `/api/chat/sessions/{id}/messages` | Get message history. |

### 3.6 Search

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/search?q=` | Semantic search across captures and concepts. Embeds the query, runs pgvector similarity, returns ranked results. |

### 3.7 Profile

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/profile` | Get current user's profile. |
| `PUT` | `/api/profile` | Update profile (craft, niche, focus, questions). |

### 3.8 Processing Status

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/jobs` | List active/recent processing jobs for the user. |

---

## 4. LangGraph Agent Architecture

### 4.1 Capture Processing Graph

The main pipeline. Triggered when a new capture is created via `POST /api/captures`.

```
START (new capture)
  │
  ▼
[Type Router] ─── detect input type
  │
  ├──▶ [Text Extractor]  ── clean, structure, extract title
  ├──▶ [URL Extractor]   ── fetch page, parse HTML, extract article content
  ├──▶ [Image Extractor] ── Claude vision: describe + OCR
  └──▶ [Voice Extractor] ── Whisper API: transcribe + clean
  │
  ▼ processed_content saved
  │
  ┌─── parallel ───┐
  │                 │
  ▼                 ▼
[Embedder]    [Concept Identifier]
  │                 │
  │ vector(1536)    │ concepts[] + capture_concepts
  │ via OpenAI      │ via Claude
  └────────┬────────┘
           │
           ▼ both complete
           │
  [Connection Detector]
    1. pgvector cosine similarity → top 10 nearest captures
    2. Shared concepts boost ranking
    3. Claude evaluates top candidates
    4. Generates reasoning for each valid connection
    5. Creates connection records (status: pending)
           │
           ▼
  END ── update capture status → 'ready'
       ── Supabase Realtime notifies frontend
```

### 4.2 LangGraph State Schema

```python
from typing import TypedDict, Optional
from langgraph.graph import StateGraph

class CaptureState(TypedDict):
    capture_id: str
    user_id: str
    raw_content: str
    capture_type: str  # text | url | voice | image
    processed_content: Optional[str]
    title: Optional[str]
    category: Optional[str]  # note | reference | reflection — assigned by extractor
    source: Optional[str]
    domain: Optional[str]
    embedding: Optional[list[float]]
    concepts: Optional[list[dict]]  # [{name, description, relevance}]
    connections: Optional[list[dict]]  # [{target_id, reasoning, strength}]
    error: Optional[str]
```

### 4.3 Node Implementations

**Type Router** — Pure Python, no LLM call. Detects URLs via regex, checks MIME type for images, routes accordingly.

**Text Extractor** — Claude call. Prompt: extract a title, clean up the content, preserve the user's voice. Minimal transformation.

**URL Extractor** — Fetches the URL (via `httpx`), extracts readable content (via `readability-lxml` or `trafilatura`), then Claude summarizes + extracts title. Stores domain separately.

**Image Extractor** — Claude vision API. Describes the image, extracts any text via OCR, generates a title.

**Voice Extractor** — OpenAI Whisper API for transcription, then Claude cleans up filler words and structures the text.

**Embedder** — OpenAI `text-embedding-3-small` API call on `processed_content`. Stores vector in `captures.embedding`.

**Concept Identifier** — Claude call. Prompt: given this content and the user's craft context, identify 2-5 key concepts. Deduplication strategy for matching existing concepts:
1. Exact name match (case-insensitive) → reuse existing concept, increment `occurrence_count`.
2. Embedding cosine similarity > 0.85 against existing concept embeddings → Claude decides if they're the same concept (e.g., "BFT" vs "Byzantine Fault Tolerance"). If yes, reuse; if no, create new.
3. No match → create new concept with embedding.
This is a critical quality gate — the concept graph's usefulness depends on consistent deduplication.

**Connection Detector** — Two-phase:
1. **Retrieval**: pgvector cosine similarity on the new capture's embedding → top 10 candidates. Boost score for shared concepts.
2. **Evaluation**: Claude receives the new capture + each candidate. Prompt: is there a meaningful, non-obvious connection? If yes, explain why in 1-2 sentences. Only create connections with strength > 0.6.

### 4.4 Chat Agent (Standalone)

Not part of the capture pipeline. Invoked by `POST /api/chat/sessions/{id}/messages`.

```
User message arrives
  │
  ▼
[Embed query] → pgvector search → top 5 relevant captures
  │
  ▼
[Build context] ── user profile + relevant captures + chat history
  │
  ▼
[Claude] ── generate response grounded in user's knowledge
  │         ── never invent facts not in the landscape
  │         ── reference specific captures when relevant
  ▼
Store message + return (streamed via SSE)
```

### 4.5 Synthesis Agent (Standalone)

Triggered periodically — after every N captures, or on a schedule.

```
[Gather recent captures + connections] → last 24h or last 10 captures
  │
  ▼
[Claude] ── identify emerging themes, patterns, or contradictions
         ── generate a short synthesis note
         ── reference source captures
  │
  ▼
Create synthesis record (status: pending) → surfaces in feed
```

---

## 5. Project Structure

```
lumen-mindscape/
├── src/                        # React frontend (existing)
├── backend/
│   ├── main.py                 # FastAPI app entry point
│   ├── config.py               # Settings (env vars, API keys)
│   ├── auth.py                 # Supabase JWT validation
│   ├── database.py             # Supabase client setup
│   │
│   ├── api/
│   │   ├── __init__.py
│   │   ├── captures.py         # Capture CRUD endpoints
│   │   ├── feed.py             # Feed endpoint
│   │   ├── connections.py      # Connection commit/dismiss
│   │   ├── chat.py             # Chat sessions + messages
│   │   ├── search.py           # Semantic search
│   │   └── profile.py          # Profile CRUD
│   │
│   ├── agents/
│   │   ├── __init__.py
│   │   ├── capture_graph.py    # LangGraph capture processing pipeline
│   │   ├── nodes/
│   │   │   ├── __init__.py
│   │   │   ├── router.py       # Type detection router
│   │   │   ├── extractors.py   # Text, URL, Image, Voice extractors
│   │   │   ├── embedder.py     # OpenAI embedding node
│   │   │   ├── concepts.py     # Concept identification node
│   │   │   └── connections.py  # Connection detection node
│   │   ├── chat_agent.py       # Chat agent graph
│   │   └── synthesis_agent.py  # Synthesis agent graph
│   │
│   ├── models/
│   │   ├── __init__.py
│   │   └── schemas.py          # Pydantic models for API request/response
│   │
│   └── requirements.txt
│
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql  # All table definitions
│
└── docs/
```

---

## 6. Key Dependencies (Python)

```
fastapi
uvicorn[standard]
httpx
supabase
anthropic
openai
langgraph
langchain-anthropic
langchain-openai
pydantic
python-dotenv
trafilatura          # URL content extraction
readability-lxml     # Fallback URL extraction
```

---

## 7. Realtime & Frontend Integration

The React frontend connects to Supabase Realtime to subscribe to changes:

- **captures table** — when `status` changes from `processing` → `ready`, update the feed card (remove loading state).
- **connections table** — when a new row with `status: pending` appears, show a ConnectionCard in the feed.
- **syntheses table** — when a new row appears, show an AISynthesisCard.
- **processing_jobs table** — drive the JobCard loading indicators.

The frontend uses the existing React Query setup for API calls to FastAPI, and Supabase JS client for realtime subscriptions.

---

## 8. Auth Flow

1. Frontend uses Supabase Auth (email/password or OAuth) to get a JWT.
2. JWT is sent to FastAPI in `Authorization: Bearer <token>` header.
3. FastAPI validates the JWT against Supabase's JWKS endpoint.
4. `user_id` is extracted from the JWT claims and used for all queries.
5. Supabase RLS policies ensure data isolation at the database level as a second layer.

---

## 9. Error Handling

- If any LangGraph node fails, the capture's `status` is set to `error` and the `processing_jobs` record logs the error message.
- The frontend shows the error state on the capture card with a retry option.
- Retry triggers the pipeline again from the failed step (LangGraph supports checkpointing).
- Rate limiting on API endpoints via FastAPI middleware:
  - Read endpoints (GET): 60 req/min per user.
  - Write endpoints (POST/PUT/DELETE): 30 req/min per user.
  - `POST /api/captures`: 15 req/min per user (triggers expensive LLM pipeline).
- CORS: FastAPI `CORSMiddleware` configured to allow the Vite dev server origin (`http://localhost:8080`) and the production frontend domain.

---

## 10. Testing Strategy

- **Unit tests**: Each LangGraph node tested in isolation with mocked LLM responses.
- **Integration tests**: Full pipeline test with a test Supabase instance.
- **API tests**: FastAPI TestClient for endpoint validation.
- **Frontend**: Existing Vitest + Playwright setup for UI testing against mocked API.

---

## 11. MVP Scope

For the first working version, implement in this order:

1. **Database schema** — Supabase migration
2. **Auth** — Supabase auth + FastAPI JWT validation
3. **Capture CRUD** — POST/GET captures (no processing yet)
4. **Text extraction pipeline** — LangGraph graph for text captures only
5. **Embedding + search** — pgvector storage and semantic search
6. **Concept identification** — Tag captures with concepts
7. **Connection detection** — The killer feature
8. **Feed endpoint** — Interleaved feed of captures + connections
9. **Chat agent** — Conversational interface
10. **URL extraction** — Extend pipeline for URLs
11. **Synthesis agent** — Periodic insights

Image and voice extraction are post-MVP.
