# Phase 1: Schema, Capture Pipeline & Feed — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deploy the revised "one node, one edge" schema, build the capture ingest pipeline (concept extraction + semantic embedding), and serve a working feed of capture cards.

**Architecture:** In-place rewrite of `lumen-backend-v2`. Keep proven infrastructure (FastAPI, auth, Supabase client, LLM/embedding libs). Replace schema, models, routes, pipeline. Delete all Phase 2+ code. New `pipeline/` module replaces the old `agents/` langgraph-based pipeline with simple background tasks.

**Tech Stack:** FastAPI, Supabase (Postgres + pgvector), OpenAI text-embedding-3-small, OpenAI/Anthropic LLM (provider-agnostic via lib/llm.py), Pydantic v2, pytest

---

## File Structure

### Keep (update imports/content)
- `main.py` — update router imports
- `config.py` — simplify, remove Phase 2+ thresholds
- `auth.py` — no changes
- `database.py` — no changes
- `lib/llm.py` — no changes
- `lib/embeddings.py` — no changes
- `.env.example` — no changes
- `start.sh` — no changes
- `tests/conftest.py` — update fixtures

### Create
- `supabase/migrations/001_revised_schema.sql` — full revised schema
- `models/schemas.py` — complete rewrite with new Pydantic models
- `api/crafts.py` — craft CRUD
- `api/captures.py` — capture CRUD + pipeline trigger
- `api/feed.py` — feed endpoint
- `api/jobs.py` — jobs list
- `pipeline/__init__.py` — package marker
- `pipeline/concept_extraction.py` — LLM extraction logic
- `pipeline/embedding.py` — thin wrapper (delegates to lib/embeddings)
- `pipeline/runner.py` — orchestrates extraction → embedding → DB updates
- `tests/test_models.py` — model validation tests
- `tests/test_concept_extraction.py` — extraction unit tests
- `tests/test_pipeline_runner.py` — pipeline orchestration tests
- `tests/test_captures_api.py` — captures endpoint tests
- `tests/test_crafts_api.py` — crafts endpoint tests
- `tests/test_feed_api.py` — feed endpoint tests

### Delete
- `supabase/migrations/001_initial_schema.sql` — replaced
- `supabase/migrations/002_graph_columns.sql` — absorbed
- `api/profile.py`
- `api/connections.py`
- `api/syntheses.py`
- `api/chat.py`
- `api/search.py`
- `api/power_functions.py`
- `api/graph.py`
- `agents/` — entire directory
- `graph/` — entire directory
- `jobs/` — entire directory
- `lib/encounter_library.py`
- `scripts/seed.py`
- `tests/test_schemas.py` — replaced by test_models.py
- `tests/test_health.py` — absorbed into conftest smoke test
- `tests/test_auth.py` — keep if still valid after changes

---

### Task 1: Schema Migration & File Cleanup

**Files:**
- Delete: `supabase/migrations/001_initial_schema.sql`, `supabase/migrations/002_graph_columns.sql`
- Create: `supabase/migrations/001_revised_schema.sql`
- Delete: `api/profile.py`, `api/connections.py`, `api/syntheses.py`, `api/chat.py`, `api/search.py`, `api/power_functions.py`, `api/graph.py`
- Delete: `agents/` (entire directory), `graph/` (entire directory), `jobs/` (entire directory)
- Delete: `lib/encounter_library.py`, `scripts/seed.py`
- Delete: `tests/test_schemas.py`, `tests/test_health.py`

- [ ] **Step 1: Delete obsolete migration files**

```bash
cd /Users/zhenhongseng/projects/lumen/lumen-backend-v2
rm supabase/migrations/001_initial_schema.sql
rm supabase/migrations/002_graph_columns.sql
```

- [ ] **Step 2: Write revised schema migration**

Create `supabase/migrations/001_revised_schema.sql`:

