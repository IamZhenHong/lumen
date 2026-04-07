# Lumen Backend v2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Clean rewrite of the Lumen backend with LangGraph pipeline, Supabase JWT auth, Claude reasoning, all 5 power functions, and Supabase Realtime.

**Architecture:** FastAPI server with LangGraph agent graphs for capture processing and power functions. Supabase Postgres + pgvector for storage and vector search. Claude for reasoning, OpenAI for embeddings. All endpoints JWT-authenticated. Background processing via asyncio tasks.

**Tech Stack:** Python 3.13, FastAPI, LangGraph, Supabase, Anthropic SDK, OpenAI SDK, numpy, scikit-learn, scipy, sse-starlette

**Spec:** `docs/superpowers/specs/2026-04-07-lumen-backend-v2-design.md`

---

## File Structure

```
lumen-backend-v2/
├── main.py                         # FastAPI app, routers, CORS, health check
├── config.py                       # Env vars, constants, thresholds
├── auth.py                         # Supabase JWT validation dependency
├── database.py                     # Supabase client singleton
├── requirements.txt                # Python dependencies
├── .env.example                    # Env var template
├── start.sh                        # Dev startup script
│
├── api/
│   ├── __init__.py
│   ├── profile.py                  # GET/PUT /api/profile
│   ├── captures.py                 # CRUD /api/captures
│   ├── feed.py                     # GET /api/feed
│   ├── connections.py              # GET + commit/dismiss /api/connections
│   ├── syntheses.py                # commit/dismiss /api/syntheses
│   ├── chat.py                     # sessions + messages /api/chat
│   ├── search.py                   # GET /api/search
│   ├── power_functions.py          # POST /api/power-functions/*
│   └── jobs.py                     # GET /api/jobs
│
├── agents/
│   ├── __init__.py
│   ├── capture_graph.py            # LangGraph capture processing pipeline
│   ├── nodes/
│   │   ├── __init__.py
│   │   ├── router.py               # Type detection (pure Python)
│   │   ├── extractors.py           # Text + URL extractors
│   │   ├── embedder.py             # OpenAI embedding node
│   │   ├── concepts.py             # Concept identification + dedup
│   │   └── connections.py          # Connection detection (Bridge)
│   ├── chat_agent.py               # Chat agent
│   ├── synthesis_agent.py          # Coherence detection
│   ├── articulation_agent.py       # Articulation detection
│   ├── edge_agent.py               # Edge/gap detection
│   └── encounter_agent.py          # Illuminating encounter
│
├── graph/
│   ├── __init__.py                 # Public interface
│   └── traversal.py                # BFS, shortest path, bridge nodes, neighborhood
│
├── lib/
│   ├── __init__.py
│   ├── embeddings.py               # embed_text() / embed_texts()
│   ├── llm.py                      # call_llm() / call_llm_json() / stream_llm()
│   └── encounter_library.py        # 40 curated concepts
│
├── models/
│   ├── __init__.py
│   └── schemas.py                  # Pydantic request/response models
│
├── jobs/
│   └── scheduler.py                # Scheduled power function execution
│
├── scripts/
│   ├── seed.py                     # Seed test data
│   └── run_power_functions.py      # Evaluate power functions
│
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql  # All tables, indexes, RPC, RLS
│
└── tests/
    ├── conftest.py                 # Shared fixtures
    ├── test_auth.py
    ├── test_profile.py
    ├── test_captures.py
    ├── test_feed.py
    ├── test_connections.py
    ├── test_syntheses.py
    ├── test_chat.py
    ├── test_search.py
    ├── test_nodes/
    │   ├── test_router.py
    │   ├── test_extractors.py
    │   ├── test_embedder.py
    │   ├── test_concepts.py
    │   └── test_connections.py
    ├── test_graph.py
    ├── test_power_functions/
    │   ├── test_bridge.py
    │   ├── test_coherence.py
    │   ├── test_articulation.py
    │   ├── test_edge.py
    │   └── test_encounter.py
    └── test_schemas.py
```

---

## Task 1: Project Scaffold + Config + Database Client

**Files:**
- Create: `lumen-backend-v2/requirements.txt`
- Create: `lumen-backend-v2/.env.example`
- Create: `lumen-backend-v2/config.py`
- Create: `lumen-backend-v2/database.py`
- Create: `lumen-backend-v2/main.py`
- Create: `lumen-backend-v2/start.sh`
- Create: `lumen-backend-v2/tests/conftest.py`

- [ ] **Step 1: Create project directory and venv**

```bash
cd /Users/zhenhongseng/projects/lumen
mkdir -p lumen-backend-v2
cd lumen-backend-v2
python3 -m venv venv
source venv/bin/activate
```

- [ ] **Step 2: Create requirements.txt**

```
fastapi>=0.115
uvicorn[standard]>=0.34
httpx>=0.28
supabase>=2
anthropic>=0.52
openai>=1.82
langgraph>=0.4
langchain-anthropic>=0.4
langchain-openai>=0.4
pydantic>=2
python-dotenv>=1.2
numpy>=2
scikit-learn>=1.8
scipy>=1.17
sse-starlette>=2
trafilatura>=2
PyJWT>=2.10
pytest>=8
pytest-asyncio>=0.25
```

- [ ] **Step 3: Install dependencies**

```bash
pip install -r requirements.txt
```

- [ ] **Step 4: Create .env.example**

```
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=your-service-role-key
SUPABASE_JWT_SECRET=your-jwt-secret
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
```

- [ ] **Step 5: Create config.py**

```python
import os
from dotenv import load_dotenv

load_dotenv()

# External services
SUPABASE_URL = os.environ["SUPABASE_URL"]
SUPABASE_SERVICE_KEY = os.environ["SUPABASE_SERVICE_KEY"]
SUPABASE_JWT_SECRET = os.environ["SUPABASE_JWT_SECRET"]
OPENAI_API_KEY = os.environ["OPENAI_API_KEY"]
ANTHROPIC_API_KEY = os.environ["ANTHROPIC_API_KEY"]

# Models
EMBEDDING_MODEL = "text-embedding-3-small"
EMBEDDING_DIMS = 1536
LLM_MODEL = "claude-sonnet-4-20250514"

# Power function thresholds
BRIDGE_SIMILARITY_THRESHOLD = 0.72
BRIDGE_MIN_CANDIDATES = 3
BRIDGE_TOP_CANDIDATES = 8
BRIDGE_MIN_STRENGTH = 0.6

COHERENCE_DBSCAN_EPS = 0.35
COHERENCE_DBSCAN_MIN_SAMPLES = 3
COHERENCE_MIN_CAPTURES_PER_CLUSTER = 3

ARTICULATION_SIMILARITY_THRESHOLD = 0.70
ARTICULATION_MIN_CAPTURES = 5
ARTICULATION_CONFIDENCE_GATE = 0.7

EDGE_MIN_COMMITTED_CAPTURES = 10
EDGE_DOMAIN_AREAS = 15
EDGE_MAX_GAPS = 5

ENCOUNTER_TOP_CANDIDATES = 3
ENCOUNTER_MIN_SCORE = 7

CONCEPT_DEDUP_THRESHOLD = 0.85

# CORS
CORS_ORIGINS = ["http://localhost:5173", "http://localhost:8080"]
```

- [ ] **Step 6: Create database.py**

```python
from supabase import create_client, Client
import config

_supabase: Client | None = None


def get_supabase() -> Client:
    global _supabase
    if _supabase is None:
        _supabase = create_client(config.SUPABASE_URL, config.SUPABASE_SERVICE_KEY)
    return _supabase
```

- [ ] **Step 7: Create main.py with health check**

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import config