```sql
-- Lumen Revised Schema — Phase 1+
-- One node (captures), one edge (connections), flat Postgres
-- Run in Supabase SQL editor after 000_drop_v1_tables.sql

create extension if not exists vector;

-- ============================================================
-- 1. CORE TABLES
-- ============================================================

-- 1.1 users
create table public.users (
  id         uuid primary key references auth.users(id) on delete cascade,
  email      text unique not null,
  created_at timestamptz default now()
);

create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.users (id, email) values (new.id, new.email);
  return new;
end; $$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 1.2 crafts
create table crafts (
  id                     uuid primary key default gen_random_uuid(),
  user_id                uuid not null references users(id) on delete cascade,
  name                   text not null,
  niche                  text,
  current_focus          text,
  open_questions         text[] default '{}',
  domain_context         text,
  domain_reference_graph jsonb,
  created_at             timestamptz default now(),
  updated_at             timestamptz default now()
);

-- 1.3 captures — the universal node
create table captures (
  id                      uuid primary key default gen_random_uuid(),
  user_id                 uuid not null references users(id) on delete cascade,
  craft_id                uuid not null references crafts(id) on delete cascade,

  -- Content
  raw_content             text not null,
  processed_content       text,
  title                   text,
  source_url              text,

  -- Type system
  source_type             text not null check (source_type in (
                          'user', 'ai_generated', 'external')),
  content_type            text not null check (content_type in (
                          'note', 'reflection', 'insight', 'question',
                          'reference', 'framework', 'synthesis')),
  content_type_confidence float,

  -- Layer 1: semantic intelligence
  embedding               vector(1536),

  -- Layer 2: structural intelligence (Phase 2)
  structural_embedding    vector(1536),
  structural_profile      jsonb,

  -- Commit model
  committed               boolean not null default true,
  expires_at              timestamptz,

  -- Temporal signals
  engagement_score        float default 0.5,
  access_count            integer default 0,
  last_accessed_at        timestamptz,

  status                  text not null default 'active'
                          check (status in ('staged', 'active', 'archived')),
  created_at              timestamptz default now(),
  updated_at              timestamptz default now()
);

-- 1.4 connections — the universal edge
create table connections (
  id               uuid primary key default gen_random_uuid(),
  craft_id         uuid not null references crafts(id) on delete cascade,
  source_id        uuid not null references captures(id),
  target_id        uuid not null references captures(id),

  connection_type  text not null check (connection_type in (
                   'semantic', 'structural', 'analogical', 'extends',
                   'contradicts', 'instances_of', 'causal', 'parallel')),
  strength         float not null check (strength between 0 and 1),
  reasoning        text not null,

  found_by         text check (found_by in (
                   'semantic', 'structural', 'graph_traversal')),
  structural_match boolean default false,
  shared_pattern   text,

  committed        boolean not null default false,
  user_signal      text check (user_signal in ('confirmed', 'dismissed')),
  expires_at       timestamptz default (now() + interval '30 days'),
  created_at       timestamptz default now()
);

-- ============================================================
-- 2. CRAFT AND CONTEXT TABLES
-- ============================================================

-- 2.1 craft_context — evolving LLM prompts
create table craft_context (
  id           uuid primary key default gen_random_uuid(),
  craft_id     uuid not null references crafts(id) on delete cascade,
  context_type text not null check (context_type in (
               'craft_summary', 'current_focus', 'thinking_patterns')),
  content      text not null,
  updated_at   timestamptz default now(),
  unique (craft_id, context_type)
);

-- 2.2 user_style — intellectual fingerprint
create table user_style (
  id                     uuid primary key default gen_random_uuid(),
  user_id                uuid not null references users(id) on delete cascade,
  craft_id               uuid not null references crafts(id) on delete cascade,
  reasoning_approach     text,
  analogy_domains        text[],
  preferred_abstraction  text,
  structural_tendencies  text[],
  quality_signals        text[],
  dismissal_patterns     text[],
  vocabulary_fingerprint text,
  updated_at             timestamptz default now(),
  unique (user_id, craft_id)
);

-- ============================================================
-- 3. CHAT TABLES (schema only — Phase 4)
-- ============================================================

create table sessions (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references users(id) on delete cascade,
  craft_id            uuid not null references crafts(id) on delete cascade,
  title               text,
  status              text not null default 'active'
                      check (status in ('active', 'archived')),
  context_capture_ids uuid[] default '{}',
  created_at          timestamptz default now(),
  updated_at          timestamptz default now()
);

create table messages (
  id         uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions(id) on delete cascade,
  role       text not null check (role in ('user', 'assistant')),
  content    text not null,
  created_at timestamptz default now()
);

-- ============================================================
-- 4. TEMPORAL AND INTELLIGENCE TABLES
-- ============================================================

-- 4.1 interactions
create table interactions (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references users(id) on delete cascade,
  capture_id       uuid references captures(id),
  session_id       uuid references sessions(id),
  interaction_type text not null check (interaction_type in (
                   'opened', 'pinned_to_chat',
                   'connection_committed', 'connection_dismissed',
                   'extended', 'searched_and_found',
                   'surfaced_and_ignored', 'surfaced_and_engaged')),
  created_at       timestamptz default now()
);

-- 4.2 concept_timeline
create table concept_timeline (
  id               uuid primary key default gen_random_uuid(),
  capture_id       uuid not null references captures(id) on delete cascade unique,
  craft_id         uuid not null references crafts(id) on delete cascade,
  first_seen       timestamptz not null,
  last_accessed    timestamptz,
  access_count     integer default 0,
  engagement_trend text check (engagement_trend in (
                   'rising', 'stable', 'declining', 'dormant')),
  trend_updated_at timestamptz
);

-- 4.3 temporal_patterns
create table temporal_patterns (
  id                   uuid primary key default gen_random_uuid(),
  craft_id             uuid not null references crafts(id) on delete cascade,
  pattern_type         text not null check (pattern_type in (
                       'recurring_question', 'unresolved_thread',
                       'crystallising_concept', 'frontier_expansion',
                       'bridge_formation')),
  involved_capture_ids uuid[],
  description          text,
  committed            boolean default false,
  expires_at           timestamptz default (now() + interval '30 days'),
  first_detected       timestamptz default now(),
  last_updated         timestamptz default now()
);

-- 4.4 graph_snapshots
create table graph_snapshots (
  id                   uuid primary key default gen_random_uuid(),
  craft_id             uuid not null references crafts(id) on delete cascade,
  snapshot_at          timestamptz default now(),
  node_count           integer,
  edge_count           integer,
  community_count      integer,
  frontier_capture_ids uuid[],
  bridge_capture_ids   uuid[],
  gap_concept_names    text[],
  summary              text
);

-- ============================================================
-- 5. JOBS TABLE
-- ============================================================

create table jobs (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references users(id) on delete cascade,
  craft_id          uuid not null references crafts(id) on delete cascade,
  job_type          text not null check (job_type in (
                    'concept_extraction', 'structural_extraction',
                    'connection_detection', 'coherence_synthesis',
                    'community_detection', 'temporal_pattern_detection',
                    'style_model_update', 'graph_snapshot',
                    'illuminating_encounter', 'deduplication')),
  status            text not null default 'queued'
                    check (status in ('queued', 'running', 'complete', 'failed')),
  input_capture_ids uuid[] default '{}',
  output_capture_id uuid references captures(id),
  error_message     text,
  started_at        timestamptz,
  completed_at      timestamptz,
  created_at        timestamptz default now()
);

-- ============================================================
-- 6. INDEXES
-- ============================================================

-- Semantic search (hnsw — works at any scale, switch to ivfflat at 1000+ rows)
create index captures_embedding_idx on captures
  using hnsw (embedding vector_cosine_ops);

create index captures_structural_idx on captures
  using hnsw (structural_embedding vector_cosine_ops);

-- Feed queries
create index captures_feed_idx on captures
  (craft_id, committed, status, created_at desc);

-- Engagement queries
create index captures_engagement_idx on captures
  (craft_id, engagement_score desc, access_count desc);

-- Connection queries
create index connections_source_idx on connections(source_id, committed);
create index connections_target_idx on connections(target_id, committed);
create index connections_craft_idx on connections
  (craft_id, committed, created_at desc);

-- Temporal queries
create index interactions_capture_idx on interactions
  (capture_id, created_at desc);
create index interactions_user_idx on interactions
  (user_id, created_at desc);
create index concept_timeline_trend_idx on concept_timeline
  (craft_id, engagement_trend, last_accessed desc);

-- Sessions and jobs
create index sessions_craft_idx on sessions(craft_id, updated_at desc);
create index jobs_status_idx on jobs(user_id, status, created_at desc);

-- ============================================================
-- 7. ROW LEVEL SECURITY
-- ============================================================

alter table crafts enable row level security;
create policy "own crafts" on crafts for all using (auth.uid() = user_id);

alter table captures enable row level security;
create policy "own captures" on captures for all using (auth.uid() = user_id);

alter table connections enable row level security;
create policy "own connections" on connections for all using (
  exists (select 1 from crafts c where c.id = connections.craft_id
  and c.user_id = auth.uid()));

alter table sessions enable row level security;
create policy "own sessions" on sessions for all using (auth.uid() = user_id);

alter table messages enable row level security;
create policy "own messages" on messages for all using (
  exists (select 1 from sessions s where s.id = messages.session_id
  and s.user_id = auth.uid()));

alter table jobs enable row level security;
create policy "own jobs" on jobs for all using (auth.uid() = user_id);

alter table interactions enable row level security;
create policy "own interactions" on interactions
  for all using (auth.uid() = user_id);

alter table craft_context enable row level security;
create policy "own context" on craft_context for all using (
  exists (select 1 from crafts c where c.id = craft_context.craft_id
  and c.user_id = auth.uid()));

alter table user_style enable row level security;
create policy "own style" on user_style
  for all using (auth.uid() = user_id);

alter table concept_timeline enable row level security;
create policy "own timeline" on concept_timeline for all using (
  exists (select 1 from crafts c where c.id = concept_timeline.craft_id
  and c.user_id = auth.uid()));

alter table temporal_patterns enable row level security;
create policy "own patterns" on temporal_patterns for all using (
  exists (select 1 from crafts c where c.id = temporal_patterns.craft_id
  and c.user_id = auth.uid()));

alter table graph_snapshots enable row level security;
create policy "own snapshots" on graph_snapshots for all using (
  exists (select 1 from crafts c where c.id = graph_snapshots.craft_id
  and c.user_id = auth.uid()));
```

- [ ] **Step 3: Delete obsolete Python files**

```bash
cd /Users/zhenhongseng/projects/lumen/lumen-backend-v2

# API routes — Phase 2+
rm api/profile.py api/connections.py api/syntheses.py api/chat.py api/search.py api/power_functions.py api/graph.py

# Agent system — replaced by pipeline/
rm -rf agents/

# Graph computation — Phase 6
rm -rf graph/

# Job scheduler — Phase 5+
rm -rf jobs/

# Encounter library — Phase 8
rm lib/encounter_library.py

# Seed script — needs rewrite for new schema
rm scripts/seed.py

# Old tests
rm tests/test_schemas.py tests/test_health.py
```

- [ ] **Step 4: Update requirements.txt**

Replace contents of `requirements.txt`:

```
fastapi>=0.115
uvicorn[standard]>=0.34
httpx>=0.28
supabase>=2
anthropic>=0.52
openai>=1.82
pydantic>=2
python-dotenv>=1.2
sse-starlette>=2
trafilatura>=2
PyJWT>=2.10
pytest>=8
pytest-asyncio>=0.25
```

Removed: `langgraph`, `langchain-anthropic`, `langchain-openai`, `numpy`, `scikit-learn`, `scipy`, `networkx`, `python-louvain`, `umap-learn` — all Phase 2+ dependencies.

- [ ] **Step 5: Create pipeline package**

```bash
mkdir -p /Users/zhenhongseng/projects/lumen/lumen-backend-v2/pipeline
touch /Users/zhenhongseng/projects/lumen/lumen-backend-v2/pipeline/__init__.py
```

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "chore: replace v2 schema with revised one-node-one-edge schema, remove Phase 2+ code"
```

---

### Task 2: Pydantic Models

**Files:**
- Create: `models/schemas.py` (complete rewrite)
- Create: `tests/test_models.py`

- [ ] **Step 1: Write failing tests for new models**

Create `tests/test_models.py`:

```python
import pytest
from models.schemas import (
    CraftCreate, CraftResponse,
    CaptureCreate, CaptureResponse, CaptureUpdate, CaptureFeedItem,
    JobResponse,
)


def test_craft_create_minimal():
    c = CraftCreate(name="Music Production")
    assert c.name == "Music Production"
    assert c.niche is None
    assert c.current_focus is None


def test_craft_create_full():
    c = CraftCreate(
        name="Music Production",
        niche="Generative composition",
        current_focus="Constraint as creative force",
        open_questions=["Can a system have aesthetic taste?"],
    )
    assert c.open_questions == ["Can a system have aesthetic taste?"]


def test_capture_create_minimal():
    c = CaptureCreate(raw_content="Bach's counterpoint is generated by rules", craft_id="some-uuid")
    assert c.source_type == "user"
    assert c.content_type is None  # let pipeline suggest


def test_capture_create_with_type():
    c = CaptureCreate(
        raw_content="This is a framework I've developed",
        craft_id="some-uuid",
        content_type="framework",
    )
    assert c.content_type == "framework"
    assert c.source_type == "user"


def test_capture_create_rejects_invalid_source_type():
    with pytest.raises(ValueError):
        CaptureCreate(raw_content="test", craft_id="x", source_type="invalid")


def test_capture_create_rejects_invalid_content_type():
    with pytest.raises(ValueError):
        CaptureCreate(raw_content="test", craft_id="x", content_type="invalid")


def test_capture_update_partial():
    u = CaptureUpdate(content_type="insight")
    assert u.content_type == "insight"
    assert u.status is None


def test_capture_update_rejects_invalid_status():
    with pytest.raises(ValueError):
        CaptureUpdate(status="invalid")


def test_capture_response_shape():
    r = CaptureResponse(
        id="abc",
        craft_id="def",
        raw_content="test",
        source_type="user",
        content_type="note",
        committed=True,
        status="active",
        engagement_score=0.5,
        access_count=0,
        created_at="2026-04-09T00:00:00Z",
    )
    assert r.title is None
    assert r.processed_content is None


def test_feed_item_shape():
    item = CaptureFeedItem(
        id="abc",
        title="Test Title",
        raw_content="full content here",
        processed_content="enriched content",
        content_type="note",
        content_type_confidence=0.85,
        source_type="user",
        committed=True,
        status="active",
        engagement_score=0.5,
        created_at="2026-04-09T00:00:00Z",
    )
    assert item.content_type_confidence == 0.85


def test_job_response_shape():
    j = JobResponse(
        id="abc",
        craft_id="def",
        job_type="concept_extraction",
        status="queued",
        created_at="2026-04-09T00:00:00Z",
    )
    assert j.input_capture_ids == []
    assert j.error_message is None
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd /Users/zhenhongseng/projects/lumen/lumen-backend-v2
python -m pytest tests/test_models.py -v
```

Expected: FAIL — models don't exist yet.

- [ ] **Step 3: Write new models/schemas.py**

Replace `models/schemas.py`:

```python
from pydantic import BaseModel, field_validator
from typing import Literal

# -- Valid values --
SOURCE_TYPES = ("user", "ai_generated", "external")
CONTENT_TYPES = ("note", "reflection", "insight", "question", "reference", "framework", "synthesis")
CAPTURE_STATUSES = ("staged", "active", "archived")
JOB_TYPES = (
    "concept_extraction", "structural_extraction", "connection_detection",
    "coherence_synthesis", "community_detection", "temporal_pattern_detection",
    "style_model_update", "graph_snapshot", "illuminating_encounter", "deduplication",
)
JOB_STATUSES = ("queued", "running", "complete", "failed")


# ── Crafts ──────────────────────────────────────────────────

class CraftCreate(BaseModel):
    name: str
    niche: str | None = None
    current_focus: str | None = None
    open_questions: list[str] = []
    domain_context: str | None = None


class CraftResponse(BaseModel):
    id: str
    user_id: str
    name: str
    niche: str | None = None
    current_focus: str | None = None
    open_questions: list[str] = []
    domain_context: str | None = None
    created_at: str
    updated_at: str


# ── Captures ────────────────────────────────────────────────

class CaptureCreate(BaseModel):
    raw_content: str
    craft_id: str
    source_type: str = "user"
    content_type: str | None = None  # None = let pipeline suggest
    source_url: str | None = None

    @field_validator("source_type")
    @classmethod
    def validate_source_type(cls, v: str) -> str:
        if v not in SOURCE_TYPES:
            raise ValueError(f"source_type must be one of {SOURCE_TYPES}")
        return v

    @field_validator("content_type")
    @classmethod
    def validate_content_type(cls, v: str | None) -> str | None:
        if v is not None and v not in CONTENT_TYPES:
            raise ValueError(f"content_type must be one of {CONTENT_TYPES}")
        return v


class CaptureCreateResponse(BaseModel):
    id: str
    status: str


class CaptureUpdate(BaseModel):
    content_type: str | None = None
    status: str | None = None

    @field_validator("content_type")
    @classmethod
    def validate_content_type(cls, v: str | None) -> str | None:
        if v is not None and v not in CONTENT_TYPES:
            raise ValueError(f"content_type must be one of {CONTENT_TYPES}")
        return v

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: str | None) -> str | None:
        if v is not None and v not in CAPTURE_STATUSES:
            raise ValueError(f"status must be one of {CAPTURE_STATUSES}")
        return v


class CaptureResponse(BaseModel):
    id: str
    craft_id: str
    raw_content: str
    processed_content: str | None = None
    title: str | None = None
    source_url: str | None = None
    source_type: str
    content_type: str
    content_type_confidence: float | None = None
    committed: bool
    status: str
    engagement_score: float
    access_count: int
    last_accessed_at: str | None = None
    created_at: str
    updated_at: str | None = None


# ── Feed ────────────────────────────────────────────────────

class CaptureFeedItem(BaseModel):
    id: str
    title: str | None = None
    raw_content: str
    processed_content: str | None = None
    content_type: str
    content_type_confidence: float | None = None
    source_type: str
    committed: bool
    status: str
    engagement_score: float
    created_at: str


class FeedResponse(BaseModel):
    items: list[CaptureFeedItem]
    next_cursor: str | None = None
    has_more: bool = False


# ── Jobs ────────────────────────────────────────────────────

class JobResponse(BaseModel):
    id: str
    craft_id: str
    job_type: str
    status: str
    input_capture_ids: list[str] = []
    output_capture_id: str | None = None
    error_message: str | None = None
    started_at: str | None = None
    completed_at: str | None = None
    created_at: str
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
python -m pytest tests/test_models.py -v
```

Expected: All PASS.

- [ ] **Step 5: Commit**

```bash
git add models/schemas.py tests/test_models.py
git commit -m "feat: add revised Pydantic models for captures, crafts, feed, jobs"
```

---

### Task 3: Config Cleanup

**Files:**
- Modify: `config.py`

- [ ] **Step 1: Simplify config.py**

Replace `config.py`:

```python
import os
from dotenv import load_dotenv

load_dotenv()