app = FastAPI(title="Lumen API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health():
    return {"status": "ok", "version": "2.0.0"}
```

- [ ] **Step 8: Create start.sh**

```bash
#!/bin/bash
set -e
cd "$(dirname "$0")"
source venv/bin/activate

if [ ! -f .env ]; then
  echo "ERROR: .env file not found. Copy .env.example to .env and fill in your keys."
  exit 1
fi

source .env

echo "=== Lumen Backend v2 ==="
echo "Starting server on http://localhost:8000"
echo "API docs: http://localhost:8000/docs"
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

```bash
chmod +x start.sh
```

- [ ] **Step 9: Create tests/conftest.py**

```python
import pytest
from fastapi.testclient import TestClient
from main import app


@pytest.fixture
def client():
    return TestClient(app)
```

- [ ] **Step 10: Write and run health check test**

Create `tests/test_health.py`:

```python
def test_health(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "version": "2.0.0"}
```

Run: `pytest tests/test_health.py -v`
Expected: PASS

- [ ] **Step 11: Commit**

```bash
git add -A
git commit -m "feat: scaffold lumen-backend-v2 with config, database client, health check"
```

---

## Task 2: Database Schema Migration

**Files:**
- Create: `lumen-backend-v2/supabase/migrations/001_initial_schema.sql`

- [ ] **Step 1: Create the migration file**

```sql
-- Lumen Backend v2 Schema
-- Run this in the Supabase SQL editor

-- Enable pgvector
CREATE EXTENSION IF NOT EXISTS vector;

-- 1. profiles
CREATE TABLE profiles (
  id              UUID PRIMARY KEY REFERENCES auth.users(id),
  craft           TEXT NOT NULL,
  niche           TEXT,
  current_focus   TEXT,
  open_questions  TEXT[],
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- 2. captures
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

CREATE INDEX idx_captures_user_time ON captures(user_id, created_at DESC);
CREATE INDEX idx_captures_embedding ON captures USING hnsw (embedding vector_cosine_ops);
CREATE INDEX idx_captures_status ON captures(user_id, status);

ALTER TABLE captures ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own captures" ON captures FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own captures" ON captures FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own captures" ON captures FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own captures" ON captures FOR DELETE USING (auth.uid() = user_id);

-- 3. concepts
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

ALTER TABLE concepts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own concepts" ON concepts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own concepts" ON concepts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own concepts" ON concepts FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own concepts" ON concepts FOR DELETE USING (auth.uid() = user_id);

-- 4. capture_concepts
CREATE TABLE capture_concepts (
  capture_id UUID REFERENCES captures(id) ON DELETE CASCADE,
  concept_id UUID REFERENCES concepts(id) ON DELETE CASCADE,
  relevance  FLOAT CHECK (relevance >= 0 AND relevance <= 1),
  PRIMARY KEY (capture_id, concept_id)
);

ALTER TABLE capture_concepts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own capture_concepts" ON capture_concepts FOR SELECT
  USING (EXISTS (SELECT 1 FROM captures WHERE captures.id = capture_id AND captures.user_id = auth.uid()));
CREATE POLICY "Users can insert own capture_concepts" ON capture_concepts FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM captures WHERE captures.id = capture_id AND captures.user_id = auth.uid()));
CREATE POLICY "Users can delete own capture_concepts" ON capture_concepts FOR DELETE
  USING (EXISTS (SELECT 1 FROM captures WHERE captures.id = capture_id AND captures.user_id = auth.uid()));

-- 5. connections
CREATE TYPE connection_type_enum AS ENUM ('semantic', 'structural', 'extends', 'contradicts', 'instances_of', 'parallel');
CREATE TYPE connection_status AS ENUM ('pending', 'committed', 'dismissed');

CREATE TABLE connections (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            UUID NOT NULL REFERENCES profiles(id),
  source_capture_id  UUID NOT NULL REFERENCES captures(id) ON DELETE CASCADE,
  target_capture_id  UUID NOT NULL REFERENCES captures(id) ON DELETE CASCADE,
  connection_type    connection_type_enum NOT NULL DEFAULT 'semantic',
  reasoning          TEXT NOT NULL,
  strength           FLOAT CHECK (strength >= 0 AND strength <= 1),
  status             connection_status DEFAULT 'pending',
  created_at         TIMESTAMPTZ DEFAULT now(),
  resolved_at        TIMESTAMPTZ
);

CREATE INDEX idx_connections_feed ON connections(user_id, status, created_at DESC);
CREATE INDEX idx_connections_source ON connections(source_capture_id);
CREATE INDEX idx_connections_target ON connections(target_capture_id);

ALTER TABLE connections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own connections" ON connections FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own connections" ON connections FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own connections" ON connections FOR UPDATE USING (auth.uid() = user_id);

-- 6. syntheses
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

CREATE INDEX idx_syntheses_feed ON syntheses(user_id, status, created_at DESC);

ALTER TABLE syntheses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own syntheses" ON syntheses FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own syntheses" ON syntheses FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own syntheses" ON syntheses FOR UPDATE USING (auth.uid() = user_id);

-- 7. chat_sessions
CREATE TABLE chat_sessions (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES profiles(id),
  title      TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE chat_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own sessions" ON chat_sessions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own sessions" ON chat_sessions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own sessions" ON chat_sessions FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own sessions" ON chat_sessions FOR DELETE USING (auth.uid() = user_id);

-- 8. chat_messages
CREATE TABLE chat_messages (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id          UUID NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
  user_id             UUID NOT NULL REFERENCES profiles(id),
  role                TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content             TEXT NOT NULL,
  context_capture_ids UUID[],
  created_at          TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own messages" ON chat_messages FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own messages" ON chat_messages FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 9. processing_jobs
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
CREATE INDEX idx_jobs_user ON processing_jobs(user_id, created_at DESC);

ALTER TABLE processing_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own jobs" ON processing_jobs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own jobs" ON processing_jobs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own jobs" ON processing_jobs FOR UPDATE USING (auth.uid() = user_id);

-- 10. RPC Functions
CREATE OR REPLACE FUNCTION match_captures(
  query_embedding vector(1536),
  match_user_id UUID,
  match_limit INT DEFAULT 10
) RETURNS TABLE (id UUID, similarity FLOAT) AS $$
  SELECT captures.id, 1 - (captures.embedding <=> query_embedding) AS similarity
  FROM captures
  WHERE captures.user_id = match_user_id
    AND captures.status = 'ready'
    AND captures.embedding IS NOT NULL
  ORDER BY captures.embedding <=> query_embedding
  LIMIT match_limit;
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION match_concepts(
  query_embedding vector(1536),
  match_user_id UUID,
  exclude_capture_id UUID DEFAULT NULL,
  match_threshold FLOAT DEFAULT 0.65,
  match_limit INT DEFAULT 10
) RETURNS TABLE (id UUID, name TEXT, similarity FLOAT) AS $$
  SELECT c.id, c.name, 1 - (c.embedding <=> query_embedding) AS similarity
  FROM concepts c
  WHERE c.user_id = match_user_id
    AND c.embedding IS NOT NULL
    AND (exclude_capture_id IS NULL OR c.id NOT IN (
      SELECT cc.concept_id FROM capture_concepts cc WHERE cc.capture_id = exclude_capture_id
    ))
    AND 1 - (c.embedding <=> query_embedding) > match_threshold
  ORDER BY c.embedding <=> query_embedding
  LIMIT match_limit;
$$ LANGUAGE sql STABLE;

-- Enable realtime for key tables
ALTER PUBLICATION supabase_realtime ADD TABLE captures;
ALTER PUBLICATION supabase_realtime ADD TABLE connections;
ALTER PUBLICATION supabase_realtime ADD TABLE syntheses;
ALTER PUBLICATION supabase_realtime ADD TABLE processing_jobs;
```

- [ ] **Step 2: Commit**

```bash
git add supabase/
git commit -m "feat: add database schema migration with all tables, indexes, RLS, and RPC"
```

---

## Task 3: Auth Middleware + Pydantic Models

**Files:**
- Create: `lumen-backend-v2/auth.py`
- Create: `lumen-backend-v2/models/__init__.py`
- Create: `lumen-backend-v2/models/schemas.py`
- Create: `lumen-backend-v2/tests/test_auth.py`

- [ ] **Step 1: Write auth test**

Create `tests/test_auth.py`:

```python
import jwt
import pytest
from unittest.mock import patch
from fastapi import FastAPI, Depends
from fastapi.testclient import TestClient
from auth import get_current_user_id

app = FastAPI()


@app.get("/test-auth")
async def test_auth_endpoint(user_id: str = Depends(get_current_user_id)):
    return {"user_id": user_id}


client = TestClient(app)

TEST_USER_ID = "550e8400-e29b-41d4-a716-446655440000"
TEST_SECRET = "test-secret-key-for-jwt-validation"


def make_token(payload: dict) -> str:
    return jwt.encode(payload, TEST_SECRET, algorithm="HS256")


@patch("auth.config.SUPABASE_JWT_SECRET", TEST_SECRET)
def test_valid_token():
    token = make_token({"sub": TEST_USER_ID, "role": "authenticated"})
    response = client.get("/test-auth", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    assert response.json()["user_id"] == TEST_USER_ID


def test_missing_token():
    response = client.get("/test-auth")
    assert response.status_code == 401


@patch("auth.config.SUPABASE_JWT_SECRET", TEST_SECRET)
def test_invalid_token():
    response = client.get("/test-auth", headers={"Authorization": "Bearer garbage"})
    assert response.status_code == 401


@patch("auth.config.SUPABASE_JWT_SECRET", TEST_SECRET)
def test_missing_sub_claim():
    token = make_token({"role": "authenticated"})
    response = client.get("/test-auth", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 401
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pytest tests/test_auth.py -v`
Expected: FAIL (auth module doesn't exist)

- [ ] **Step 3: Create auth.py**

```python
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import config

security = HTTPBearer()


async def get_current_user_id(
    credentials: HTTPAuthorizationCredentials = Depends(security),
) -> str:
    token = credentials.credentials
    try:
        payload = jwt.decode(
            token,
            config.SUPABASE_JWT_SECRET,
            algorithms=["HS256"],
            options={"verify_aud": False},
        )
    except jwt.PyJWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token",
        )
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token missing user ID",
        )
    return user_id
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pytest tests/test_auth.py -v`
Expected: PASS (all 4 tests)

- [ ] **Step 5: Create models/schemas.py with Pydantic models**

Create `models/__init__.py` (empty file).

Create `models/schemas.py`:

```python
from pydantic import BaseModel, Field
from enum import Enum


# --- Enums ---

class CaptureType(str, Enum):
    text = "text"
    url = "url"
    voice = "voice"
    image = "image"


class CaptureCategory(str, Enum):
    note = "note"
    reference = "reference"
    reflection = "reflection"
    uncategorized = "uncategorized"


class CaptureStatus(str, Enum):
    pending = "pending"
    processing = "processing"
    ready = "ready"
    error = "error"


class ConnectionType(str, Enum):
    semantic = "semantic"
    structural = "structural"
    extends = "extends"
    contradicts = "contradicts"
    instances_of = "instances_of"
    parallel = "parallel"


class ConnectionStatus(str, Enum):
    pending = "pending"
    committed = "committed"
    dismissed = "dismissed"


class SynthesisStatus(str, Enum):
    pending = "pending"
    committed = "committed"
    dismissed = "dismissed"


# --- Profile ---

class ProfileResponse(BaseModel):
    id: str
    craft: str
    niche: str | None = None
    current_focus: str | None = None
    open_questions: list[str] = []


class ProfileUpdate(BaseModel):
    craft: str | None = None
    niche: str | None = None
    current_focus: str | None = None
    open_questions: list[str] | None = None


# --- Captures ---

class CaptureCreate(BaseModel):
    raw_content: str
    type: CaptureType = CaptureType.text


class CaptureResponse(BaseModel):
    id: str
    user_id: str
    type: CaptureType
    category: CaptureCategory
    raw_content: str
    processed_content: str | None = None
    title: str | None = None
    source: str | None = None
    domain: str | None = None
    status: CaptureStatus
    created_at: str
    updated_at: str
    concepts: list[dict] = []
    connections: list[dict] = []


class CaptureCreateResponse(BaseModel):
    id: str
    status: CaptureStatus


# --- Feed ---

class FeedItem(BaseModel):
    type: str  # "capture", "connection", "synthesis", "job"
    data: dict
    sort_key: str


class FeedResponse(BaseModel):
    items: list[FeedItem]
    next_cursor: str | None = None
    has_more: bool = False


# --- Connections ---

class ConnectionResponse(BaseModel):
    id: str
    user_id: str
    source_capture_id: str
    target_capture_id: str
    connection_type: ConnectionType
    reasoning: str
    strength: float
    status: ConnectionStatus
    created_at: str
    resolved_at: str | None = None
    source_capture: dict | None = None
    target_capture: dict | None = None


# --- Syntheses ---

class SynthesisResponse(BaseModel):
    id: str
    user_id: str
    type: str
    content: str
    source_capture_ids: list[str] = []
    status: SynthesisStatus
    created_at: str


# --- Chat ---

class ChatSessionCreate(BaseModel):
    title: str | None = None


class ChatSessionResponse(BaseModel):
    id: str
    user_id: str
    title: str | None = None
    created_at: str
    updated_at: str


class ChatMessageSend(BaseModel):
    content: str
    context_capture_ids: list[str] = []


class ChatMessageResponse(BaseModel):
    id: str
    session_id: str
    role: str
    content: str
    context_capture_ids: list[str] = []
    created_at: str


# --- Search ---

class SearchResult(BaseModel):
    id: str
    title: str | None = None
    processed_content: str | None = None
    similarity: float
    type: str  # "capture" or "concept"


class SearchResponse(BaseModel):
    results: list[SearchResult]
    query: str
    count: int


# --- Power Functions ---

class BridgeRequest(BaseModel):
    capture_id: str


# --- Jobs ---

class JobResponse(BaseModel):
    id: str
    user_id: str
    capture_id: str | None = None
    type: str
    status: str
    error_message: str | None = None
    metadata: dict | None = None
    created_at: str
    completed_at: str | None = None
```

- [ ] **Step 6: Write schema test**

Create `tests/test_schemas.py`:

```python
from models.schemas import (
    CaptureCreate, CaptureType, ProfileUpdate, ChatMessageSend, BridgeRequest,
)


def test_capture_create_defaults():
    c = CaptureCreate(raw_content="hello world")
    assert c.type == CaptureType.text
    assert c.raw_content == "hello world"


def test_capture_create_url():
    c = CaptureCreate(raw_content="https://example.com", type="url")
    assert c.type == CaptureType.url


def test_profile_update_partial():
    p = ProfileUpdate(craft="design")
    assert p.craft == "design"
    assert p.niche is None


def test_chat_message_send():
    m = ChatMessageSend(content="hello", context_capture_ids=["abc"])
    assert m.content == "hello"
    assert m.context_capture_ids == ["abc"]


def test_bridge_request():
    b = BridgeRequest(capture_id="some-uuid")
    assert b.capture_id == "some-uuid"
```

- [ ] **Step 7: Run tests**

Run: `pytest tests/test_auth.py tests/test_schemas.py -v`
Expected: PASS (all tests)

- [ ] **Step 8: Commit**

```bash
git add auth.py models/ tests/test_auth.py tests/test_schemas.py
git commit -m "feat: add JWT auth middleware and Pydantic request/response models"
```

---

## Task 4: LLM + Embedding Utilities

**Files:**
- Create: `lumen-backend-v2/lib/__init__.py`
- Create: `lumen-backend-v2/lib/embeddings.py`
- Create: `lumen-backend-v2/lib/llm.py`

- [ ] **Step 1: Create lib/__init__.py (empty)**

- [ ] **Step 2: Create lib/embeddings.py**

```python
from openai import OpenAI
import config

_openai: OpenAI | None = None


def _get_openai() -> OpenAI:
    global _openai
    if _openai is None:
        _openai = OpenAI(api_key=config.OPENAI_API_KEY)
    return _openai


def embed_text(text: str) -> list[float]:
    client = _get_openai()
    response = client.embeddings.create(
        model=config.EMBEDDING_MODEL,
        input=text,
    )
    return response.data[0].embedding


def embed_texts(texts: list[str]) -> list[list[float]]:
    if not texts:
        return []
    client = _get_openai()
    response = client.embeddings.create(
        model=config.EMBEDDING_MODEL,
        input=texts,
    )
    return [item.embedding for item in sorted(response.data, key=lambda x: x.index)]
```

- [ ] **Step 3: Create lib/llm.py**

```python
from anthropic import Anthropic
from typing import Generator
import json
import config

_anthropic: Anthropic | None = None


def _get_anthropic() -> Anthropic:
    global _anthropic
    if _anthropic is None:
        _anthropic = Anthropic(api_key=config.ANTHROPIC_API_KEY)
    return _anthropic


def call_llm(system: str, user: str, max_tokens: int = 2048) -> str:
    client = _get_anthropic()
    response = client.messages.create(
        model=config.LLM_MODEL,
        max_tokens=max_tokens,
        system=system,
        messages=[{"role": "user", "content": user}],
    )
    return response.content[0].text


def call_llm_json(system: str, user: str, max_tokens: int = 2048) -> dict:
    client = _get_anthropic()
    response = client.messages.create(
        model=config.LLM_MODEL,
        max_tokens=max_tokens,
        system=system,
        messages=[{"role": "user", "content": user}],
    )
    text = response.content[0].text
    # Extract JSON from response — handle markdown code blocks
    if "```json" in text:
        text = text.split("```json")[1].split("```")[0]
    elif "```" in text:
        text = text.split("```")[1].split("```")[0]
    return json.loads(text.strip())


def stream_llm(
    system: str,
    messages: list[dict],
    max_tokens: int = 4096,
) -> Generator[str, None, None]:
    client = _get_anthropic()
    with client.messages.stream(
        model=config.LLM_MODEL,
        max_tokens=max_tokens,
        system=system,
        messages=messages,
    ) as stream:
        for text in stream.text_stream:
            yield text
```

- [ ] **Step 4: Commit**

```bash
git add lib/
git commit -m "feat: add LLM (Claude) and embedding (OpenAI) utility modules"
```

---

## Task 5: Profile API

**Files:**
- Create: `lumen-backend-v2/api/__init__.py`
- Create: `lumen-backend-v2/api/profile.py`
- Create: `lumen-backend-v2/tests/test_profile.py`
- Modify: `lumen-backend-v2/main.py`

- [ ] **Step 1: Write profile test**

Create `tests/test_profile.py`:

```python
import jwt
from unittest.mock import patch, MagicMock
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

TEST_USER_ID = "550e8400-e29b-41d4-a716-446655440000"
TEST_SECRET = "test-secret"

MOCK_PROFILE = {
    "id": TEST_USER_ID,
    "craft": "software design",
    "niche": "distributed systems",
    "current_focus": "consensus algorithms",
    "open_questions": ["How does Raft handle network partitions?"],
    "created_at": "2026-04-07T00:00:00+00:00",
    "updated_at": "2026-04-07T00:00:00+00:00",
}


def auth_header():
    token = jwt.encode({"sub": TEST_USER_ID}, TEST_SECRET, algorithm="HS256")
    return {"Authorization": f"Bearer {token}"}


@patch("auth.config.SUPABASE_JWT_SECRET", TEST_SECRET)
@patch("api.profile.get_supabase")
def test_get_profile(mock_db):
    mock_table = MagicMock()
    mock_table.select.return_value.eq.return_value.single.return_value.execute.return_value.data = MOCK_PROFILE
    mock_db.return_value.table.return_value = mock_table

    response = client.get("/api/profile", headers=auth_header())
    assert response.status_code == 200
    data = response.json()
    assert data["craft"] == "software design"
    assert data["niche"] == "distributed systems"


@patch("auth.config.SUPABASE_JWT_SECRET", TEST_SECRET)
@patch("api.profile.get_supabase")
def test_update_profile(mock_db):
    mock_table = MagicMock()
    updated = {**MOCK_PROFILE, "current_focus": "PBFT"}
    mock_table.update.return_value.eq.return_value.execute.return_value.data = [updated]
    mock_db.return_value.table.return_value = mock_table

    response = client.put(
        "/api/profile",
        json={"current_focus": "PBFT"},
        headers=auth_header(),
    )
    assert response.status_code == 200
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pytest tests/test_profile.py -v`
Expected: FAIL (api.profile doesn't exist)

- [ ] **Step 3: Create api/__init__.py (empty) and api/profile.py**

```python
from fastapi import APIRouter, Depends
from auth import get_current_user_id
from database import get_supabase
from models.schemas import ProfileResponse, ProfileUpdate

router = APIRouter()


@router.get("", response_model=ProfileResponse)
async def get_profile(user_id: str = Depends(get_current_user_id)):
    db = get_supabase()
    result = db.table("profiles").select("*").eq("id", user_id).single().execute()
    return result.data


@router.put("", response_model=ProfileResponse)
async def update_profile(
    body: ProfileUpdate,
    user_id: str = Depends(get_current_user_id),
):
    db = get_supabase()
    updates = body.model_dump(exclude_none=True)
    updates["updated_at"] = "now()"
    result = db.table("profiles").update(updates).eq("id", user_id).execute()
    return result.data[0]
```

- [ ] **Step 4: Register router in main.py**

Add to `main.py` after CORS middleware:

```python
from api.profile import router as profile_router

app.include_router(profile_router, prefix="/api/profile", tags=["profile"])
```

- [ ] **Step 5: Run test**

Run: `pytest tests/test_profile.py -v`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add api/ tests/test_profile.py main.py
git commit -m "feat: add profile GET/PUT endpoints with JWT auth"
```

---

## Task 6: Captures CRUD API

**Files:**
- Create: `lumen-backend-v2/api/captures.py`
- Create: `lumen-backend-v2/tests/test_captures.py`
- Modify: `lumen-backend-v2/main.py`

- [ ] **Step 1: Write captures test**

Create `tests/test_captures.py`:

```python
import jwt
from unittest.mock import patch, MagicMock, AsyncMock
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

TEST_USER_ID = "550e8400-e29b-41d4-a716-446655440000"
TEST_SECRET = "test-secret"
TEST_CAPTURE_ID = "660e8400-e29b-41d4-a716-446655440001"


def auth_header():
    token = jwt.encode({"sub": TEST_USER_ID}, TEST_SECRET, algorithm="HS256")
    return {"Authorization": f"Bearer {token}"}


MOCK_CAPTURE = {
    "id": TEST_CAPTURE_ID,
    "user_id": TEST_USER_ID,
    "type": "text",
    "category": "uncategorized",
    "raw_content": "Testing mental models in distributed systems",
    "processed_content": None,
    "title": None,
    "source": None,
    "domain": None,
    "status": "pending",
    "created_at": "2026-04-07T00:00:00+00:00",
    "updated_at": "2026-04-07T00:00:00+00:00",
}


@patch("auth.config.SUPABASE_JWT_SECRET", TEST_SECRET)
@patch("api.captures.process_capture_background", new_callable=AsyncMock)
@patch("api.captures.get_supabase")
def test_create_capture(mock_db, mock_process):
    mock_table = MagicMock()
    mock_table.insert.return_value.execute.return_value.data = [MOCK_CAPTURE]
    mock_db.return_value.table.return_value = mock_table

    response = client.post(
        "/api/captures",
        json={"raw_content": "Testing mental models in distributed systems"},
        headers=auth_header(),
    )
    assert response.status_code == 201
    data = response.json()
    assert data["id"] == TEST_CAPTURE_ID
    assert data["status"] == "pending"


@patch("auth.config.SUPABASE_JWT_SECRET", TEST_SECRET)
@patch("api.captures.get_supabase")
def test_list_captures(mock_db):
    mock_table = MagicMock()
    mock_table.select.return_value.eq.return_value.order.return_value.limit.return_value.execute.return_value.data = [MOCK_CAPTURE]
    mock_db.return_value.table.return_value = mock_table

    response = client.get("/api/captures", headers=auth_header())
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert data[0]["id"] == TEST_CAPTURE_ID


@patch("auth.config.SUPABASE_JWT_SECRET", TEST_SECRET)
@patch("api.captures.get_supabase")
def test_get_capture(mock_db):
    mock_table = MagicMock()
    mock_table.select.return_value.eq.return_value.eq.return_value.single.return_value.execute.return_value.data = MOCK_CAPTURE
    mock_db.return_value.table.return_value = mock_table

    response = client.get(f"/api/captures/{TEST_CAPTURE_ID}", headers=auth_header())
    assert response.status_code == 200
    assert response.json()["id"] == TEST_CAPTURE_ID


@patch("auth.config.SUPABASE_JWT_SECRET", TEST_SECRET)
@patch("api.captures.get_supabase")
def test_delete_capture(mock_db):
    mock_table = MagicMock()
    mock_table.delete.return_value.eq.return_value.eq.return_value.execute.return_value = MagicMock()
    mock_db.return_value.table.return_value = mock_table

    response = client.delete(f"/api/captures/{TEST_CAPTURE_ID}", headers=auth_header())
    assert response.status_code == 204
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pytest tests/test_captures.py -v`
Expected: FAIL

- [ ] **Step 3: Create api/captures.py**

```python
import asyncio
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from auth import get_current_user_id
from database import get_supabase
from models.schemas import CaptureCreate, CaptureCreateResponse, CaptureStatus

router = APIRouter()


async def process_capture_background(capture_id: str, user_id: str):
    """Placeholder — replaced by LangGraph pipeline in Task 8."""
    pass


@router.post("", response_model=CaptureCreateResponse, status_code=201)
async def create_capture(
    body: CaptureCreate,
    background_tasks: BackgroundTasks,
    user_id: str = Depends(get_current_user_id),
):
    db = get_supabase()
    row = {
        "user_id": user_id,
        "raw_content": body.raw_content,
        "type": body.type.value,
        "status": "pending",
    }
    result = db.table("captures").insert(row).execute()
    capture = result.data[0]
    background_tasks.add_task(process_capture_background, capture["id"], user_id)
    return CaptureCreateResponse(id=capture["id"], status=CaptureStatus.pending)


@router.get("")
async def list_captures(
    user_id: str = Depends(get_current_user_id),
    status: str | None = None,
    type: str | None = None,
    limit: int = 50,
    offset: int = 0,
):
    db = get_supabase()
    query = db.table("captures").select("*").eq("user_id", user_id)
    if status:
        query = query.eq("status", status)
    if type:
        query = query.eq("type", type)
    query = query.order("created_at", desc=True).limit(limit)
    result = query.execute()
    return result.data


@router.get("/{capture_id}")
async def get_capture(
    capture_id: str,
    user_id: str = Depends(get_current_user_id),
):
    db = get_supabase()
    result = (
        db.table("captures")
        .select("*")
        .eq("id", capture_id)
        .eq("user_id", user_id)
        .single()
        .execute()
    )
    if not result.data:
        raise HTTPException(status_code=404, detail="Capture not found")
    return result.data


@router.delete("/{capture_id}", status_code=204)
async def delete_capture(
    capture_id: str,
    user_id: str = Depends(get_current_user_id),
):
    db = get_supabase()
    db.table("captures").delete().eq("id", capture_id).eq("user_id", user_id).execute()
```

- [ ] **Step 4: Register router in main.py**

Add to `main.py`:

```python
from api.captures import router as captures_router

app.include_router(captures_router, prefix="/api/captures", tags=["captures"])
```

- [ ] **Step 5: Run tests**

Run: `pytest tests/test_captures.py -v`
Expected: PASS (all 4 tests)

- [ ] **Step 6: Commit**

```bash
git add api/captures.py tests/test_captures.py main.py
git commit -m "feat: add captures CRUD endpoints (POST, GET, GET/:id, DELETE)"
```

---

## Task 7: LangGraph Pipeline Nodes (Router, Text Extractor, Embedder, Concept Identifier)

**Files:**
- Create: `lumen-backend-v2/agents/__init__.py`
- Create: `lumen-backend-v2/agents/nodes/__init__.py`
- Create: `lumen-backend-v2/agents/nodes/router.py`
- Create: `lumen-backend-v2/agents/nodes/extractors.py`
- Create: `lumen-backend-v2/agents/nodes/embedder.py`
- Create: `lumen-backend-v2/agents/nodes/concepts.py`
- Create: `lumen-backend-v2/tests/test_nodes/test_router.py`

- [ ] **Step 1: Write router node test**

Create `tests/test_nodes/` directory and `tests/test_nodes/test_router.py`:

```python
from agents.nodes.router import detect_capture_type


def test_detect_text():
    assert detect_capture_type("Just a random thought about design") == "text"


def test_detect_url_http():
    assert detect_capture_type("https://example.com/article") == "url"


def test_detect_url_with_text():
    assert detect_capture_type("Check this out: https://example.com/article") == "url"


def test_detect_text_with_no_url():
    assert detect_capture_type("No links here, just vibes") == "text"
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pytest tests/test_nodes/test_router.py -v`
Expected: FAIL

- [ ] **Step 3: Create agents/nodes/router.py**

```python
import re

URL_PATTERN = re.compile(r"https?://[^\s]+")


def detect_capture_type(raw_content: str) -> str:
    """Detect capture type from raw content. Pure Python, no LLM call."""
    if URL_PATTERN.search(raw_content):
        return "url"
    return "text"
```

- [ ] **Step 4: Run test**

Run: `pytest tests/test_nodes/test_router.py -v`
Expected: PASS

- [ ] **Step 5: Create agents/nodes/extractors.py**

```python
import httpx
from lib.llm import call_llm_json

EXTRACT_SYSTEM = """You are processing a knowledge capture for someone deeply focused on their craft.
Extract and return JSON with these fields:
- title: short descriptive title (5-10 words)
- category: one of "note", "reference", "reflection"
- processed_content: the content cleaned up, preserving the user's voice. Minimal transformation.

Rules:
- Never alter the user's meaning or inject your opinions
- "note" = raw thought or observation
- "reference" = external information, article summary, quote
- "reflection" = deeper thinking about their work, meta-cognition"""


def extract_text(raw_content: str, craft_context: str) -> dict:
    """Extract title, category, processed_content from text capture."""
    user_prompt = f"""Craft context: {craft_context}

Content to process:
{raw_content}

Return JSON: {{"title": "...", "category": "note|reference|reflection", "processed_content": "..."}}"""
    return call_llm_json(EXTRACT_SYSTEM, user_prompt)


URL_EXTRACT_SYSTEM = """You are processing a URL capture. You have been given the extracted text content from a web page.
Extract and return JSON with:
- title: the article/page title
- category: "reference"
- processed_content: a concise summary preserving key ideas (200-400 words)
- domain: the topic domain of this content"""


def extract_url(raw_content: str, craft_context: str) -> dict:
    """Fetch URL content and extract via Claude."""
    # Extract URL from content
    import re
    url_match = re.search(r"https?://[^\s]+", raw_content)
    if not url_match:
        return extract_text(raw_content, craft_context)

    url = url_match.group()
    try:
        response = httpx.get(url, follow_redirects=True, timeout=15)
        response.raise_for_status()
        page_content = response.text[:10000]  # Limit to 10k chars
    except (httpx.HTTPError, httpx.TimeoutException):
        # Fallback to treating as text if URL fetch fails
        return extract_text(raw_content, craft_context)

    try:
        from trafilatura import extract as trafilatura_extract
        extracted = trafilatura_extract(page_content)
        if extracted:
            page_content = extracted
    except ImportError:
        pass  # Use raw HTML if trafilatura unavailable

    user_prompt = f"""Craft context: {craft_context}

URL: {url}
Page content:
{page_content[:8000]}

Return JSON: {{"title": "...", "category": "reference", "processed_content": "...", "domain": "..."}}"""
    result = call_llm_json(URL_EXTRACT_SYSTEM, user_prompt)
    result["source"] = url
    return result
```

- [ ] **Step 6: Create agents/nodes/embedder.py**

```python
from lib.embeddings import embed_text


def embed_capture(processed_content: str) -> list[float]:
    """Embed processed capture content."""
    return embed_text(processed_content)
```

- [ ] **Step 7: Create agents/nodes/concepts.py**

```python
from lib.llm import call_llm_json
from lib.embeddings import embed_text, embed_texts
from database import get_supabase
import config

CONCEPT_SYSTEM = """You identify key concepts in a knowledge capture. These concepts form the nodes of a knowledge graph.

Rules:
- Identify 2-5 key concepts
- Each concept should be a reusable idea, not a one-off detail
- Use precise, canonical names (e.g., "Byzantine Fault Tolerance" not "that consensus thing")
- Assign relevance 0.0-1.0 based on how central the concept is to this capture"""


def identify_concepts(
    processed_content: str,
    craft_context: str,
) -> list[dict]:
    """Identify 2-5 concepts from capture content."""
    user_prompt = f"""Craft context: {craft_context}

Content:
{processed_content}

Return JSON: {{"concepts": [{{"name": "...", "description": "one sentence", "relevance": 0.0-1.0}}]}}"""
    result = call_llm_json(CONCEPT_SYSTEM, user_prompt)
    return result.get("concepts", [])


def dedup_and_store_concepts(
    concepts: list[dict],
    user_id: str,
    capture_id: str,
) -> list[str]:
    """Deduplicate concepts against existing ones, store new ones, link to capture.

    Returns list of concept IDs.
    """
    db = get_supabase()
    concept_ids = []

    for concept in concepts:
        name = concept["name"]
        description = concept.get("description", "")
        relevance = concept.get("relevance", 0.5)

        # 1. Exact name match (case-insensitive)
        existing = (
            db.table("concepts")
            .select("id, name, embedding")
            .eq("user_id", user_id)
            .ilike("name", name)
            .execute()
        )
        if existing.data:
            concept_id = existing.data[0]["id"]
            # Increment occurrence_count
            db.rpc("increment_concept_count", {"concept_id": concept_id}).execute()
        else:
            # 2. Embedding similarity check
            concept_embedding = embed_text(f"{name}: {description}")

            similar = db.rpc(
                "match_concepts",
                {
                    "query_embedding": concept_embedding,
                    "match_user_id": user_id,
                    "match_threshold": config.CONCEPT_DEDUP_THRESHOLD,
                    "match_limit": 1,
                },
            ).execute()

            if similar.data:
                # Found a semantically similar concept — reuse it
                concept_id = similar.data[0]["id"]
                db.rpc("increment_concept_count", {"concept_id": concept_id}).execute()
            else:
                # 3. Create new concept
                result = (
                    db.table("concepts")
                    .insert({
                        "user_id": user_id,
                        "name": name,
                        "description": description,
                        "embedding": concept_embedding,
                    })
                    .execute()
                )
                concept_id = result.data[0]["id"]

        concept_ids.append(concept_id)

        # Link concept to capture
        db.table("capture_concepts").insert({
            "capture_id": capture_id,
            "concept_id": concept_id,
            "relevance": relevance,
        }).execute()

    return concept_ids
```

- [ ] **Step 8: Create agents/__init__.py and agents/nodes/__init__.py (empty files)**

- [ ] **Step 9: Commit**

```bash
git add agents/ tests/test_nodes/
git commit -m "feat: add LangGraph pipeline nodes (router, extractors, embedder, concepts)"
```

---

## Task 8: LangGraph Capture Processing Graph + Connection Detection Node

**Files:**
- Create: `lumen-backend-v2/agents/nodes/connections.py`
- Create: `lumen-backend-v2/agents/capture_graph.py`
- Modify: `lumen-backend-v2/api/captures.py` (wire up pipeline)

- [ ] **Step 1: Create agents/nodes/connections.py (Bridge detection)**

```python
from lib.llm import call_llm_json
from lib.embeddings import embed_text
from database import get_supabase
import config

BRIDGE_SYSTEM = """You are evaluating potential connections in a knowledge landscape for someone obsessed with their craft.

Craft: {craft}
Niche: {niche}
Current focus: {focus}"""

BRIDGE_USER = """New capture:
TITLE: {title}
CONTENT: {content}

Candidate connections from previous captures:
{candidates}

Find the SINGLE most interesting connection — one that:
- The user is unlikely to already know about
- Bridges time (old thing, newly relevant) OR bridges domain (structural parallel across fields)
- Produces genuine insight neither item contained alone

Quality bar: if you are not confident this connection would make a thoughtful person say "I hadn't thought of it that way" — return null.

Return JSON only:
{{"connection": {{"target_capture_id": "...", "connection_type": "semantic|structural|extends|contradicts|instances_of|parallel", "strength": 0.0-1.0, "reasoning": "one sentence why this matters"}}}}
OR {{"connection": null}}"""


def detect_connections(
    capture_id: str,
    user_id: str,
    processed_content: str,
    title: str,
    embedding: list[float],
    craft_context: dict,
) -> dict | None:
    """Detect connections between new capture and existing landscape."""
    db = get_supabase()

    # 1. Find nearest captures via pgvector
    similar = db.rpc(
        "match_captures",
        {
            "query_embedding": embedding,
            "match_user_id": user_id,
            "match_limit": 10,
        },
    ).execute()

    if not similar.data:
        return None

    # Filter out self
    candidates = [c for c in similar.data if c["id"] != capture_id]
    if len(candidates) < config.BRIDGE_MIN_CANDIDATES:
        return None

    # Enrich candidates with full capture data
    candidate_ids = [c["id"] for c in candidates[: config.BRIDGE_TOP_CANDIDATES]]
    enriched = (
        db.table("captures")
        .select("id, title, processed_content, created_at")
        .in_("id", candidate_ids)
        .execute()
    )

    # Build candidate text
    candidate_text = ""
    for i, cap in enumerate(enriched.data, 1):
        excerpt = (cap.get("processed_content") or "")[:300]
        candidate_text += f"\n{i}. ID: {cap['id']}\n   TITLE: {cap.get('title', 'Untitled')}\n   EXCERPT: {excerpt}\n   DATE: {cap.get('created_at', 'unknown')}\n"

    # 2. Claude evaluates
    system = BRIDGE_SYSTEM.format(
        craft=craft_context.get("craft", ""),
        niche=craft_context.get("niche", ""),
        focus=craft_context.get("current_focus", "Not specified"),
    )
    user_prompt = BRIDGE_USER.format(
        title=title or "Untitled",
        content=processed_content[:2000],
        candidates=candidate_text,
    )

    result = call_llm_json(system, user_prompt)
    connection = result.get("connection")

    if not connection:
        return None
    if connection.get("strength", 0) < config.BRIDGE_MIN_STRENGTH:
        return None

    # Store connection
    conn_record = {
        "user_id": user_id,
        "source_capture_id": capture_id,
        "target_capture_id": connection["target_capture_id"],
        "connection_type": connection.get("connection_type", "semantic"),
        "reasoning": connection["reasoning"],
        "strength": connection["strength"],
        "status": "pending",
    }
    db.table("connections").insert(conn_record).execute()
    return connection
```

- [ ] **Step 2: Create agents/capture_graph.py**

```python
from typing import TypedDict
from langgraph.graph import StateGraph, END
from agents.nodes.router import detect_capture_type
from agents.nodes.extractors import extract_text, extract_url
from agents.nodes.embedder import embed_capture
from agents.nodes.concepts import identify_concepts, dedup_and_store_concepts
from agents.nodes.connections import detect_connections
from database import get_supabase


class CaptureState(TypedDict):
    capture_id: str
    user_id: str
    raw_content: str
    capture_type: str
    processed_content: str | None
    title: str | None
    category: str | None
    source: str | None
    domain: str | None
    embedding: list[float] | None
    concepts: list[dict] | None
    connections: list[dict] | None
    craft_context: dict
    error: str | None


def route_node(state: CaptureState) -> CaptureState:
    """Detect capture type and route."""
    detected = detect_capture_type(state["raw_content"])
    return {**state, "capture_type": detected}


def extract_node(state: CaptureState) -> CaptureState:
    """Extract content based on type."""
    db = get_supabase()
    db.table("captures").update({"status": "processing"}).eq("id", state["capture_id"]).execute()

    craft_str = f"{state['craft_context'].get('craft', '')} — {state['craft_context'].get('niche', '')}"

    if state["capture_type"] == "url":
        result = extract_url(state["raw_content"], craft_str)
    else:
        result = extract_text(state["raw_content"], craft_str)

    return {
        **state,
        "processed_content": result.get("processed_content", state["raw_content"]),
        "title": result.get("title"),
        "category": result.get("category", "uncategorized"),
        "source": result.get("source"),
        "domain": result.get("domain"),
    }


def embed_node(state: CaptureState) -> CaptureState:
    """Embed the processed content."""
    content = state["processed_content"] or state["raw_content"]
    embedding = embed_capture(content)

    # Store embedding in DB
    db = get_supabase()
    db.table("captures").update({"embedding": embedding}).eq("id", state["capture_id"]).execute()

    return {**state, "embedding": embedding}


def concept_node(state: CaptureState) -> CaptureState:
    """Identify and store concepts."""
    content = state["processed_content"] or state["raw_content"]
    craft_str = f"{state['craft_context'].get('craft', '')} — {state['craft_context'].get('niche', '')}"

    concepts = identify_concepts(content, craft_str)
    dedup_and_store_concepts(concepts, state["user_id"], state["capture_id"])

    return {**state, "concepts": concepts}


def connection_node(state: CaptureState) -> CaptureState:
    """Detect connections (Bridge)."""
    if not state.get("embedding"):
        return {**state, "connections": []}

    connection = detect_connections(
        capture_id=state["capture_id"],
        user_id=state["user_id"],
        processed_content=state["processed_content"] or state["raw_content"],
        title=state.get("title", ""),
        embedding=state["embedding"],
        craft_context=state["craft_context"],
    )

    return {**state, "connections": [connection] if connection else []}


def finalize_node(state: CaptureState) -> CaptureState:
    """Update capture to ready status."""
    db = get_supabase()
    updates = {
        "status": "ready",
        "processed_content": state.get("processed_content"),
        "title": state.get("title"),
        "category": state.get("category", "uncategorized"),
        "source": state.get("source"),
        "domain": state.get("domain"),
    }
    db.table("captures").update(updates).eq("id", state["capture_id"]).execute()
    return state


def error_node(state: CaptureState) -> CaptureState:
    """Handle pipeline errors."""
    db = get_supabase()
    db.table("captures").update({
        "status": "error",
    }).eq("id", state["capture_id"]).execute()
    return state


def build_capture_graph() -> StateGraph:
    """Build the LangGraph capture processing pipeline."""
    graph = StateGraph(CaptureState)

    graph.add_node("route", route_node)
    graph.add_node("extract", extract_node)
    graph.add_node("embed", embed_node)
    graph.add_node("concepts", concept_node)
    graph.add_node("connections", connection_node)
    graph.add_node("finalize", finalize_node)

    graph.set_entry_point("route")
    graph.add_edge("route", "extract")
    graph.add_edge("extract", "embed")
    graph.add_edge("embed", "concepts")
    graph.add_edge("concepts", "connections")
    graph.add_edge("connections", "finalize")
    graph.add_edge("finalize", END)

    return graph.compile()


capture_pipeline = build_capture_graph()
```

- [ ] **Step 3: Wire pipeline into captures API**

Replace the `process_capture_background` function in `api/captures.py`:

```python
import asyncio
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from auth import get_current_user_id
from database import get_supabase
from models.schemas import CaptureCreate, CaptureCreateResponse, CaptureStatus

router = APIRouter()


async def process_capture_background(capture_id: str, user_id: str):
    """Run the LangGraph capture processing pipeline."""
    from agents.capture_graph import capture_pipeline

    db = get_supabase()

    # Load capture
    capture = db.table("captures").select("*").eq("id", capture_id).single().execute()
    if not capture.data:
        return

    # Load craft context
    profile = db.table("profiles").select("*").eq("id", user_id).single().execute()
    craft_context = profile.data if profile.data else {}

    # Create processing job
    db.table("processing_jobs").insert({
        "user_id": user_id,
        "capture_id": capture_id,
        "type": "extract",
        "status": "running",
    }).execute()

    try:
        initial_state = {
            "capture_id": capture_id,
            "user_id": user_id,
            "raw_content": capture.data["raw_content"],
            "capture_type": capture.data["type"],
            "processed_content": None,
            "title": None,
            "category": None,
            "source": None,
            "domain": None,
            "embedding": None,
            "concepts": None,
            "connections": None,
            "craft_context": craft_context,
            "error": None,
        }
        # Run pipeline (sync graph in thread to not block event loop)
        loop = asyncio.get_event_loop()
        await loop.run_in_executor(None, capture_pipeline.invoke, initial_state)

        # Mark job done
        db.table("processing_jobs").update({
            "status": "done",
            "completed_at": "now()",
        }).eq("capture_id", capture_id).eq("type", "extract").execute()

    except Exception as e:
        db.table("captures").update({"status": "error"}).eq("id", capture_id).execute()
        db.table("processing_jobs").update({
            "status": "error",
            "error_message": str(e),
            "completed_at": "now()",
        }).eq("capture_id", capture_id).eq("type", "extract").execute()


@router.post("", response_model=CaptureCreateResponse, status_code=201)
async def create_capture(
    body: CaptureCreate,
    background_tasks: BackgroundTasks,
    user_id: str = Depends(get_current_user_id),
):
    db = get_supabase()
    row = {
        "user_id": user_id,
        "raw_content": body.raw_content,
        "type": body.type.value,
        "status": "pending",
    }
    result = db.table("captures").insert(row).execute()
    capture = result.data[0]
    background_tasks.add_task(process_capture_background, capture["id"], user_id)
    return CaptureCreateResponse(id=capture["id"], status=CaptureStatus.pending)


@router.get("")
async def list_captures(
    user_id: str = Depends(get_current_user_id),
    status: str | None = None,
    type: str | None = None,
    limit: int = 50,
    offset: int = 0,
):
    db = get_supabase()
    query = db.table("captures").select("*").eq("user_id", user_id)
    if status:
        query = query.eq("status", status)
    if type:
        query = query.eq("type", type)
    query = query.order("created_at", desc=True).limit(limit)
    result = query.execute()
    return result.data


@router.get("/{capture_id}")
async def get_capture(
    capture_id: str,
    user_id: str = Depends(get_current_user_id),
):
    db = get_supabase()
    result = (
        db.table("captures")
        .select("*")
        .eq("id", capture_id)
        .eq("user_id", user_id)
        .single()
        .execute()
    )
    if not result.data:
        raise HTTPException(status_code=404, detail="Capture not found")
    return result.data


@router.delete("/{capture_id}", status_code=204)
async def delete_capture(
    capture_id: str,
    user_id: str = Depends(get_current_user_id),
):
    db = get_supabase()
    db.table("captures").delete().eq("id", capture_id).eq("user_id", user_id).execute()
```

- [ ] **Step 4: Run existing tests to verify nothing broke**

Run: `pytest tests/ -v`
Expected: All previous tests PASS

- [ ] **Step 5: Commit**

```bash
git add agents/ api/captures.py
git commit -m "feat: add LangGraph capture pipeline with extraction, embedding, concept ID, and bridge detection"
```

---

## Task 9: Feed API

**Files:**
- Create: `lumen-backend-v2/api/feed.py`
- Create: `lumen-backend-v2/tests/test_feed.py`
- Modify: `lumen-backend-v2/main.py`

- [ ] **Step 1: Write feed test**

Create `tests/test_feed.py`:

```python
import jwt
from unittest.mock import patch, MagicMock
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

TEST_USER_ID = "550e8400-e29b-41d4-a716-446655440000"
TEST_SECRET = "test-secret"


def auth_header():
    token = jwt.encode({"sub": TEST_USER_ID}, TEST_SECRET, algorithm="HS256")
    return {"Authorization": f"Bearer {token}"}


@patch("auth.config.SUPABASE_JWT_SECRET", TEST_SECRET)
@patch("api.feed.get_supabase")
def test_feed_returns_items(mock_db):
    mock_instance = MagicMock()
    # Mock captures query
    captures_chain = MagicMock()
    captures_chain.select.return_value.eq.return_value.eq.return_value.order.return_value.limit.return_value.execute.return_value.data = [
        {"id": "cap1", "title": "Test", "status": "ready", "created_at": "2026-04-07T10:00:00+00:00", "type": "text", "category": "note"},
    ]
    # Mock connections query
    connections_chain = MagicMock()
    connections_chain.select.return_value.eq.return_value.eq.return_value.order.return_value.limit.return_value.execute.return_value.data = []
    # Mock syntheses query
    syntheses_chain = MagicMock()
    syntheses_chain.select.return_value.eq.return_value.eq.return_value.order.return_value.limit.return_value.execute.return_value.data = []

    def table_router(name):
        if name == "captures":
            return captures_chain
        elif name == "connections":
            return connections_chain
        elif name == "syntheses":
            return syntheses_chain
        return MagicMock()

    mock_instance.table = table_router
    mock_db.return_value = mock_instance

    response = client.get("/api/feed", headers=auth_header())
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "has_more" in data
    assert len(data["items"]) == 1
    assert data["items"][0]["type"] == "capture"
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pytest tests/test_feed.py -v`
Expected: FAIL

- [ ] **Step 3: Create api/feed.py**

```python
from fastapi import APIRouter, Depends, Query
from auth import get_current_user_id
from database import get_supabase
from models.schemas import FeedResponse, FeedItem

router = APIRouter()


@router.get("", response_model=FeedResponse)
async def get_feed(
    user_id: str = Depends(get_current_user_id),
    cursor: str | None = None,
    limit: int = Query(default=20, ge=1, le=100),
):
    db = get_supabase()

    # Query captures (ready status only)
    captures_query = (
        db.table("captures")
        .select("id, title, type, category, processed_content, status, created_at")
        .eq("user_id", user_id)
        .eq("status", "ready")
        .order("created_at", desc=True)
        .limit(limit)
    )
    if cursor:
        captures_query = captures_query.lt("created_at", cursor)
    captures = captures_query.execute().data

    # Query pending connections
    connections_query = (
        db.table("connections")
        .select("*, source_capture:captures!connections_source_capture_id_fkey(id, title, processed_content), target_capture:captures!connections_target_capture_id_fkey(id, title, processed_content)")
        .eq("user_id", user_id)
        .eq("status", "pending")
        .order("created_at", desc=True)
        .limit(limit)
    )
    connections = connections_query.execute().data

    # Query pending syntheses
    syntheses_query = (
        db.table("syntheses")
        .select("*")
        .eq("user_id", user_id)
        .eq("status", "pending")
        .order("created_at", desc=True)
        .limit(limit)
    )
    syntheses = syntheses_query.execute().data

    # Merge into feed items with priority
    items: list[FeedItem] = []

    # Priority 1: pending connections (boosted)
    for conn in connections:
        items.append(FeedItem(
            type="connection",
            data=conn,
            sort_key=conn["created_at"],
        ))

    # Priority 2: pending syntheses (boosted)
    for synth in syntheses:
        items.append(FeedItem(
            type="synthesis",
            data=synth,
            sort_key=synth["created_at"],
        ))

    # Priority 3: captures
    for cap in captures:
        items.append(FeedItem(
            type="capture",
            data=cap,
            sort_key=cap["created_at"],
        ))

    # Sort by sort_key descending, but keep connections/syntheses boosted to top
    boosted = [i for i in items if i.type in ("connection", "synthesis")]
    regular = [i for i in items if i.type not in ("connection", "synthesis")]
    regular.sort(key=lambda x: x.sort_key, reverse=True)

    merged = boosted + regular
    merged = merged[:limit]

    # Cursor for next page
    next_cursor = merged[-1].sort_key if len(merged) == limit else None

    return FeedResponse(
        items=merged,
        next_cursor=next_cursor,
        has_more=len(merged) == limit,
    )
```

- [ ] **Step 4: Register router in main.py**

Add to `main.py`:

```python
from api.feed import router as feed_router

app.include_router(feed_router, prefix="/api/feed", tags=["feed"])
```

- [ ] **Step 5: Run test**

Run: `pytest tests/test_feed.py -v`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add api/feed.py tests/test_feed.py main.py
git commit -m "feat: add polymorphic feed endpoint with priority ordering"
```

---

## Task 10: Connections + Syntheses + Search + Jobs APIs

**Files:**
- Create: `lumen-backend-v2/api/connections.py`
- Create: `lumen-backend-v2/api/syntheses.py`
- Create: `lumen-backend-v2/api/search.py`
- Create: `lumen-backend-v2/api/jobs.py`
- Create: `lumen-backend-v2/tests/test_connections.py`
- Modify: `lumen-backend-v2/main.py`

- [ ] **Step 1: Write connections test**

Create `tests/test_connections.py`:

```python
import jwt
from unittest.mock import patch, MagicMock
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)
TEST_USER_ID = "550e8400-e29b-41d4-a716-446655440000"
TEST_SECRET = "test-secret"
CONN_ID = "770e8400-e29b-41d4-a716-446655440001"


def auth_header():
    token = jwt.encode({"sub": TEST_USER_ID}, TEST_SECRET, algorithm="HS256")
    return {"Authorization": f"Bearer {token}"}


@patch("auth.config.SUPABASE_JWT_SECRET", TEST_SECRET)
@patch("api.connections.get_supabase")
def test_commit_connection(mock_db):
    mock_table = MagicMock()
    mock_table.update.return_value.eq.return_value.eq.return_value.execute.return_value.data = [
        {"id": CONN_ID, "status": "committed"}
    ]
    mock_db.return_value.table.return_value = mock_table

    response = client.post(f"/api/connections/{CONN_ID}/commit", headers=auth_header())
    assert response.status_code == 200
    assert response.json()["status"] == "committed"


@patch("auth.config.SUPABASE_JWT_SECRET", TEST_SECRET)
@patch("api.connections.get_supabase")
def test_dismiss_connection(mock_db):
    mock_table = MagicMock()
    mock_table.update.return_value.eq.return_value.eq.return_value.execute.return_value.data = [
        {"id": CONN_ID, "status": "dismissed"}
    ]
    mock_db.return_value.table.return_value = mock_table

    response = client.post(f"/api/connections/{CONN_ID}/dismiss", headers=auth_header())
    assert response.status_code == 200
    assert response.json()["status"] == "dismissed"
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pytest tests/test_connections.py -v`
Expected: FAIL

- [ ] **Step 3: Create api/connections.py**

```python
from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from auth import get_current_user_id
from database import get_supabase

router = APIRouter()


@router.get("")
async def list_connections(
    user_id: str = Depends(get_current_user_id),
    status: str | None = None,
):
    db = get_supabase()
    query = db.table("connections").select("*").eq("user_id", user_id)
    if status:
        query = query.eq("status", status)
    query = query.order("created_at", desc=True)
    result = query.execute()
    return result.data


@router.post("/{connection_id}/commit")
async def commit_connection(
    connection_id: str,
    user_id: str = Depends(get_current_user_id),
):
    db = get_supabase()
    result = (
        db.table("connections")
        .update({
            "status": "committed",
            "resolved_at": datetime.now(timezone.utc).isoformat(),
        })
        .eq("id", connection_id)
        .eq("user_id", user_id)
        .execute()
    )
    return result.data[0]


@router.post("/{connection_id}/dismiss")
async def dismiss_connection(
    connection_id: str,
    user_id: str = Depends(get_current_user_id),
):
    db = get_supabase()
    result = (
        db.table("connections")
        .update({
            "status": "dismissed",
            "resolved_at": datetime.now(timezone.utc).isoformat(),
        })
        .eq("id", connection_id)
        .eq("user_id", user_id)
        .execute()
    )
    return result.data[0]
```

- [ ] **Step 4: Create api/syntheses.py**

```python
from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from auth import get_current_user_id
from database import get_supabase

router = APIRouter()


@router.post("/{synthesis_id}/commit")
async def commit_synthesis(
    synthesis_id: str,
    user_id: str = Depends(get_current_user_id),
):
    db = get_supabase()
    result = (
        db.table("syntheses")
        .update({"status": "committed"})
        .eq("id", synthesis_id)
        .eq("user_id", user_id)
        .execute()
    )
    return result.data[0]


@router.post("/{synthesis_id}/dismiss")
async def dismiss_synthesis(
    synthesis_id: str,
    user_id: str = Depends(get_current_user_id),
):
    db = get_supabase()
    result = (
        db.table("syntheses")
        .update({"status": "dismissed"})
        .eq("id", synthesis_id)
        .eq("user_id", user_id)
        .execute()
    )
    return result.data[0]
```

- [ ] **Step 5: Create api/search.py**

```python
from fastapi import APIRouter, Depends, Query
from auth import get_current_user_id
from database import get_supabase
from lib.embeddings import embed_text
from models.schemas import SearchResponse, SearchResult

router = APIRouter()


@router.get("", response_model=SearchResponse)
async def search(
    q: str = Query(..., min_length=1),
    limit: int = Query(default=10, ge=1, le=50),
    user_id: str = Depends(get_current_user_id),
):
    db = get_supabase()

    # Embed the query
    query_embedding = embed_text(q)

    # Search captures via RPC
    results = db.rpc(
        "match_captures",
        {
            "query_embedding": query_embedding,
            "match_user_id": user_id,
            "match_limit": limit,
        },
    ).execute()

    # Enrich with capture data
    search_results = []
    if results.data:
        capture_ids = [r["id"] for r in results.data]
        captures = (
            db.table("captures")
            .select("id, title, processed_content")
            .in_("id", capture_ids)
            .execute()
        )
        capture_map = {c["id"]: c for c in captures.data}

        for r in results.data:
            cap = capture_map.get(r["id"], {})
            search_results.append(SearchResult(
                id=r["id"],
                title=cap.get("title"),
                processed_content=cap.get("processed_content"),
                similarity=r["similarity"],
                type="capture",
            ))

    return SearchResponse(results=search_results, query=q, count=len(search_results))
```

- [ ] **Step 6: Create api/jobs.py**

```python
from fastapi import APIRouter, Depends, Query
from auth import get_current_user_id
from database import get_supabase

router = APIRouter()


@router.get("")
async def list_jobs(
    user_id: str = Depends(get_current_user_id),
    status: str | None = None,
    limit: int = Query(default=20, ge=1, le=100),
):
    db = get_supabase()
    query = db.table("processing_jobs").select("*").eq("user_id", user_id)
    if status:
        query = query.eq("status", status)
    query = query.order("created_at", desc=True).limit(limit)
    result = query.execute()
    return result.data
```

- [ ] **Step 7: Register all routers in main.py**

Add to `main.py`:

```python
from api.connections import router as connections_router
from api.syntheses import router as syntheses_router
from api.search import router as search_router
from api.jobs import router as jobs_router

app.include_router(connections_router, prefix="/api/connections", tags=["connections"])
app.include_router(syntheses_router, prefix="/api/syntheses", tags=["syntheses"])
app.include_router(search_router, prefix="/api/search", tags=["search"])
app.include_router(jobs_router, prefix="/api/jobs", tags=["jobs"])
```

- [ ] **Step 8: Run all tests**

Run: `pytest tests/ -v`
Expected: All tests PASS

- [ ] **Step 9: Commit**

```bash
git add api/connections.py api/syntheses.py api/search.py api/jobs.py tests/test_connections.py main.py
git commit -m "feat: add connections, syntheses, search, and jobs API endpoints"
```

---

## Task 11: Chat API with SSE Streaming

**Files:**
- Create: `lumen-backend-v2/api/chat.py`
- Create: `lumen-backend-v2/agents/chat_agent.py`
- Create: `lumen-backend-v2/tests/test_chat.py`
- Modify: `lumen-backend-v2/main.py`

- [ ] **Step 1: Create agents/chat_agent.py**

```python
from lib.llm import stream_llm, call_llm
from lib.embeddings import embed_text
from database import get_supabase

CHAT_SYSTEM = """You are the intelligence layer of Lumen, a personal knowledge landscape.
You already know this person's work. You have their full craft context loaded.

Craft: {craft}
Niche: {niche}
Current focus: {focus}
Open questions: {questions}

{landscape_context}

Rules:
- You already know their landscape. Do not ask them to re-explain.
- Ground your responses in their captured knowledge. Reference specific captures when relevant.
- Never invent facts not present in their landscape.
- Never correct their unconventional beliefs or heterodox theories. They are the point.
- Be direct, substantive, and intellectually serious. No pleasantries, no filler."""


def build_chat_context(user_id: str, context_capture_ids: list[str] | None = None) -> tuple[str, dict]:
    """Build system prompt with full landscape context."""
    db = get_supabase()

    # Load profile
    profile = db.table("profiles").select("*").eq("id", user_id).single().execute()
    profile_data = profile.data or {}

    # Load recent captures (last 20)
    recent = (
        db.table("captures")
        .select("id, title, processed_content, created_at")
        .eq("user_id", user_id)
        .eq("status", "ready")
        .order("created_at", desc=True)
        .limit(20)
        .execute()
    )

    landscape_parts = []
    if recent.data:
        landscape_parts.append("Recent captures in their landscape:")
        for cap in recent.data[:10]:
            title = cap.get("title", "Untitled")
            excerpt = (cap.get("processed_content") or "")[:200]
            landscape_parts.append(f"- [{title}]: {excerpt}")

    # Load pinned captures if any
    if context_capture_ids:
        pinned = (
            db.table("captures")
            .select("id, title, processed_content")
            .in_("id", context_capture_ids)
            .execute()
        )
        if pinned.data:
            landscape_parts.append("\nPinned captures (user explicitly included these):")
            for cap in pinned.data:
                landscape_parts.append(f"- [{cap.get('title', 'Untitled')}]: {cap.get('processed_content', '')}")

    system = CHAT_SYSTEM.format(
        craft=profile_data.get("craft", ""),
        niche=profile_data.get("niche", ""),
        focus=profile_data.get("current_focus", "Not specified"),
        questions=", ".join(profile_data.get("open_questions", [])) or "None specified",
        landscape_context="\n".join(landscape_parts),
    )

    return system, profile_data


def generate_session_title(first_message: str) -> str:
    """Generate a short title for a new chat session."""
    return call_llm(
        system="Generate a concise 3-6 word title for this chat session. Return only the title, no quotes.",
        user=first_message,
        max_tokens=30,
    ).strip().strip('"')
```

- [ ] **Step 2: Create api/chat.py**

```python
import json
from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from auth import get_current_user_id
from database import get_supabase
from models.schemas import ChatSessionCreate, ChatSessionResponse, ChatMessageSend, ChatMessageResponse
from agents.chat_agent import build_chat_context, generate_session_title
from lib.llm import stream_llm

router = APIRouter()


@router.post("/sessions", response_model=ChatSessionResponse, status_code=201)
async def create_session(
    body: ChatSessionCreate,
    user_id: str = Depends(get_current_user_id),
):
    db = get_supabase()
    result = db.table("chat_sessions").insert({
        "user_id": user_id,
        "title": body.title,
    }).execute()
    return result.data[0]


@router.get("/sessions")
async def list_sessions(user_id: str = Depends(get_current_user_id)):
    db = get_supabase()
    result = (
        db.table("chat_sessions")
        .select("*")
        .eq("user_id", user_id)
        .order("updated_at", desc=True)
        .execute()
    )
    return result.data


@router.get("/sessions/{session_id}/messages")
async def get_messages(
    session_id: str,
    user_id: str = Depends(get_current_user_id),
):
    db = get_supabase()
    result = (
        db.table("chat_messages")
        .select("*")
        .eq("session_id", session_id)
        .eq("user_id", user_id)
        .order("created_at", desc=False)
        .execute()
    )
    return result.data


@router.post("/sessions/{session_id}/messages")
async def send_message(
    session_id: str,
    body: ChatMessageSend,
    user_id: str = Depends(get_current_user_id),
):
    db = get_supabase()

    # Save user message
    db.table("chat_messages").insert({
        "session_id": session_id,
        "user_id": user_id,
        "role": "user",
        "content": body.content,
        "context_capture_ids": body.context_capture_ids,
    }).execute()

    # Load message history
    history = (
        db.table("chat_messages")
        .select("role, content")
        .eq("session_id", session_id)
        .order("created_at", desc=False)
        .execute()
    )
    messages = [{"role": m["role"], "content": m["content"]} for m in history.data]

    # Build system prompt with landscape context
    system, _ = build_chat_context(user_id, body.context_capture_ids)

    # Stream response
    def generate():
        full_response = ""
        for chunk in stream_llm(system, messages):
            full_response += chunk
            yield f"data: {json.dumps({'token': chunk, 'done': False})}\n\n"

        # Save assistant message
        result = db.table("chat_messages").insert({
            "session_id": session_id,
            "user_id": user_id,
            "role": "assistant",
            "content": full_response,
        }).execute()

        message_id = result.data[0]["id"]
        yield f"data: {json.dumps({'token': '', 'done': True, 'message_id': message_id})}\n\n"

        # Auto-generate title if this is the first exchange
        if len(messages) <= 2:
            title = generate_session_title(body.content)
            db.table("chat_sessions").update({
                "title": title,
                "updated_at": "now()",
            }).eq("id", session_id).execute()

    return StreamingResponse(generate(), media_type="text/event-stream")
```

- [ ] **Step 3: Write chat test**

Create `tests/test_chat.py`:

```python
import jwt
from unittest.mock import patch, MagicMock
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)
TEST_USER_ID = "550e8400-e29b-41d4-a716-446655440000"
TEST_SECRET = "test-secret"
SESSION_ID = "880e8400-e29b-41d4-a716-446655440001"