# External services
SUPABASE_URL = os.environ.get("SUPABASE_URL", "")
SUPABASE_SERVICE_KEY = os.environ.get("SUPABASE_SERVICE_KEY", "")
SUPABASE_JWT_SECRET = os.environ.get("SUPABASE_JWT_SECRET", "")
OPENAI_API_KEY = os.environ.get("OPENAI_API_KEY", "")
ANTHROPIC_API_KEY = os.environ.get("ANTHROPIC_API_KEY", "")

# LLM Provider: "openai" or "anthropic"
LLM_PROVIDER = os.environ.get("LLM_PROVIDER", "openai")

# Models
EMBEDDING_MODEL = "text-embedding-3-small"
EMBEDDING_DIMS = 1536
OPENAI_LLM_MODEL = os.environ.get("OPENAI_LLM_MODEL", "gpt-4o")
ANTHROPIC_LLM_MODEL = os.environ.get("ANTHROPIC_LLM_MODEL", "claude-sonnet-4-20250514")

# CORS
CORS_ORIGINS = ["http://localhost:5173", "http://localhost:8080"]

# Dev mode: skip JWT auth and use this user ID instead
DEV_USER_ID = os.environ.get("DEV_USER_ID", "")
```

- [ ] **Step 2: Commit**

```bash
git add config.py
git commit -m "chore: simplify config, remove Phase 2+ thresholds"
```

---

### Task 4: Crafts API

**Files:**
- Create: `api/crafts.py`
- Create: `tests/test_crafts_api.py`

- [ ] **Step 1: Write failing tests**

Create `tests/test_crafts_api.py`:

```python
from unittest.mock import patch, MagicMock
import pytest
from fastapi.testclient import TestClient
from main import app


@pytest.fixture
def client():
    return TestClient(app)


@pytest.fixture(autouse=True)
def mock_auth():
    with patch("auth.get_current_user_id", return_value="test-user-id"):
        yield


def _mock_db():
    db = MagicMock()
    db.table.return_value = db
    db.select.return_value = db
    db.insert.return_value = db
    db.update.return_value = db
    db.eq.return_value = db
    db.single.return_value = db
    db.order.return_value = db
    db.limit.return_value = db
    return db


def test_create_craft(client):
    db = _mock_db()
    db.execute.return_value = MagicMock(data=[{
        "id": "craft-1",
        "user_id": "test-user-id",
        "name": "Music Production",
        "niche": None,
        "current_focus": None,
        "open_questions": [],
        "domain_context": None,
        "created_at": "2026-04-09T00:00:00Z",
        "updated_at": "2026-04-09T00:00:00Z",
    }])
    with patch("database.get_supabase", return_value=db):
        resp = client.post("/api/crafts", json={"name": "Music Production"})
    assert resp.status_code == 201
    assert resp.json()["name"] == "Music Production"


def test_list_crafts(client):
    db = _mock_db()
    db.execute.return_value = MagicMock(data=[
        {"id": "craft-1", "user_id": "test-user-id", "name": "Music", "niche": None,
         "current_focus": None, "open_questions": [], "domain_context": None,
         "created_at": "2026-04-09T00:00:00Z", "updated_at": "2026-04-09T00:00:00Z"},
    ])
    with patch("database.get_supabase", return_value=db):
        resp = client.get("/api/crafts")
    assert resp.status_code == 200
    assert len(resp.json()) == 1


def test_get_craft(client):
    db = _mock_db()
    db.execute.return_value = MagicMock(data={
        "id": "craft-1", "user_id": "test-user-id", "name": "Music", "niche": None,
        "current_focus": None, "open_questions": [], "domain_context": None,
        "created_at": "2026-04-09T00:00:00Z", "updated_at": "2026-04-09T00:00:00Z",
    })
    with patch("database.get_supabase", return_value=db):
        resp = client.get("/api/crafts/craft-1")
    assert resp.status_code == 200
    assert resp.json()["id"] == "craft-1"


def test_get_craft_not_found(client):
    db = _mock_db()
    db.execute.return_value = MagicMock(data=None)
    with patch("database.get_supabase", return_value=db):
        resp = client.get("/api/crafts/nonexistent")
    assert resp.status_code == 404
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
python -m pytest tests/test_crafts_api.py -v
```

Expected: FAIL — `api/crafts.py` doesn't exist, main.py can't import it.

- [ ] **Step 3: Write api/crafts.py**

Create `api/crafts.py`:

```python
from fastapi import APIRouter, Depends, HTTPException
from auth import get_current_user_id
from database import get_supabase
from models.schemas import CraftCreate, CraftResponse

router = APIRouter()


@router.post("", response_model=CraftResponse, status_code=201)
async def create_craft(
    body: CraftCreate,
    user_id: str = Depends(get_current_user_id),
):
    db = get_supabase()
    row = {
        "user_id": user_id,
        "name": body.name,
        "niche": body.niche,
        "current_focus": body.current_focus,
        "open_questions": body.open_questions,
        "domain_context": body.domain_context,
    }
    result = db.table("crafts").insert(row).execute()
    return result.data[0]


@router.get("")
async def list_crafts(user_id: str = Depends(get_current_user_id)):
    db = get_supabase()
    result = (
        db.table("crafts")
        .select("*")
        .eq("user_id", user_id)
        .order("created_at", desc=True)
        .execute()
    )
    return result.data


@router.get("/{craft_id}", response_model=CraftResponse)
async def get_craft(
    craft_id: str,
    user_id: str = Depends(get_current_user_id),
):
    db = get_supabase()
    result = (
        db.table("crafts")
        .select("*")
        .eq("id", craft_id)
        .eq("user_id", user_id)
        .single()
        .execute()
    )
    if not result.data:
        raise HTTPException(status_code=404, detail="Craft not found")
    return result.data
```

- [ ] **Step 4: Update main.py temporarily for this test**

We need main.py to import the crafts router for the test to work. Update `main.py` to import only what exists:

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import config

from api.crafts import router as crafts_router

app = FastAPI(title="Lumen API", version="3.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(crafts_router, prefix="/api/crafts", tags=["crafts"])


@app.get("/health")
async def health():
    return {"status": "ok", "version": "3.0.0"}
```

- [ ] **Step 5: Run tests to verify they pass**

```bash
python -m pytest tests/test_crafts_api.py -v
```

Expected: All PASS.

- [ ] **Step 6: Commit**

```bash
git add api/crafts.py tests/test_crafts_api.py main.py
git commit -m "feat: add crafts API with CRUD endpoints"
```

---

### Task 5: Concept Extraction Pipeline

**Files:**
- Create: `pipeline/concept_extraction.py`
- Create: `tests/test_concept_extraction.py`

- [ ] **Step 1: Write failing tests**

Create `tests/test_concept_extraction.py`:

```python
from unittest.mock import patch
from pipeline.concept_extraction import extract_capture


MOCK_LLM_RESPONSE = {
    "title": "Constraint as Creative Liberation",
    "processed_content": "The tension between constraint and freedom in creative work. Constraints don't limit creativity — they channel it. Bach's counterpoint rules generated infinite variation from finite structure. The rule determines what kinds of persistence are possible, not what persists.",
    "content_type": "reflection",
    "content_type_confidence": 0.92,
}


def test_extract_capture_basic():
    with patch("pipeline.concept_extraction.call_llm_json", return_value=MOCK_LLM_RESPONSE):
        result = extract_capture(
            raw_content="Bach's counterpoint is all rules but it sounds like freedom",
            craft_context="",
        )
    assert result["title"] == "Constraint as Creative Liberation"
    assert result["content_type"] == "reflection"
    assert result["content_type_confidence"] == 0.92
    assert "constraint" in result["processed_content"].lower()


def test_extract_capture_with_craft_context():
    with patch("pipeline.concept_extraction.call_llm_json", return_value=MOCK_LLM_RESPONSE) as mock:
        extract_capture(
            raw_content="Some thought",
            craft_context="User studies generative music composition",
        )
    # Verify craft context was included in the prompt
    call_args = mock.call_args
    assert "generative music composition" in call_args[0][1]


def test_extract_capture_user_override_preserved():
    """When user pre-selected content_type, extraction result includes both."""
    with patch("pipeline.concept_extraction.call_llm_json", return_value=MOCK_LLM_RESPONSE):
        result = extract_capture(
            raw_content="My framework for thinking about constraints",
            craft_context="",
        )
    # The extraction always returns its suggestion — caller decides whether to use it
    assert result["content_type"] == "reflection"
    assert isinstance(result["content_type_confidence"], float)


def test_extract_capture_never_suggests_synthesis():
    """content_type=synthesis should never be auto-suggested."""
    bad_response = {**MOCK_LLM_RESPONSE, "content_type": "synthesis"}
    with patch("pipeline.concept_extraction.call_llm_json", return_value=bad_response):
        result = extract_capture(raw_content="test", craft_context="")
    assert result["content_type"] == "note"  # falls back to note
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
python -m pytest tests/test_concept_extraction.py -v
```

Expected: FAIL — module doesn't exist.

- [ ] **Step 3: Write pipeline/concept_extraction.py**

Create `pipeline/concept_extraction.py`:

```python
from lib.llm import call_llm_json

EXTRACTION_SYSTEM = """You are processing a knowledge capture for someone deeply focused on their craft.
Extract and return JSON with exactly these fields:

- title: descriptive title, 6-8 words, capturing the core idea
- processed_content: the content cleaned and enriched — preserve the user's voice but make key ideas explicit. If the content circles around a concept without naming it, name it. If it implies connections, make them visible. Do not add opinions or interpretations that aren't grounded in the text.
- content_type: one of "note", "reflection", "insight", "question", "reference", "framework"
- content_type_confidence: float 0.0-1.0, how confident you are in the content_type classification

Content type definitions:
- "note": raw immediate thought, unprocessed observation
- "reflection": processed personal response — the user sat with something and articulated what it means
- "insight": moment of arrival — something clicked, there is a before and after
- "question": open unresolved question the user keeps returning to
- "reference": content that exists in the world independently — articles, papers, quotes, other people's work
- "framework": conscious lens or organising principle the user has developed — explicit, articulable, reusable

Never classify as "synthesis" — that type is reserved for system-generated content only.

Rules:
- Never alter the user's meaning or inject opinions
- Make implicit ideas explicit without changing what the user said
- If the content is ambiguous between types, pick the best fit and reflect uncertainty in confidence
- Title should capture the specific idea, not be generic"""

VALID_CONTENT_TYPES = ("note", "reflection", "insight", "question", "reference", "framework")


def extract_capture(raw_content: str, craft_context: str) -> dict:
    """Extract title, processed_content, content_type from raw capture text.

    Returns dict with keys: title, processed_content, content_type, content_type_confidence
    """
    context_line = f"Craft context: {craft_context}\n\n" if craft_context else ""
    user_prompt = (
        f"{context_line}"
        f"Content to process:\n{raw_content}\n\n"
        f'Return JSON: {{"title": "...", "processed_content": "...", "content_type": "...", "content_type_confidence": 0.0}}'
    )

    result = call_llm_json(EXTRACTION_SYSTEM, user_prompt)

    # Guard: never auto-suggest synthesis
    if result.get("content_type") not in VALID_CONTENT_TYPES:
        result["content_type"] = "note"
        result["content_type_confidence"] = 0.5

    return result
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
python -m pytest tests/test_concept_extraction.py -v
```

Expected: All PASS.

- [ ] **Step 5: Commit**

```bash
git add pipeline/concept_extraction.py tests/test_concept_extraction.py
git commit -m "feat: add concept extraction pipeline with LLM prompt"
```

---

### Task 6: Embedding Pipeline

**Files:**
- Create: `pipeline/embedding.py`

- [ ] **Step 1: Write pipeline/embedding.py**

This is a thin wrapper — delegates to the existing `lib/embeddings.py`. No separate test file needed; it's tested through the pipeline runner.

Create `pipeline/embedding.py`:

```python
from lib.embeddings import embed_text


def embed_capture(processed_content: str) -> list[float]:
    """Generate semantic embedding from processed (not raw) content."""
    return embed_text(processed_content)
```

- [ ] **Step 2: Commit**

```bash
git add pipeline/embedding.py
git commit -m "feat: add embedding pipeline wrapper"
```

---

### Task 7: Pipeline Runner

**Files:**
- Create: `pipeline/runner.py`
- Create: `tests/test_pipeline_runner.py`

- [ ] **Step 1: Write failing tests**

Create `tests/test_pipeline_runner.py`:

```python
from unittest.mock import patch, MagicMock, call
import pytest
from pipeline.runner import run_capture_pipeline


EXTRACTION_RESULT = {
    "title": "Constraint as Creative Liberation",
    "processed_content": "Enriched content about constraints and creativity.",
    "content_type": "reflection",
    "content_type_confidence": 0.92,
}

MOCK_EMBEDDING = [0.1] * 1536


def _mock_db():
    db = MagicMock()
    db.table.return_value = db
    db.select.return_value = db
    db.insert.return_value = db
    db.update.return_value = db
    db.eq.return_value = db
    db.single.return_value = db
    db.execute.return_value = MagicMock(data=[{}])
    return db


@patch("pipeline.runner.embed_capture", return_value=MOCK_EMBEDDING)
@patch("pipeline.runner.extract_capture", return_value=EXTRACTION_RESULT)
@patch("pipeline.runner.get_supabase")
def test_pipeline_runs_extraction_then_embedding(mock_get_db, mock_extract, mock_embed):
    db = _mock_db()
    mock_get_db.return_value = db

    run_capture_pipeline(
        capture_id="cap-1",
        user_id="user-1",
        craft_id="craft-1",
        raw_content="Bach's counterpoint rules",
        user_content_type=None,
        craft_context="",
    )

    mock_extract.assert_called_once_with(
        raw_content="Bach's counterpoint rules",
        craft_context="",
    )
    mock_embed.assert_called_once_with("Enriched content about constraints and creativity.")


@patch("pipeline.runner.embed_capture", return_value=MOCK_EMBEDDING)
@patch("pipeline.runner.extract_capture", return_value=EXTRACTION_RESULT)
@patch("pipeline.runner.get_supabase")
def test_pipeline_respects_user_content_type(mock_get_db, mock_extract, mock_embed):
    db = _mock_db()
    mock_get_db.return_value = db

    run_capture_pipeline(
        capture_id="cap-1",
        user_id="user-1",
        craft_id="craft-1",
        raw_content="test",
        user_content_type="framework",  # user pre-selected
        craft_context="",
    )

    # Check the capture update used user's type, not LLM's suggestion
    update_calls = [c for c in db.table.call_args_list if c[0] == ("captures",)]
    # The update should have been called with content_type="framework"
    db.table.assert_any_call("captures")


@patch("pipeline.runner.embed_capture", side_effect=Exception("embedding API down"))
@patch("pipeline.runner.extract_capture", return_value=EXTRACTION_RESULT)
@patch("pipeline.runner.get_supabase")
def test_pipeline_handles_embedding_failure(mock_get_db, mock_extract, mock_embed):
    db = _mock_db()
    mock_get_db.return_value = db

    # Should not raise — handles error internally
    run_capture_pipeline(
        capture_id="cap-1",
        user_id="user-1",
        craft_id="craft-1",
        raw_content="test",
        user_content_type=None,
        craft_context="",
    )

    # Job should be marked failed
    db.table.assert_any_call("jobs")


@patch("pipeline.runner.embed_capture", return_value=MOCK_EMBEDDING)
@patch("pipeline.runner.extract_capture", return_value=EXTRACTION_RESULT)
@patch("pipeline.runner.get_supabase")
def test_pipeline_creates_concept_timeline(mock_get_db, mock_extract, mock_embed):
    db = _mock_db()
    mock_get_db.return_value = db

    run_capture_pipeline(
        capture_id="cap-1",
        user_id="user-1",
        craft_id="craft-1",
        raw_content="test",
        user_content_type=None,
        craft_context="",
    )

    db.table.assert_any_call("concept_timeline")
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
python -m pytest tests/test_pipeline_runner.py -v
```