def auth_header():
    token = jwt.encode({"sub": TEST_USER_ID}, TEST_SECRET, algorithm="HS256")
    return {"Authorization": f"Bearer {token}"}


@patch("auth.config.SUPABASE_JWT_SECRET", TEST_SECRET)
@patch("api.chat.get_supabase")
def test_create_session(mock_db):
    mock_table = MagicMock()
    mock_table.insert.return_value.execute.return_value.data = [{
        "id": SESSION_ID,
        "user_id": TEST_USER_ID,
        "title": None,
        "created_at": "2026-04-07T00:00:00+00:00",
        "updated_at": "2026-04-07T00:00:00+00:00",
    }]
    mock_db.return_value.table.return_value = mock_table

    response = client.post(
        "/api/chat/sessions",
        json={},
        headers=auth_header(),
    )
    assert response.status_code == 201
    assert response.json()["id"] == SESSION_ID


@patch("auth.config.SUPABASE_JWT_SECRET", TEST_SECRET)
@patch("api.chat.get_supabase")
def test_list_sessions(mock_db):
    mock_table = MagicMock()
    mock_table.select.return_value.eq.return_value.order.return_value.execute.return_value.data = []
    mock_db.return_value.table.return_value = mock_table

    response = client.get("/api/chat/sessions", headers=auth_header())
    assert response.status_code == 200
```

- [ ] **Step 4: Register router in main.py**

Add to `main.py`:

```python
from api.chat import router as chat_router

app.include_router(chat_router, prefix="/api/chat", tags=["chat"])
```

- [ ] **Step 5: Run tests**

Run: `pytest tests/ -v`
Expected: All PASS

- [ ] **Step 6: Commit**

```bash
git add api/chat.py agents/chat_agent.py tests/test_chat.py main.py
git commit -m "feat: add chat API with SSE streaming and landscape-aware context"
```

---

## Task 12: Power Functions API + Remaining 4 Agents

**Files:**
- Create: `lumen-backend-v2/agents/synthesis_agent.py`
- Create: `lumen-backend-v2/agents/articulation_agent.py`
- Create: `lumen-backend-v2/agents/edge_agent.py`
- Create: `lumen-backend-v2/agents/encounter_agent.py`
- Create: `lumen-backend-v2/lib/encounter_library.py`
- Create: `lumen-backend-v2/api/power_functions.py`
- Modify: `lumen-backend-v2/main.py`

- [ ] **Step 1: Create lib/encounter_library.py (40 curated concepts)**

```python
ENCOUNTER_CONCEPTS = [
    {"name": "Adjacent Possible", "domain": "Complexity Theory",
     "description": "Stuart Kauffman's concept: at any moment, the space of possible next steps is constrained by what currently exists. Innovation happens at the boundary of the existing and the possible."},
    {"name": "Stigmergy", "domain": "Biology/Systems",
     "description": "Coordination through traces left in the environment rather than direct communication. Termites build mounds this way; wiki edits work similarly."},
    {"name": "Einstellung Effect", "domain": "Cognitive Psychology",
     "description": "A well-known solution blocks perception of a better one. Expertise becomes a trap when familiar patterns prevent seeing novel approaches."},
    {"name": "Curse of Knowledge", "domain": "Psychology",
     "description": "Once you know something, you cannot imagine not knowing it. This makes it hard to communicate with or design for beginners."},
    {"name": "Goodhart's Law", "domain": "Economics",
     "description": "When a measure becomes a target, it ceases to be a good measure. Optimizing for metrics rather than underlying goals produces perverse outcomes."},
    {"name": "Satisficing", "domain": "Economics/Decision Theory",
     "description": "Herbert Simon: choosing an option that is good enough rather than optimal. Bounded rationality means we cannot evaluate all options."},
    {"name": "Jevons Paradox", "domain": "Economics",
     "description": "Increasing efficiency in resource use tends to increase total consumption rather than decrease it."},
    {"name": "Schelling Points", "domain": "Game Theory",
     "description": "Focal points that people converge on without communication. Coordination happens through shared cultural or logical defaults."},
    {"name": "OODA Loop", "domain": "Military Strategy",
     "description": "John Boyd: Observe, Orient, Decide, Act. Speed of iteration through this loop determines competitive advantage."},
    {"name": "Chesterton's Fence", "domain": "Philosophy",
     "description": "Do not remove a fence until you understand why it was built. Reforms should not be made until the reason for the existing state is understood."},
    {"name": "Wittgenstein's Ladder", "domain": "Philosophy",
     "description": "A framework or explanation that is useful for reaching understanding but must be discarded once understanding is achieved."},
    {"name": "Gall's Law", "domain": "Systems Theory",
     "description": "A complex system that works invariably evolved from a simple system that worked. Complex systems designed from scratch never work."},
    {"name": "Red Queen Effect", "domain": "Evolutionary Biology",
     "description": "You must run as fast as you can just to stay in place. In competitive environments, continuous adaptation is required just to maintain position."},
    {"name": "Mimetic Theory", "domain": "Philosophy/Anthropology",
     "description": "René Girard: desire is not original but imitative. We want things because others want them."},
    {"name": "Overton Window", "domain": "Political Science",
     "description": "The range of ideas considered acceptable in public discourse. Ideas outside this window are dismissed regardless of merit."},
    {"name": "Legibility", "domain": "Political Science",
     "description": "James C. Scott: states and institutions need to make populations and processes 'legible' — readable and controllable. This often destroys local, tacit knowledge."},
    {"name": "Dunbar's Number", "domain": "Anthropology",
     "description": "The cognitive limit on the number of stable social relationships (~150). Beyond this, institutional structures are needed."},
    {"name": "Cognitive Load Theory", "domain": "Educational Psychology",
     "description": "Working memory has limited capacity. Learning design should minimize extraneous load and optimize germane load."},
    {"name": "Double-Loop Learning", "domain": "Organizational Learning",
     "description": "Chris Argyris: single-loop learning corrects errors within existing assumptions. Double-loop questions the assumptions themselves."},
    {"name": "Emergent Strategy", "domain": "Management",
     "description": "Henry Mintzberg: strategy is not only deliberate planning but patterns that emerge from many small decisions and adaptations."},
    {"name": "Negative Space", "domain": "Art/Design",
     "description": "The space around and between subjects. In design, what you leave out defines the work as much as what you include."},
    {"name": "Affordance", "domain": "Design/Psychology",
     "description": "J.J. Gibson: properties of an object that suggest how it can be used. A handle affords pulling; a button affords pressing."},
    {"name": "Ensoulment", "domain": "Design/Craft",
     "description": "The quality of an artifact that makes it feel alive, intentional, and cared-for. The difference between a soulless product and one with presence."},
    {"name": "Constructive Developmental Theory", "domain": "Adult Development",
     "description": "Robert Kegan: adults develop through stages of increasing cognitive complexity, each stage able to hold more contradiction and nuance."},
    {"name": "Premature Optimization", "domain": "Computer Science",
     "description": "Donald Knuth: optimizing before understanding the actual bottleneck wastes effort and often makes code worse."},
    {"name": "Lindy Effect", "domain": "Probability Theory",
     "description": "For non-perishable things, life expectancy increases with age. A book that has been in print for 100 years is likely to be in print for another 100."},
    {"name": "Campbell's Law", "domain": "Social Science",
     "description": "The more a quantitative social indicator is used for decision-making, the more it will be corrupted and the more it will corrupt the process it monitors."},
    {"name": "Technology Adoption Lifecycle", "domain": "Innovation Theory",
     "description": "Geoffrey Moore: innovations spread through innovators, early adopters, early majority, late majority, laggards — with a chasm between early adopters and early majority."},
    {"name": "Counterfactual Thinking", "domain": "Cognitive Science",
     "description": "Reasoning about what might have happened if circumstances were different. Essential for learning from experience and planning."},
    {"name": "Boundary Objects", "domain": "Sociology of Science",
     "description": "Star & Griesemer: objects that inhabit multiple communities and satisfy informational requirements of each. They enable coordination without consensus."},
    {"name": "Weak Ties", "domain": "Network Theory",
     "description": "Mark Granovetter: weak social connections are more valuable for transmitting novel information than strong ties, which tend to share redundant knowledge."},
    {"name": "Metcalfe's Law", "domain": "Network Theory",
     "description": "The value of a network grows proportionally to the square of its users. Each new connection adds value to all existing connections."},
    {"name": "Obliquity", "domain": "Economics/Philosophy",
     "description": "John Kay: complex goals are best achieved indirectly. Happiness comes from engagement, not pursuit of happiness."},
    {"name": "Convexity", "domain": "Finance/Decision Theory",
     "description": "Nassim Taleb: positioning to benefit from volatility. Convex payoffs gain more from favorable outcomes than they lose from unfavorable ones."},
    {"name": "Focusing Illusion", "domain": "Psychology",
     "description": "Daniel Kahneman: nothing in life is as important as you think it is when you are thinking about it."},
    {"name": "Streetlight Effect", "domain": "Psychology",
     "description": "Searching for something where it is easiest to look rather than where it is most likely to be found."},
    {"name": "Epistemic Closure", "domain": "Philosophy",
     "description": "A system of beliefs that is self-reinforcing and resistant to external evidence. The inability to revise beliefs in light of new information."},
    {"name": "Kairos vs Chronos", "domain": "Philosophy",
     "description": "Two Greek concepts of time. Chronos is sequential, quantitative. Kairos is the right or opportune moment — qualitative time."},
    {"name": "Epistemic Humility", "domain": "Philosophy",
     "description": "Recognition of the limits of one's knowledge. The foundation of genuine intellectual inquiry."},
    {"name": "Apophenia", "domain": "Psychology",
     "description": "The tendency to perceive meaningful connections between unrelated things. Essential creativity mechanism, but also a source of false pattern detection."},
]
```

- [ ] **Step 2: Create agents/synthesis_agent.py (Coherence)**

```python
import numpy as np
from sklearn.cluster import DBSCAN
from scipy.spatial.distance import cosine
from lib.llm import call_llm_json
from database import get_supabase
import config