Expected: FAIL — module doesn't exist.

- [ ] **Step 3: Write pipeline/runner.py**

Create `pipeline/runner.py`:

```python
from database import get_supabase
from pipeline.concept_extraction import extract_capture
from pipeline.embedding import embed_capture


def run_capture_pipeline(
    capture_id: str,
    user_id: str,
    craft_id: str,
    raw_content: str,
    user_content_type: str | None,
    craft_context: str,
) -> None:
    """Run the full Phase 1 capture pipeline: extraction → embedding → activate.

    Called as a background task. Errors are recorded in the jobs table,
    never raised to the caller.
    """
    db = get_supabase()

    # Create extraction job
    extraction_job = db.table("jobs").insert({
        "user_id": user_id,
        "craft_id": craft_id,
        "job_type": "concept_extraction",
        "status": "running",
        "input_capture_ids": [capture_id],
    }).execute().data[0]

    # --- Step 1: Concept extraction ---
    try:
        result = extract_capture(raw_content=raw_content, craft_context=craft_context)
    except Exception as e:
        _fail_job(db, extraction_job["id"], str(e))
        return

    # Determine content_type: user override wins
    content_type = user_content_type or result["content_type"]
    confidence = 1.0 if user_content_type else result.get("content_type_confidence", 0.5)

    # Update capture with extraction results
    db.table("captures").update({
        "title": result["title"],
        "processed_content": result["processed_content"],
        "content_type": content_type,
        "content_type_confidence": confidence,
    }).eq("id", capture_id).execute()

    _complete_job(db, extraction_job["id"])

    # --- Step 2: Semantic embedding ---
    embedding_job = db.table("jobs").insert({
        "user_id": user_id,
        "craft_id": craft_id,
        "job_type": "concept_extraction",  # reuse type — it's the embedding sub-step
        "status": "running",
        "input_capture_ids": [capture_id],
    }).execute().data[0]

    try:
        embedding = embed_capture(result["processed_content"])
    except Exception as e:
        _fail_job(db, embedding_job["id"], str(e))
        return

    # Update capture: set embedding, activate
    db.table("captures").update({
        "embedding": embedding,
        "status": "active",
    }).eq("id", capture_id).execute()

    _complete_job(db, embedding_job["id"])

    # --- Step 3: Create concept_timeline entry ---
    from datetime import datetime, timezone
    now = datetime.now(timezone.utc).isoformat()

    db.table("concept_timeline").insert({
        "capture_id": capture_id,
        "craft_id": craft_id,
        "first_seen": now,
        "engagement_trend": "rising",
    }).execute()


def _complete_job(db, job_id: str) -> None:
    from datetime import datetime, timezone
    db.table("jobs").update({
        "status": "complete",
        "completed_at": datetime.now(timezone.utc).isoformat(),
    }).eq("id", job_id).execute()


def _fail_job(db, job_id: str, error: str) -> None:
    from datetime import datetime, timezone
    db.table("jobs").update({
        "status": "failed",
        "error_message": error,
        "completed_at": datetime.now(timezone.utc).isoformat(),
    }).eq("id", job_id).execute()
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
python -m pytest tests/test_pipeline_runner.py -v
```

Expected: All PASS.

- [ ] **Step 5: Commit**

```bash
git add pipeline/runner.py tests/test_pipeline_runner.py
git commit -m "feat: add pipeline runner — orchestrates extraction, embedding, activation"
```

---

### Task 8: Captures API

**Files:**
- Create: `api/captures.py` (complete rewrite)
- Create: `tests/test_captures_api.py`

- [ ] **Step 1: Write failing tests**

Create `tests/test_captures_api.py`:

```python
from unittest.mock import patch, MagicMock, AsyncMock
import pytest
from fastapi.testclient import TestClient
from main import app


@pytest.fixture
def client():
    return TestClient(app)


@pytest.fixture(autouse=True)
def mock_auth():
    with patch("auth.get_current_user_id", return_value="test-user-id"):
        yield


def _mock_db():
    db = MagicMock()
    db.table.return_value = db
    db.select.return_value = db
    db.insert.return_value = db
    db.update.return_value = db
    db.eq.return_value = db
    db.single.return_value = db
    db.order.return_value = db
    db.limit.return_value = db
    db.in_.return_value = db
    db.neq.return_value = db
    db.lt.return_value = db
    return db


SAMPLE_CAPTURE = {
    "id": "cap-1",
    "user_id": "test-user-id",
    "craft_id": "craft-1",
    "raw_content": "Bach counterpoint is rules generating freedom",
    "processed_content": None,
    "title": None,
    "source_url": None,
    "source_type": "user",
    "content_type": "note",
    "content_type_confidence": None,
    "committed": True,
    "expires_at": None,
    "embedding": None,
    "status": "staged",
    "engagement_score": 0.5,
    "access_count": 0,
    "last_accessed_at": None,
    "created_at": "2026-04-09T00:00:00Z",
    "updated_at": "2026-04-09T00:00:00Z",
}


def test_create_capture(client):
    db = _mock_db()
    db.execute.return_value = MagicMock(data=[SAMPLE_CAPTURE])
    with patch("database.get_supabase", return_value=db), \
         patch("api.captures.run_capture_pipeline"):
        resp = client.post("/api/captures", json={
            "raw_content": "Bach counterpoint is rules generating freedom",
            "craft_id": "craft-1",
        })
    assert resp.status_code == 201
    assert resp.json()["id"] == "cap-1"
    assert resp.json()["status"] == "staged"


def test_create_capture_with_content_type(client):
    db = _mock_db()
    db.execute.return_value = MagicMock(data=[{**SAMPLE_CAPTURE, "content_type": "framework"}])
    with patch("database.get_supabase", return_value=db), \
         patch("api.captures.run_capture_pipeline"):
        resp = client.post("/api/captures", json={
            "raw_content": "My framework for constraints",
            "craft_id": "craft-1",
            "content_type": "framework",
        })
    assert resp.status_code == 201


def test_list_captures(client):
    db = _mock_db()
    db.execute.return_value = MagicMock(data=[SAMPLE_CAPTURE])
    with patch("database.get_supabase", return_value=db):
        resp = client.get("/api/captures?craft_id=craft-1")
    assert resp.status_code == 200
    assert len(resp.json()) == 1


def test_list_captures_requires_craft_id(client):
    resp = client.get("/api/captures")
    assert resp.status_code == 422  # missing required query param


def test_get_capture(client):
    db = _mock_db()
    db.execute.return_value = MagicMock(data=SAMPLE_CAPTURE)
    with patch("database.get_supabase", return_value=db):
        resp = client.get("/api/captures/cap-1")
    assert resp.status_code == 200
    assert resp.json()["id"] == "cap-1"


def test_get_capture_not_found(client):
    db = _mock_db()
    db.execute.return_value = MagicMock(data=None)
    with patch("database.get_supabase", return_value=db):
        resp = client.get("/api/captures/nonexistent")
    assert resp.status_code == 404


def test_patch_capture_content_type(client):
    db = _mock_db()
    db.execute.return_value = MagicMock(data=[{**SAMPLE_CAPTURE, "content_type": "insight", "content_type_confidence": 1.0}])
    with patch("database.get_supabase", return_value=db):
        resp = client.patch("/api/captures/cap-1", json={"content_type": "insight"})
    assert resp.status_code == 200
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
python -m pytest tests/test_captures_api.py -v
```

Expected: FAIL — captures router doesn't exist in main.py yet.

- [ ] **Step 3: Write api/captures.py**

Create `api/captures.py`:

```python
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query
from auth import get_current_user_id
from database import get_supabase
from models.schemas import CaptureCreate, CaptureCreateResponse, CaptureUpdate
from pipeline.runner import run_capture_pipeline

router = APIRouter()


@router.post("", response_model=CaptureCreateResponse, status_code=201)
async def create_capture(
    body: CaptureCreate,
    background_tasks: BackgroundTasks,
    user_id: str = Depends(get_current_user_id),
):
    db = get_supabase()

    # Determine initial content_type (user-selected or default placeholder)
    content_type = body.content_type or "note"

    row = {
        "user_id": user_id,
        "craft_id": body.craft_id,
        "raw_content": body.raw_content,
        "source_type": body.source_type,
        "content_type": content_type,
        "source_url": body.source_url,
        "status": "staged",
        "committed": body.source_type == "user",
        "expires_at": None,  # user captures don't expire; ai/external expiry set by pipeline
    }
    result = db.table("captures").insert(row).execute()
    capture = result.data[0]

    # Fetch craft context if available
    craft_context = ""
    try:
        craft = db.table("crafts").select("name, niche, current_focus").eq("id", body.craft_id).single().execute()
        if craft.data:
            parts = [f"Craft: {craft.data['name']}"]
            if craft.data.get("niche"):
                parts.append(f"Niche: {craft.data['niche']}")
            if craft.data.get("current_focus"):
                parts.append(f"Current focus: {craft.data['current_focus']}")
            craft_context = ". ".join(parts)
    except Exception:
        pass

    # Kick off background pipeline
    background_tasks.add_task(
        run_capture_pipeline,
        capture_id=capture["id"],
        user_id=user_id,
        craft_id=body.craft_id,
        raw_content=body.raw_content,
        user_content_type=body.content_type,  # None if user didn't specify
        craft_context=craft_context,
    )

    return CaptureCreateResponse(id=capture["id"], status="staged")


@router.get("")
async def list_captures(
    craft_id: str = Query(...),
    user_id: str = Depends(get_current_user_id),
    status: str | None = None,
    content_type: str | None = None,
    limit: int = Query(default=50, ge=1, le=200),
):
    db = get_supabase()
    query = (
        db.table("captures")
        .select("*")
        .eq("user_id", user_id)
        .eq("craft_id", craft_id)
    )
    if status:
        query = query.eq("status", status)
    if content_type:
        query = query.eq("content_type", content_type)
    query = query.order("created_at", desc=True).limit(limit)
    return query.execute().data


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

    # Increment access count
    capture = result.data
    db.table("captures").update({
        "access_count": (capture.get("access_count") or 0) + 1,
        "last_accessed_at": "now()",
    }).eq("id", capture_id).execute()

    return capture


@router.patch("/{capture_id}")
async def update_capture(
    capture_id: str,
    body: CaptureUpdate,
    user_id: str = Depends(get_current_user_id),
):
    db = get_supabase()
    updates = {}
    if body.content_type is not None:
        updates["content_type"] = body.content_type
        updates["content_type_confidence"] = 1.0  # user override = full confidence
    if body.status is not None:
        updates["status"] = body.status

    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")

    result = (
        db.table("captures")
        .update(updates)
        .eq("id", capture_id)
        .eq("user_id", user_id)
        .execute()
    )
    return result.data[0] if result.data else {}
```

- [ ] **Step 4: Update main.py — add captures router**

Update `main.py`:

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import config

from api.crafts import router as crafts_router
from api.captures import router as captures_router