COHERENCE_SYSTEM = """You are finding emergent patterns in a knowledge landscape. The user has not connected these ideas explicitly — you are discovering what they have been building toward without knowing it.

Craft: {craft} — {niche}"""

COHERENCE_USER = """These concepts keep appearing across different captures:
{cluster_text}

Question: Do these fragments point at a single underlying insight the user has not yet articulated?

If yes: state the insight in 2-3 sentences. Make it specific — not "these are related" but "the underlying principle connecting all of these is X."

If the cluster is just topically similar without a deeper insight: return null.

Return JSON:
{{"insight": "2-3 sentence articulation"}} OR {{"insight": null}}"""


def detect_coherence(user_id: str, time_window_days: int | None = None) -> list[dict]:
    """Detect coherence patterns via DBSCAN clustering on concept embeddings."""
    db = get_supabase()

    # Fetch concepts with embeddings
    query = db.table("concepts").select("id, name, description, embedding").eq("user_id", user_id)
    concepts = query.execute().data

    # Filter to concepts with embeddings
    concepts_with_emb = [c for c in concepts if c.get("embedding")]
    if len(concepts_with_emb) < config.COHERENCE_DBSCAN_MIN_SAMPLES:
        return []

    # Build embedding matrix
    embeddings = np.array([c["embedding"] for c in concepts_with_emb])
    # Normalize
    norms = np.linalg.norm(embeddings, axis=1, keepdims=True)
    norms[norms == 0] = 1
    embeddings = embeddings / norms

    # Compute cosine distance matrix
    n = len(embeddings)
    distance_matrix = np.zeros((n, n))
    for i in range(n):
        for j in range(i + 1, n):
            d = cosine(embeddings[i], embeddings[j])
            distance_matrix[i][j] = d
            distance_matrix[j][i] = d

    # DBSCAN clustering
    clustering = DBSCAN(
        eps=config.COHERENCE_DBSCAN_EPS,
        min_samples=config.COHERENCE_DBSCAN_MIN_SAMPLES,
        metric="precomputed",
    ).fit(distance_matrix)

    labels = clustering.labels_
    unique_labels = set(labels) - {-1}  # Exclude noise

    if not unique_labels:
        return []

    # Load profile for prompts
    profile = db.table("profiles").select("craft, niche").eq("id", user_id).single().execute()
    profile_data = profile.data or {}

    insights = []
    for label in unique_labels:
        cluster_indices = [i for i, l in enumerate(labels) if l == label]
        cluster_concepts = [concepts_with_emb[i] for i in cluster_indices]

        # Get parent captures for cluster concepts
        concept_ids = [c["id"] for c in cluster_concepts]
        capture_links = (
            db.table("capture_concepts")
            .select("capture_id, concept_id")
            .in_("concept_id", concept_ids)
            .execute()
        )
        unique_captures = set(cl["capture_id"] for cl in capture_links.data)

        # Quality gate: concepts must span 3+ different captures
        if len(unique_captures) < config.COHERENCE_MIN_CAPTURES_PER_CLUSTER:
            continue

        # Build cluster text
        cluster_text = ""
        for c in cluster_concepts:
            cluster_text += f"- {c['name']}: {c.get('description', '')}\n"

        # Claude synthesizes
        system = COHERENCE_SYSTEM.format(
            craft=profile_data.get("craft", ""),
            niche=profile_data.get("niche", ""),
        )
        user_prompt = COHERENCE_USER.format(cluster_text=cluster_text)
        result = call_llm_json(system, user_prompt)

        insight = result.get("insight")
        if insight:
            # Store as synthesis
            synth = db.table("syntheses").insert({
                "user_id": user_id,
                "type": "coherence",
                "content": insight,
                "source_capture_ids": list(unique_captures),
                "status": "pending",
            }).execute()
            insights.append({"id": synth.data[0]["id"], "insight": insight})

    return insights
```

- [ ] **Step 3: Create agents/articulation_agent.py**

```python
from datetime import datetime, timedelta, timezone
from lib.llm import call_llm_json
from database import get_supabase
import config

ARTICULATION_SYSTEM = """You are a research partner who has been watching someone's thinking over time. You have noticed they keep returning to the same territory without naming it.

Craft: {craft} — {niche}"""

ARTICULATION_USER = """Here is what they have been capturing over the last 4 weeks, in chronological order:
{captures_text}

Question 1: What implicit question have they been circling that they have not explicitly asked?
State it as a precise question in one sentence.

Question 2: Does this question have a name in any academic field or intellectual tradition?
Is there existing research, a formal framework, or established literature around it?

Return JSON:
{{
  "unnamed_question": "the question in one sentence",
  "has_formal_equivalent": true/false,
  "formal_name": "what it is called if it exists",
  "literature_hint": "where to look — field, key authors, or concept names",
  "confidence": 0.0-1.0
}}"""


def detect_articulation(user_id: str) -> dict | None:
    """Detect implicit questions the user has been circling."""
    db = get_supabase()

    # Fetch captures from last 4 weeks
    cutoff = (datetime.now(timezone.utc) - timedelta(weeks=4)).isoformat()
    captures = (
        db.table("captures")
        .select("id, title, processed_content, category, created_at")
        .eq("user_id", user_id)
        .eq("status", "ready")
        .gte("created_at", cutoff)
        .order("created_at", desc=False)
        .execute()
    )

    if len(captures.data) < config.ARTICULATION_MIN_CAPTURES:
        return None

    # Load profile
    profile = db.table("profiles").select("craft, niche").eq("id", user_id).single().execute()
    profile_data = profile.data or {}

    # Build captures text
    captures_text = ""
    for cap in captures.data:
        excerpt = (cap.get("processed_content") or "")[:200]
        captures_text += f"- [{cap.get('category', 'note')}] {cap.get('created_at', '')[:10]}: {cap.get('title', 'Untitled')} — {excerpt}\n"

    system = ARTICULATION_SYSTEM.format(
        craft=profile_data.get("craft", ""),
        niche=profile_data.get("niche", ""),
    )
    user_prompt = ARTICULATION_USER.format(captures_text=captures_text)

    result = call_llm_json(system, user_prompt)

    if result.get("confidence", 0) < config.ARTICULATION_CONFIDENCE_GATE:
        return None

    # Store as synthesis
    content = f"**Implicit question:** {result['unnamed_question']}"
    if result.get("has_formal_equivalent"):
        content += f"\n\n**Formal name:** {result.get('formal_name', '')}"
        content += f"\n\n**Where to look:** {result.get('literature_hint', '')}"

    capture_ids = [c["id"] for c in captures.data]
    synth = db.table("syntheses").insert({
        "user_id": user_id,
        "type": "articulation",
        "content": content,
        "source_capture_ids": capture_ids,
        "status": "pending",
    }).execute()

    return {"id": synth.data[0]["id"], **result}