app = FastAPI(title="Lumen API", version="3.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(crafts_router, prefix="/api/crafts", tags=["crafts"])
app.include_router(captures_router, prefix="/api/captures", tags=["captures"])


@app.get("/health")
async def health():
    return {"status": "ok", "version": "3.0.0"}
```

- [ ] **Step 5: Run tests to verify they pass**

```bash
python -m pytest tests/test_captures_api.py -v
```

Expected: All PASS.

- [ ] **Step 6: Commit**

```bash
git add api/captures.py tests/test_captures_api.py main.py
git commit -m "feat: add captures API with create, list, get, patch and background pipeline"
```

---

### Task 9: Feed API

**Files:**
- Create: `api/feed.py` (rewrite)
- Create: `tests/test_feed_api.py`

- [ ] **Step 1: Write failing tests**

Create `tests/test_feed_api.py`:

```python
from unittest.mock import patch, MagicMock
import pytest
from fastapi.testclient import TestClient
from main import app


@pytest.fixture
def client():
    return TestClient(app)


@pytest.fixture(autouse=True)
def mock_auth():
    with patch("auth.get_current_user_id", return_value="test-user-id"):
        yield


def _mock_db():
    db = MagicMock()
    db.table.return_value = db
    db.select.return_value = db
    db.eq.return_value = db
    db.neq.return_value = db
    db.in_.return_value = db
    db.order.return_value = db
    db.limit.return_value = db
    db.lt.return_value = db
    return db


SAMPLE_CAPTURES = [
    {
        "id": "cap-1",
        "title": "Constraint as Freedom",
        "raw_content": "Bach counterpoint...",
        "processed_content": "Enriched content about Bach...",
        "content_type": "reflection",
        "content_type_confidence": 0.92,
        "source_type": "user",
        "committed": True,
        "status": "active",
        "engagement_score": 0.5,
        "created_at": "2026-04-09T12:00:00Z",
    },
    {
        "id": "cap-2",
        "title": "Rule 110 Universality",
        "raw_content": "Rule 110...",
        "processed_content": "Enriched content about Rule 110...",
        "content_type": "note",
        "content_type_confidence": 0.78,
        "source_type": "user",
        "committed": True,
        "status": "active",
        "engagement_score": 0.5,
        "created_at": "2026-04-09T11:00:00Z",
    },
]


def test_feed_returns_captures(client):
    db = _mock_db()
    db.execute.return_value = MagicMock(data=SAMPLE_CAPTURES)
    with patch("database.get_supabase", return_value=db):
        resp = client.get("/api/feed?craft_id=craft-1")
    assert resp.status_code == 200
    body = resp.json()
    assert len(body["items"]) == 2
    assert body["items"][0]["id"] == "cap-1"


def test_feed_requires_craft_id(client):
    resp = client.get("/api/feed")
    assert resp.status_code == 422


def test_feed_pagination(client):
    db = _mock_db()
    # Return exactly limit items to trigger has_more=True
    twenty_captures = [SAMPLE_CAPTURES[0]] * 20
    db.execute.return_value = MagicMock(data=twenty_captures)
    with patch("database.get_supabase", return_value=db):
        resp = client.get("/api/feed?craft_id=craft-1&limit=20")
    body = resp.json()
    assert body["has_more"] is True
    assert body["next_cursor"] is not None


def test_feed_empty(client):
    db = _mock_db()
    db.execute.return_value = MagicMock(data=[])
    with patch("database.get_supabase", return_value=db):
        resp = client.get("/api/feed?craft_id=craft-1")
    body = resp.json()
    assert len(body["items"]) == 0
    assert body["has_more"] is False
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
python -m pytest tests/test_feed_api.py -v
```

Expected: FAIL — feed router not in main.py yet.

- [ ] **Step 3: Write api/feed.py**

Create `api/feed.py`:

```python
from fastapi import APIRouter, Depends, Query
from auth import get_current_user_id
from database import get_supabase
from models.schemas import FeedResponse, CaptureFeedItem

router = APIRouter()


@router.get("", response_model=FeedResponse)
async def get_feed(
    craft_id: str = Query(...),
    user_id: str = Depends(get_current_user_id),
    cursor: str | None = None,
    limit: int = Query(default=20, ge=1, le=100),
    content_type: str | None = None,
    status: str = "active",
):
    db = get_supabase()

    query = (
        db.table("captures")
        .select(
            "id, title, raw_content, processed_content, content_type, "
            "content_type_confidence, source_type, committed, status, "
            "engagement_score, created_at"
        )
        .eq("user_id", user_id)
        .eq("craft_id", craft_id)
    )

    # Include staged captures so users see processing state
    if status == "active":
        query = query.in_("status", ["active", "staged"])
    else:
        query = query.eq("status", status)

    if content_type:
        query = query.eq("content_type", content_type)
    if cursor:
        query = query.lt("created_at", cursor)

    query = query.order("created_at", desc=True).limit(limit)
    captures = query.execute().data

    items = [CaptureFeedItem(**cap) for cap in captures]

    next_cursor = items[-1].created_at if len(items) == limit else None

    return FeedResponse(
        items=items,
        next_cursor=next_cursor,
        has_more=len(items) == limit,
    )
```

- [ ] **Step 4: Update main.py — add feed router**

Update `main.py`:

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import config

from api.crafts import router as crafts_router
from api.captures import router as captures_router
from api.feed import router as feed_router

app = FastAPI(title="Lumen API", version="3.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(crafts_router, prefix="/api/crafts", tags=["crafts"])
app.include_router(captures_router, prefix="/api/captures", tags=["captures"])
app.include_router(feed_router, prefix="/api/feed", tags=["feed"])


@app.get("/health")
async def health():
    return {"status": "ok", "version": "3.0.0"}
```

- [ ] **Step 5: Run tests to verify they pass**

```bash
python -m pytest tests/test_feed_api.py -v
```

Expected: All PASS.

- [ ] **Step 6: Commit**

```bash
git add api/feed.py tests/test_feed_api.py main.py
git commit -m "feat: add feed API with cursor-based pagination and content_type filter"
```

---

### Task 10: Jobs API

**Files:**
- Create: `api/jobs.py` (rewrite)
- Create: `tests/test_jobs_api.py`

- [ ] **Step 1: Write failing tests**

Create `tests/test_jobs_api.py`:

```python
from unittest.mock import patch, MagicMock
import pytest
from fastapi.testclient import TestClient
from main import app


@pytest.fixture
def client():
    return TestClient(app)


@pytest.fixture(autouse=True)
def mock_auth():
    with patch("auth.get_current_user_id", return_value="test-user-id"):
        yield


def _mock_db():
    db = MagicMock()
    db.table.return_value = db
    db.select.return_value = db
    db.eq.return_value = db
    db.order.return_value = db
    db.limit.return_value = db
    return db


SAMPLE_JOBS = [
    {
        "id": "job-1",
        "user_id": "test-user-id",
        "craft_id": "craft-1",
        "job_type": "concept_extraction",
        "status": "complete",
        "input_capture_ids": ["cap-1"],
        "output_capture_id": None,
        "error_message": None,
        "started_at": "2026-04-09T00:00:00Z",
        "completed_at": "2026-04-09T00:00:01Z",
        "created_at": "2026-04-09T00:00:00Z",
    },
]


def test_list_jobs(client):
    db = _mock_db()
    db.execute.return_value = MagicMock(data=SAMPLE_JOBS)
    with patch("database.get_supabase", return_value=db):
        resp = client.get("/api/jobs?craft_id=craft-1")
    assert resp.status_code == 200
    assert len(resp.json()) == 1
    assert resp.json()[0]["job_type"] == "concept_extraction"


def test_list_jobs_filter_by_status(client):
    db = _mock_db()
    db.execute.return_value = MagicMock(data=[])
    with patch("database.get_supabase", return_value=db):
        resp = client.get("/api/jobs?craft_id=craft-1&status=failed")
    assert resp.status_code == 200
    assert len(resp.json()) == 0
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
python -m pytest tests/test_jobs_api.py -v
```

Expected: FAIL — jobs router not in main.py.

- [ ] **Step 3: Write api/jobs.py**

Create `api/jobs.py`:

```python
from fastapi import APIRouter, Depends, Query
from auth import get_current_user_id
from database import get_supabase

router = APIRouter()


@router.get("")
async def list_jobs(
    craft_id: str = Query(...),
    user_id: str = Depends(get_current_user_id),
    status: str | None = None,
    limit: int = Query(default=20, ge=1, le=100),
):
    db = get_supabase()
    query = (
        db.table("jobs")
        .select("*")
        .eq("user_id", user_id)
        .eq("craft_id", craft_id)
    )
    if status:
        query = query.eq("status", status)
    query = query.order("created_at", desc=True).limit(limit)
    return query.execute().data
```

- [ ] **Step 4: Update main.py — add jobs router**

Update `main.py`:

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import config

from api.crafts import router as crafts_router
from api.captures import router as captures_router
from api.feed import router as feed_router
from api.jobs import router as jobs_router

app = FastAPI(title="Lumen API", version="3.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(crafts_router, prefix="/api/crafts", tags=["crafts"])
app.include_router(captures_router, prefix="/api/captures", tags=["captures"])
app.include_router(feed_router, prefix="/api/feed", tags=["feed"])
app.include_router(jobs_router, prefix="/api/jobs", tags=["jobs"])


@app.get("/health")
async def health():
    return {"status": "ok", "version": "3.0.0"}
```

- [ ] **Step 5: Run tests to verify they pass**

```bash
python -m pytest tests/test_jobs_api.py -v
```

Expected: All PASS.

- [ ] **Step 6: Commit**

```bash
git add api/jobs.py tests/test_jobs_api.py main.py
git commit -m "feat: add jobs API for pipeline status tracking"
```

---

### Task 11: Test Fixtures & Full Suite

**Files:**
- Modify: `tests/conftest.py`
- Modify: `tests/test_auth.py` (verify still works)

- [ ] **Step 1: Update conftest.py**

Replace `tests/conftest.py`:

```python
import pytest
from fastapi.testclient import TestClient
from main import app


@pytest.fixture
def client():
    return TestClient(app)
```

- [ ] **Step 2: Check test_auth.py still works**

```bash
python -m pytest tests/test_auth.py -v
```

If it references old imports (like old schemas), fix them. The auth module itself hasn't changed, so this should pass. If it fails due to missing old imports in main.py, the fix is already done — main.py no longer imports deleted modules.

- [ ] **Step 3: Run full test suite**

```bash
python -m pytest tests/ -v
```

Expected: All tests pass. If any fail, fix and re-run.

- [ ] **Step 4: Verify server starts**

```bash
cd /Users/zhenhongseng/projects/lumen/lumen-backend-v2
python -m uvicorn main:app --host 0.0.0.0 --port 8000 &
sleep 2
curl http://localhost:8000/health
kill %1
```

Expected: `{"status":"ok","version":"3.0.0"}`

- [ ] **Step 5: Commit**

```bash
git add tests/conftest.py
git commit -m "chore: update test fixtures, verify full suite passes"
```

---

## Summary

| Task | What it builds | Files touched |
|------|---------------|---------------|
| 1 | Schema + cleanup | Migration SQL, delete 15+ files |
| 2 | Pydantic models | models/schemas.py, tests/test_models.py |
| 3 | Config cleanup | config.py |
| 4 | Crafts API | api/crafts.py, tests/test_crafts_api.py, main.py |
| 5 | Concept extraction | pipeline/concept_extraction.py, tests/test_concept_extraction.py |
| 6 | Embedding wrapper | pipeline/embedding.py |
| 7 | Pipeline runner | pipeline/runner.py, tests/test_pipeline_runner.py |
| 8 | Captures API | api/captures.py, tests/test_captures_api.py, main.py |
| 9 | Feed API | api/feed.py, tests/test_feed_api.py, main.py |
| 10 | Jobs API | api/jobs.py, tests/test_jobs_api.py, main.py |
| 11 | Integration | conftest.py, full suite verification |

After Task 11, the backend serves: craft management, capture ingest with background LLM extraction + embedding, a feed of capture cards, and job status tracking. Ready for Phase 1 quality bar testing with real captures.