```

- [ ] **Step 4: Create agents/edge_agent.py**

```python
from lib.llm import call_llm_json
from database import get_supabase
import config

EDGE_SYSTEM = """You are mapping the knowledge landscape for someone pursuing a craft.

Craft: {craft}
Niche: {niche}
Current focus: {focus}"""

EDGE_USER = """Part 1: List 12-15 core knowledge areas that a sophisticated practitioner in this craft and niche would have developed views on. Be specific to the niche.

Part 2: Given these concepts the user has captured so far:
{concept_names}

Identify 3-5 knowledge areas from Part 1 that are ABSENT or THIN in the user's current landscape.
These are the edges — territory not yet explored.

For each gap:
- Name it specifically
- Explain why it matters for their current focus: {focus}
- Suggest one specific question that would start filling this gap

Return JSON:
{{
  "domain_model": ["area1", "area2"],
  "gaps": [
    {{
      "name": "specific gap name",
      "why_it_matters": "one sentence on relevance to current focus",
      "starter_question": "one specific question to begin exploring"
    }}
  ]
}}"""


def detect_edge(user_id: str) -> list[dict] | None:
    """Identify gaps in the user's knowledge landscape."""
    db = get_supabase()

    # Check minimum captures
    captures = (
        db.table("captures")
        .select("id")
        .eq("user_id", user_id)
        .eq("status", "ready")
        .execute()
    )
    if len(captures.data) < config.EDGE_MIN_COMMITTED_CAPTURES:
        return None

    # Get top concepts
    concepts = (
        db.table("concepts")
        .select("name")
        .eq("user_id", user_id)
        .order("occurrence_count", desc=True)
        .limit(30)
        .execute()
    )

    concept_names = "\n".join(c["name"] for c in concepts.data)

    # Load profile
    profile = db.table("profiles").select("craft, niche, current_focus").eq("id", user_id).single().execute()
    profile_data = profile.data or {}

    system = EDGE_SYSTEM.format(
        craft=profile_data.get("craft", ""),
        niche=profile_data.get("niche", ""),
        focus=profile_data.get("current_focus", "Not specified"),
    )
    user_prompt = EDGE_USER.format(
        concept_names=concept_names,
        focus=profile_data.get("current_focus", "Not specified"),
    )

    result = call_llm_json(system, user_prompt)
    gaps = result.get("gaps", [])

    # Store each gap as a synthesis
    stored_gaps = []
    for gap in gaps:
        content = f"**Knowledge gap:** {gap['name']}\n\n**Why it matters:** {gap['why_it_matters']}\n\n**Start here:** {gap['starter_question']}"
        synth = db.table("syntheses").insert({
            "user_id": user_id,
            "type": "edge",
            "content": content,
            "status": "pending",
        }).execute()
        stored_gaps.append({"id": synth.data[0]["id"], **gap})

    return stored_gaps
```

- [ ] **Step 5: Create agents/encounter_agent.py**

```python
import numpy as np
from scipy.spatial.distance import cosine
from lib.llm import call_llm_json
from lib.embeddings import embed_text, embed_texts
from lib.encounter_library import ENCOUNTER_CONCEPTS
from database import get_supabase
import config

_library_embeddings: list[list[float]] | None = None

ENCOUNTER_SYSTEM = """You are finding something from outside the user's existing knowledge that will land exactly where their thinking currently is.

Current focus: {focus}
What they have been thinking about recently:
{recent_text}"""

ENCOUNTER_USER = """Candidate external concepts:
{candidates_text}

For EACH candidate, evaluate:
Would this genuinely illuminate something the user has been holding without full vocabulary?
Is this non-obvious given what they have already captured?
Would a thoughtful mentor who knew their work choose this to share with them right now?

Score each 0-10. Pick the best one. If the best is below 7: reject all.

Return JSON:
{{"score": 0-10, "accept": true/false, "concept_index": 1-3, "framing": "one sentence if accepted"}}"""


def _get_library_embeddings() -> list[list[float]]:
    global _library_embeddings
    if _library_embeddings is None:
        texts = [f"{c['name']}: {c['description']}" for c in ENCOUNTER_CONCEPTS]
        _library_embeddings = embed_texts(texts)
    return _library_embeddings


def find_encounter(user_id: str) -> dict | None:
    """Find an illuminating external concept for the user."""
    db = get_supabase()

    # Load profile
    profile = db.table("profiles").select("*").eq("id", user_id).single().execute()
    profile_data = profile.data or {}

    # Build current thinking vector
    focus = profile_data.get("current_focus", "")
    recent = (
        db.table("captures")
        .select("title, processed_content")
        .eq("user_id", user_id)
        .eq("status", "ready")
        .order("created_at", desc=True)
        .limit(10)
        .execute()
    )

    thinking_parts = [focus] if focus else []
    for cap in recent.data:
        excerpt = (cap.get("processed_content") or "")[:200]
        thinking_parts.append(f"{cap.get('title', '')}: {excerpt}")

    if not thinking_parts:
        return None

    thinking_text = "\n".join(thinking_parts)
    thinking_embedding = embed_text(thinking_text)

    # Compute similarity against library
    library_embeddings = _get_library_embeddings()
    similarities = []
    for i, lib_emb in enumerate(library_embeddings):
        sim = 1 - cosine(thinking_embedding, lib_emb)
        similarities.append((i, sim))

    similarities.sort(key=lambda x: x[1], reverse=True)
    top_candidates = similarities[:config.ENCOUNTER_TOP_CANDIDATES]

    # Build candidates text
    candidates_text = ""
    for rank, (idx, sim) in enumerate(top_candidates, 1):
        concept = ENCOUNTER_CONCEPTS[idx]
        candidates_text += f"\n{rank}. {concept['name']} ({concept['domain']})\n   {concept['description']}\n   Similarity: {sim:.3f}\n"

    # Claude evaluates
    recent_text = ""
    for cap in recent.data[:5]:
        recent_text += f"- {cap.get('title', 'Untitled')}: {(cap.get('processed_content') or '')[:150]}\n"

    system = ENCOUNTER_SYSTEM.format(
        focus=profile_data.get("current_focus", "Not specified"),
        recent_text=recent_text,
    )
    user_prompt = ENCOUNTER_USER.format(candidates_text=candidates_text)

    result = call_llm_json(system, user_prompt)

    if not result.get("accept") or result.get("score", 0) < config.ENCOUNTER_MIN_SCORE:
        return None

    # Get the winning concept
    concept_idx = top_candidates[result.get("concept_index", 1) - 1][0]
    concept = ENCOUNTER_CONCEPTS[concept_idx]

    content = f"**{concept['name']}** ({concept['domain']})\n\n{concept['description']}\n\n**Why now:** {result.get('framing', '')}"

    synth = db.table("syntheses").insert({
        "user_id": user_id,
        "type": "encounter",
        "content": content,
        "status": "pending",
    }).execute()

    return {"id": synth.data[0]["id"], "concept": concept["name"], "framing": result.get("framing", "")}
```

- [ ] **Step 6: Create api/power_functions.py**

```python
from fastapi import APIRouter, Depends
from auth import get_current_user_id
from models.schemas import BridgeRequest

router = APIRouter()


@router.post("/bridge")
async def trigger_bridge(
    body: BridgeRequest,
    user_id: str = Depends(get_current_user_id),
):
    from database import get_supabase
    from agents.nodes.connections import detect_connections

    db = get_supabase()
    capture = db.table("captures").select("*").eq("id", body.capture_id).eq("user_id", user_id).single().execute()
    if not capture.data:
        return {"connection": None}

    profile = db.table("profiles").select("*").eq("id", user_id).single().execute()

    connection = detect_connections(
        capture_id=body.capture_id,
        user_id=user_id,
        processed_content=capture.data.get("processed_content", capture.data["raw_content"]),
        title=capture.data.get("title", ""),
        embedding=capture.data.get("embedding", []),
        craft_context=profile.data or {},
    )
    return {"connection": connection}


@router.post("/coherence")
async def trigger_coherence(user_id: str = Depends(get_current_user_id)):
    from agents.synthesis_agent import detect_coherence
    insights = detect_coherence(user_id)
    return {"insights": insights}


@router.post("/articulation")
async def trigger_articulation(user_id: str = Depends(get_current_user_id)):
    from agents.articulation_agent import detect_articulation
    result = detect_articulation(user_id)
    return {"articulation": result}


@router.post("/edge")
async def trigger_edge(user_id: str = Depends(get_current_user_id)):
    from agents.edge_agent import detect_edge
    gaps = detect_edge(user_id)
    return {"edges": gaps}


@router.post("/encounter")
async def trigger_encounter(user_id: str = Depends(get_current_user_id)):
    from agents.encounter_agent import find_encounter
    result = find_encounter(user_id)
    return {"encounter": result}
```

- [ ] **Step 7: Register router in main.py**

Add to `main.py`:

```python
from api.power_functions import router as power_functions_router

app.include_router(power_functions_router, prefix="/api/power-functions", tags=["power-functions"])
```

- [ ] **Step 8: Run all tests**

Run: `pytest tests/ -v`
Expected: All PASS

- [ ] **Step 9: Commit**

```bash
git add agents/ lib/encounter_library.py api/power_functions.py main.py
git commit -m "feat: add all 5 power functions (bridge, coherence, articulation, edge, encounter)"
```

---

## Task 13: Graph Module

**Files:**
- Create: `lumen-backend-v2/graph/__init__.py`
- Create: `lumen-backend-v2/graph/traversal.py`
- Create: `lumen-backend-v2/tests/test_graph.py`

- [ ] **Step 1: Write graph traversal test**

Create `tests/test_graph.py`:

```python
from unittest.mock import patch, MagicMock
from graph.traversal import find_reachable_concepts, find_bridge_nodes


@patch("graph.traversal.get_supabase")
def test_find_reachable_empty(mock_db):
    mock_table = MagicMock()
    mock_table.select.return_value.or_.return_value.execute.return_value.data = []
    mock_db.return_value.table.return_value = mock_table

    result = find_reachable_concepts("concept-1", max_hops=2)
    assert result == []


@patch("graph.traversal.get_supabase")
def test_find_bridge_nodes_empty(mock_db):
    mock_table = MagicMock()
    mock_table.select.return_value.eq.return_value.execute.return_value.data = []
    mock_db.return_value.table.return_value = mock_table

    result = find_bridge_nodes("user-1", min_connections=3)
    assert result == []
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pytest tests/test_graph.py -v`
Expected: FAIL

- [ ] **Step 3: Create graph/__init__.py**

```python
from graph.traversal import (
    find_reachable_concepts,
    find_shortest_path,
    find_bridge_nodes,
    get_neighborhood,
)

__all__ = [
    "find_reachable_concepts",
    "find_shortest_path",
    "find_bridge_nodes",
    "get_neighborhood",
]
```

- [ ] **Step 4: Create graph/traversal.py**

```python
from collections import deque
from database import get_supabase


def find_reachable_concepts(
    concept_id: str,
    max_hops: int = 2,
) -> list[dict]:
    """BFS to find all concepts reachable within N hops."""
    db = get_supabase()
    visited = {concept_id}
    result = []
    queue = deque([(concept_id, 0)])

    while queue:
        current_id, depth = queue.popleft()
        if depth >= max_hops:
            continue

        # Find connections where current is source or target
        connections = (
            db.table("connections")
            .select("source_capture_id, target_capture_id, connection_type, strength")
            .or_(f"source_capture_id.eq.{current_id},target_capture_id.eq.{current_id}")
            .execute()
        )

        for conn in connections.data:
            neighbor = conn["target_capture_id"] if conn["source_capture_id"] == current_id else conn["source_capture_id"]
            if neighbor not in visited:
                visited.add(neighbor)
                result.append({
                    "id": neighbor,
                    "connection_type": conn["connection_type"],
                    "strength": conn["strength"],
                    "hops": depth + 1,
                })
                queue.append((neighbor, depth + 1))

    return result


def find_shortest_path(
    start_id: str,
    end_id: str,
    max_hops: int = 5,
) -> list[str] | None:
    """BFS shortest path between two nodes."""
    db = get_supabase()
    visited = {start_id}
    queue = deque([(start_id, [start_id])])

    while queue:
        current_id, path = queue.popleft()
        if len(path) > max_hops:
            continue

        connections = (
            db.table("connections")
            .select("source_capture_id, target_capture_id")
            .or_(f"source_capture_id.eq.{current_id},target_capture_id.eq.{current_id}")
            .execute()
        )

        for conn in connections.data:
            neighbor = conn["target_capture_id"] if conn["source_capture_id"] == current_id else conn["source_capture_id"]
            if neighbor == end_id:
                return path + [neighbor]
            if neighbor not in visited:
                visited.add(neighbor)
                queue.append((neighbor, path + [neighbor]))

    return None


def find_bridge_nodes(
    user_id: str,
    min_connections: int = 3,
) -> list[dict]:
    """Find high-betweenness nodes connecting multiple clusters."""
    db = get_supabase()

    connections = (
        db.table("connections")
        .select("source_capture_id, target_capture_id, strength")
        .eq("user_id", user_id)
        .execute()
    )

    if not connections.data:
        return []

    # Count connections per node
    node_connections: dict[str, list] = {}
    for conn in connections.data:
        src = conn["source_capture_id"]
        tgt = conn["target_capture_id"]
        node_connections.setdefault(src, []).append(conn)
        node_connections.setdefault(tgt, []).append(conn)

    # Filter to nodes with enough connections
    bridges = []
    for node_id, conns in node_connections.items():
        if len(conns) >= min_connections:
            unique_neighbors = set()
            total_strength = 0
            for c in conns:
                neighbor = c["target_capture_id"] if c["source_capture_id"] == node_id else c["source_capture_id"]
                unique_neighbors.add(neighbor)
                total_strength += c.get("strength", 0)

            bridges.append({
                "id": node_id,
                "connection_count": len(conns),
                "unique_connections": len(unique_neighbors),
                "avg_strength": total_strength / len(conns) if conns else 0,
            })

    bridges.sort(key=lambda x: x["connection_count"], reverse=True)
    return bridges


def get_neighborhood(
    node_id: str,
    depth: int = 1,
) -> dict:
    """Return full subgraph (nodes + edges) around a node."""
    db = get_supabase()
    nodes = {node_id}
    edges = []
    queue = deque([(node_id, 0)])
    visited = {node_id}

    while queue:
        current_id, d = queue.popleft()
        if d >= depth:
            continue

        connections = (
            db.table("connections")
            .select("id, source_capture_id, target_capture_id, connection_type, strength, reasoning")
            .or_(f"source_capture_id.eq.{current_id},target_capture_id.eq.{current_id}")
            .execute()
        )

        for conn in connections.data:
            edges.append(conn)
            neighbor = conn["target_capture_id"] if conn["source_capture_id"] == current_id else conn["source_capture_id"]
            nodes.add(neighbor)
            if neighbor not in visited:
                visited.add(neighbor)
                queue.append((neighbor, d + 1))

    return {"nodes": list(nodes), "edges": edges}
```

- [ ] **Step 5: Run test**

Run: `pytest tests/test_graph.py -v`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add graph/ tests/test_graph.py
git commit -m "feat: add graph traversal module (BFS, shortest path, bridge nodes, neighborhood)"
```

---

## Task 14: Scheduled Jobs

**Files:**
- Create: `lumen-backend-v2/jobs/scheduler.py`

- [ ] **Step 1: Create jobs/scheduler.py**

```python
"""
Scheduled power function execution.

Usage:
    python jobs/scheduler.py coherence
    python jobs/scheduler.py articulation
    python jobs/scheduler.py edge
    python jobs/scheduler.py encounter
    python jobs/scheduler.py all
"""
import sys
import os

# Add parent dir to path for imports
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from database import get_supabase


def get_all_user_ids() -> list[str]:
    db = get_supabase()
    result = db.table("profiles").select("id").execute()
    return [r["id"] for r in result.data]


def run_coherence_job():
    from agents.synthesis_agent import detect_coherence
    print("Running coherence detection...")
    for user_id in get_all_user_ids():
        try:
            insights = detect_coherence(user_id)
            print(f"  User {user_id[:8]}...: {len(insights)} insights")
        except Exception as e:
            print(f"  User {user_id[:8]}... ERROR: {e}")


def run_articulation_job():
    from agents.articulation_agent import detect_articulation
    print("Running articulation detection...")
    for user_id in get_all_user_ids():
        try:
            result = detect_articulation(user_id)
            print(f"  User {user_id[:8]}...: {'found' if result else 'none'}")
        except Exception as e:
            print(f"  User {user_id[:8]}... ERROR: {e}")


def run_edge_job():
    from agents.edge_agent import detect_edge
    print("Running edge detection...")
    for user_id in get_all_user_ids():
        try:
            gaps = detect_edge(user_id)
            print(f"  User {user_id[:8]}...: {len(gaps) if gaps else 0} gaps")
        except Exception as e:
            print(f"  User {user_id[:8]}... ERROR: {e}")


def run_encounter_job():
    from agents.encounter_agent import find_encounter
    print("Running illuminating encounter...")
    for user_id in get_all_user_ids():
        try:
            result = find_encounter(user_id)
            print(f"  User {user_id[:8]}...: {'found' if result else 'none'}")
        except Exception as e:
            print(f"  User {user_id[:8]}... ERROR: {e}")


JOBS = {
    "coherence": run_coherence_job,
    "articulation": run_articulation_job,
    "edge": run_edge_job,
    "encounter": run_encounter_job,
}


def main():
    if len(sys.argv) < 2:
        print(f"Usage: python {sys.argv[0]} <{'|'.join(JOBS.keys())}|all>")
        sys.exit(1)

    job_name = sys.argv[1]
    if job_name == "all":
        for name, fn in JOBS.items():
            fn()
    elif job_name in JOBS:
        JOBS[job_name]()
    else:
        print(f"Unknown job: {job_name}")
        sys.exit(1)


if __name__ == "__main__":
    main()
```

- [ ] **Step 2: Commit**

```bash
git add jobs/
git commit -m "feat: add scheduled job runner for power functions"
```

---

## Task 15: Seed Script + Final main.py Assembly

**Files:**
- Create: `lumen-backend-v2/scripts/seed.py`
- Finalize: `lumen-backend-v2/main.py`

- [ ] **Step 1: Create scripts/seed.py**

```python
"""
Seed script for development/testing.

Usage: python scripts/seed.py
"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from database import get_supabase
from lib.embeddings import embed_texts
from lib.llm import call_llm_json

SEED_USER_ID = None  # Set this to your Supabase auth user ID

SAMPLE_CAPTURES = [
    "The best distributed systems don't eliminate failure — they make failure cheap. This is why retry budgets matter more than retry logic.",
    "Reading about how ant colonies solve the traveling salesman problem. No individual ant knows the global solution, but stigmergic traces create one. Parallels to how microservices discover each other.",
    "Interesting tension: the more observable a system becomes, the more its behavior changes under observation. Heisenberg for infrastructure.",
    "Conway's Law keeps showing up in unexpected places. The API boundaries between our teams' services mirror the communication patterns in our org chart almost exactly.",
    "Just realized that technical debt is really a form of epistemic debt — it's not that the code is bad, it's that the understanding embedded in the code no longer matches reality.",
]


def seed():
    if not SEED_USER_ID:
        print("Set SEED_USER_ID in this script to your Supabase auth user ID")
        return

    db = get_supabase()
    print(f"Seeding for user {SEED_USER_ID}...")

    # Check if profile exists
    profile = db.table("profiles").select("id").eq("id", SEED_USER_ID).execute()
    if not profile.data:
        db.table("profiles").insert({
            "id": SEED_USER_ID,
            "craft": "software architecture",
            "niche": "distributed systems",
            "current_focus": "building resilient microservice architectures",
            "open_questions": [
                "How do you balance consistency and availability in practice?",
                "What makes some teams naturally produce better system designs?",
            ],
        }).execute()
        print("  Created profile")

    # Create captures
    print("  Creating captures...")
    embeddings = embed_texts(SAMPLE_CAPTURES)

    for i, (content, embedding) in enumerate(zip(SAMPLE_CAPTURES, embeddings)):
        result = db.table("captures").insert({
            "user_id": SEED_USER_ID,
            "type": "text",
            "raw_content": content,
            "processed_content": content,
            "title": f"Seed capture {i + 1}",
            "category": "note",
            "status": "ready",
            "embedding": embedding,
        }).execute()
        print(f"    Capture {i + 1}: {result.data[0]['id'][:8]}...")

    print("Done! Run the server and check /api/feed")


if __name__ == "__main__":
    seed()
```

- [ ] **Step 2: Finalize main.py with all routers**

Write the complete `main.py`:

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import config

from api.profile import router as profile_router
from api.captures import router as captures_router
from api.feed import router as feed_router
from api.connections import router as connections_router
from api.syntheses import router as syntheses_router
from api.chat import router as chat_router
from api.search import router as search_router
from api.power_functions import router as power_functions_router
from api.jobs import router as jobs_router

app = FastAPI(title="Lumen API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(profile_router, prefix="/api/profile", tags=["profile"])
app.include_router(captures_router, prefix="/api/captures", tags=["captures"])
app.include_router(feed_router, prefix="/api/feed", tags=["feed"])
app.include_router(connections_router, prefix="/api/connections", tags=["connections"])
app.include_router(syntheses_router, prefix="/api/syntheses", tags=["syntheses"])
app.include_router(chat_router, prefix="/api/chat", tags=["chat"])
app.include_router(search_router, prefix="/api/search", tags=["search"])
app.include_router(power_functions_router, prefix="/api/power-functions", tags=["power-functions"])
app.include_router(jobs_router, prefix="/api/jobs", tags=["jobs"])


@app.get("/health")
async def health():
    return {"status": "ok", "version": "2.0.0"}
```

- [ ] **Step 3: Run all tests**

Run: `pytest tests/ -v`
Expected: All PASS

- [ ] **Step 4: Commit**

```bash
git add scripts/ main.py
git commit -m "feat: finalize main.py with all routers, add seed script"
```

---

## Task 16: Final Verification

- [ ] **Step 1: Run full test suite**

```bash
cd /Users/zhenhongseng/projects/lumen/lumen-backend-v2
source venv/bin/activate
pytest tests/ -v --tb=short
```

Expected: All tests PASS

- [ ] **Step 2: Verify server starts**

```bash
cp .env.example .env
# Fill in real API keys in .env
uvicorn main:app --reload --port 8000
```

Visit: `http://localhost:8000/docs` — should show Swagger UI with all endpoints.
Visit: `http://localhost:8000/health` — should return `{"status": "ok", "version": "2.0.0"}`.

- [ ] **Step 3: Verify API docs show all endpoints**

Expected endpoints in Swagger:
- `/api/profile` (GET, PUT)
- `/api/captures` (POST, GET, GET/:id, DELETE)
- `/api/feed` (GET)
- `/api/connections` (GET, POST/:id/commit, POST/:id/dismiss)
- `/api/syntheses` (POST/:id/commit, POST/:id/dismiss)
- `/api/chat/sessions` (POST, GET)
- `/api/chat/sessions/:id/messages` (POST, GET)
- `/api/search` (GET)
- `/api/power-functions/*` (5 POST endpoints)
- `/api/jobs` (GET)
- `/health` (GET)

- [ ] **Step 4: Final commit**

```bash
git add -A
git commit -m "chore: final verification — all endpoints, tests, and docs confirmed"
```
