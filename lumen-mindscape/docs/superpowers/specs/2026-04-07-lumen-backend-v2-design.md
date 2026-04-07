# Lumen Backend v2 — Architecture Design

**Date:** 2026-04-07
**Status:** Approved
**Scope:** Complete backend rewrite — API, LangGraph pipeline, database schema, 5 power functions, auth, realtime
**Approach:** Clean rewrite with v1 as reference. Port v1's proven intelligence (prompts, thresholds, algorithms) into v2's architecture (LangGraph, Supabase JWT auth, Claude reasoning, Realtime).

---

## 1. Stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| API Server | FastAPI (Python, async) | Proven in v1, excellent async support |
| Agent Orchestration | LangGraph | Structured graphs over raw function calls; supports checkpointing, parallel nodes, retry |
| Database | Supabase Postgres + pgvector | Storage, vector search, auth, Realtime |
| Reasoning LLM | Claude (Anthropic API) | Nuanced reasoning for extraction, connections, synthesis |
| Embeddings | OpenAI text-embedding-3-small (1536d) | Proven quality/cost ratio from v1 |
| Auth | Supabase JWT | Proper auth — no raw user_id passing |
| Realtime | Supabase Realtime | Frontend subscribes to table changes — enables the "8 seconds later a card appears" experience |

### Design Principles

- **Single process for MVP** — one FastAPI server handles API requests and background processing via `asyncio`. Decompose into workers later if needed.
- **Async processing** — captures return immediately; LangGraph pipeline runs in background tasks.
- **Supabase Realtime** — frontend subscribes to table changes; when processing completes or connections are detected, the UI updates automatically.
- **AI organises, never shapes** — agents extract, connect, and synthesize but never alter the user's original content or inject opinions. The user's unconventional beliefs and heterodox theories are not to be corrected.
- **Single craft per user** — the product is for people deeply obsessed with one pursuit. Simplifies schema and context loading.
- **AI content is always provisional** — syntheses and connections are uncommitted until the user explicitly commits. 30-day expiry on uncommitted AI content.

---

## 2. Database Schema

All tables in Supabase Postgres. RLS (Row-Level Security) policies scoped to `auth.uid()` on every table.

### 2.1 profiles

Extends Supabase auth. Stores the user's craft context.

```sql
CREATE TABLE profiles (
  id              UUID PRIMARY KEY REFERENCES auth.users(id),
  craft           TEXT NOT NULL,
  niche           TEXT,
  current_focus   TEXT,
  open_questions  TEXT[],
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now()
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

-- `type` = ingestion method (text, url, voice, image)
-- `category` = content classification assigned by extraction agent

CREATE INDEX idx_captures_user_time ON captures(user_id, created_at DESC);
CREATE INDEX idx_captures_embedding ON captures USING hnsw (embedding vector_cosine_ops);
CREATE INDEX idx_captures_status ON captures(user_id, status);
```

### 2.3 concepts

Reusable knowledge nodes identified by AI across captures. User-level deduplication.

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

AI-detected links between captures.

```sql
CREATE TYPE connection_type AS ENUM ('semantic', 'structural', 'extends', 'contradicts', 'instances_of', 'parallel');
CREATE TYPE connection_status AS ENUM ('pending', 'committed', 'dismissed');

CREATE TABLE connections (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            UUID NOT NULL REFERENCES profiles(id),
  source_capture_id  UUID NOT NULL REFERENCES captures(id) ON DELETE CASCADE,
  target_capture_id  UUID NOT NULL REFERENCES captures(id) ON DELETE CASCADE,
  connection_type    connection_type NOT NULL DEFAULT 'semantic',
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

### 2.6 syntheses

AI-generated thematic insights across multiple captures. Separate from user content.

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

CREATE INDEX idx_syntheses_feed ON syntheses(user_id, status, created_at DESC);
```

### 2.7 chat_sessions & chat_messages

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
CREATE INDEX idx_jobs_user ON processing_jobs(user_id, created_at DESC);
```

### 2.9 RPC Functions

```sql
-- Semantic search over captures
CREATE OR REPLACE FUNCTION match_captures(
  query_embedding vector(1536),
  match_user_id UUID,
  match_limit INT DEFAULT 10
) RETURNS TABLE (id UUID, similarity FLOAT) AS $$
  SELECT id, 1 - (embedding <=> query_embedding) AS similarity
  FROM captures
  WHERE user_id = match_user_id AND status = 'ready' AND embedding IS NOT NULL
  ORDER BY embedding <=> query_embedding
  LIMIT match_limit;
$$ LANGUAGE sql STABLE;

-- Semantic search over concepts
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
      SELECT concept_id FROM capture_concepts WHERE capture_id = exclude_capture_id
    ))
    AND 1 - (c.embedding <=> query_embedding) > match_threshold
  ORDER BY c.embedding <=> query_embedding
  LIMIT match_limit;
$$ LANGUAGE sql STABLE;
```

---

## 3. API Endpoints

FastAPI async server. All endpoints require Supabase JWT auth via `Authorization: Bearer <token>` header. The backend validates the JWT and extracts `user_id`.

### 3.1 Captures

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/captures` | Create capture. Accepts `{raw_content, type}`. Returns `{id, status: pending}`. Triggers LangGraph pipeline in background. |
| `GET` | `/api/captures` | List captures. Supports `?status=`, `?type=`, `?limit=`, `?offset=`, `?sort=`. |
| `GET` | `/api/captures/{id}` | Single capture with concepts and connections. |
| `DELETE` | `/api/captures/{id}` | Hard delete. Cascades to capture_concepts and connections. |

### 3.2 Feed

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/feed` | Polymorphic feed. `?cursor=`, `?limit=`. |

Feed response shape:
```json
{
  "items": [
    {"type": "capture", "data": {}, "sort_key": "2026-04-07T..."},
    {"type": "connection", "data": {}, "sort_key": "2026-04-07T..."},
    {"type": "synthesis", "data": {}, "sort_key": "2026-04-07T..."},
    {"type": "job", "data": {}, "sort_key": "2026-04-07T..."}
  ],
  "next_cursor": "...",
  "has_more": true
}
```

Interleaving strategy: query each table separately, merge by `created_at` DESC, boost pending connections and syntheses to top within 24h window.

### 3.3 Connections

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/connections` | List connections. `?status=pending`. |
| `POST` | `/api/connections/{id}/commit` | User confirms connection is valuable. |
| `POST` | `/api/connections/{id}/dismiss` | User rejects connection. |

### 3.4 Syntheses

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/syntheses/{id}/commit` | User commits synthesis. |
| `POST` | `/api/syntheses/{id}/dismiss` | User dismisses synthesis. |

### 3.5 Chat

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/chat/sessions` | Create new chat session. |
| `GET` | `/api/chat/sessions` | List sessions. |
| `POST` | `/api/chat/sessions/{id}/messages` | Send message. SSE stream: `data: {"token": "...", "done": false}` per chunk, final: `data: {"token": "", "done": true, "message_id": "..."}`. |
| `GET` | `/api/chat/sessions/{id}/messages` | Message history. |

### 3.6 Search

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/search?q=` | Semantic search. Embeds query, pgvector similarity, ranked results. |

### 3.7 Profile

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/profile` | Current user's profile. |
| `PUT` | `/api/profile` | Update craft, niche, focus, open_questions. |

### 3.8 Power Functions (manual triggers)

| Method | Path | Body | Description |
|--------|------|------|-------------|
| `POST` | `/api/power-functions/bridge` | `{capture_id}` | Trigger bridge detection for a specific capture |
| `POST` | `/api/power-functions/coherence` | — | Trigger coherence clustering |
| `POST` | `/api/power-functions/articulation` | — | Trigger articulation detection |
| `POST` | `/api/power-functions/edge` | — | Trigger edge/gap detection |
| `POST` | `/api/power-functions/encounter` | — | Trigger illuminating encounter |

### 3.9 Jobs

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/jobs` | List processing jobs. `?status=`, `?limit=`. |

### Rate Limits

- Read endpoints (GET): 60 req/min per user
- Write endpoints (POST/PUT/DELETE): 30 req/min per user
- `POST /api/captures`: 15 req/min per user (triggers expensive LLM pipeline)

---

## 4. LangGraph Agent Architecture

### 4.1 Capture Processing Graph

Triggered when a new capture is created via `POST /api/captures`.

```
POST /api/captures (returns immediately, status: pending)
  │
  ▼ background task
[Type Router] ── pure Python, regex/MIME detection
  │
  ├──▶ [Text Extractor]  ── Claude: clean, title, classify category
  ├──▶ [URL Extractor]   ── httpx + trafilatura → Claude summarize
  ├──▶ [Image Extractor] ── Claude vision: describe + OCR        (post-MVP)
  └──▶ [Voice Extractor] ── Whisper → Claude cleanup             (post-MVP)
  │
  ▼ status: processing, processed_content saved
  │
  ┌──── parallel ────┐
  │                   │
  ▼                   ▼
[Embedder]      [Concept Identifier]
  │ OpenAI         │ Claude: 2-5 concepts per capture
  │ 1536d          │ dedup: exact name match → cosine >0.85 → new
  └───────┬────────┘
          │
          ▼ both complete
  [Connection Detector] ── Bridge
    1. pgvector cosine similarity → top 10 nearest captures
    2. Shared concepts boost ranking
    3. Claude evaluates top candidates for non-obvious connections
    4. Only create connections with strength > 0.6
    5. Creates connection records (status: pending)
          │
          ▼
  status → ready, Supabase Realtime notifies frontend
```

### 4.2 LangGraph State Schema

```python
class CaptureState(TypedDict):
    capture_id: str
    user_id: str
    raw_content: str
    capture_type: str           # text | url | voice | image
    processed_content: str | None
    title: str | None
    category: str | None        # note | reference | reflection
    source: str | None
    domain: str | None
    embedding: list[float] | None
    concepts: list[dict] | None   # [{name, description, relevance}]
    connections: list[dict] | None # [{target_id, reasoning, strength, connection_type}]
    error: str | None
```

### 4.3 Node Implementations

**Type Router** — Pure Python. Detects URLs via regex, checks MIME type for images, routes accordingly. No LLM call.

**Text Extractor** — Claude call. Extract title, clean content (preserve user's voice), classify category (note/reference/reflection). Minimal transformation.

**URL Extractor** — Fetch URL via `httpx`, extract content via `trafilatura` (fallback: `readability-lxml`), Claude summarizes and extracts title. Store domain separately.

**Image Extractor** (post-MVP) — Claude vision API. Describe image, OCR text, generate title.

**Voice Extractor** (post-MVP) — OpenAI Whisper transcription, Claude cleanup of filler words.

**Embedder** — OpenAI `text-embedding-3-small` on `processed_content`. Stores vector in `captures.embedding`.

**Concept Identifier** — Claude call. Given content + user's craft context, identify 2-5 key concepts. Deduplication strategy:
1. Exact name match (case-insensitive) → reuse existing concept, increment `occurrence_count`
2. Embedding cosine similarity > 0.85 → Claude decides if same concept (e.g., "BFT" vs "Byzantine Fault Tolerance"). If yes, reuse; if no, create new.
3. No match → create new concept with embedding.

**Connection Detector** — Two-phase (ported from v1 Bridge):
1. **Retrieval**: pgvector cosine on new capture's embedding → top 10 candidates. Boost for shared concepts.
2. **Evaluation**: Claude evaluates new capture + each candidate. Only create connections that are non-obvious, cross time or domain, and produce genuine insight. Strength > 0.6.

### 4.4 Chat Agent (Standalone)

Invoked by `POST /api/chat/sessions/{id}/messages`.

```
User message
  │
  ▼
[Embed query] → pgvector → top 5 relevant captures
  │
  ▼
[Build context] ── profile (craft, niche, focus, questions)
                 + relevant captures
                 + chat history
                 + pinned captures (from context_capture_ids)
  │
  ▼
[Claude] ── response grounded in user's landscape
          ── never invent facts not in the landscape
          ── reference specific captures when relevant
  │
  ▼
Store message, stream via SSE
Auto-generate session title on first exchange
```

### 4.5 Five Power Functions (Standalone LangGraph Agents)

All power functions are implemented as standalone LangGraph agents. Each can be triggered manually via API or by the scheduler.

#### The Bridge — Connection Detection

Ported from v1. Runs automatically on new captures + manual trigger.

- **Similarity threshold**: 0.72 (tunable; may need 0.65-0.68 for tight thematic domains)
- **Min candidates**: 3 (returns null if fewer)
- **Top candidates**: 8
- **Connection types**: semantic, structural, extends, contradicts, instances_of, parallel
- **Quality gate**: Claude must be confident the connection would make a thoughtful person say "I hadn't thought of it that way"
- **Graph enhancement**: BFS `find_reachable_concepts(max_hops=2)` for structural connections (additive, not primary)

#### The Coherence — Pattern Detection

Ported from v1. Scheduled daily + manual trigger.

- **Algorithm**: DBSCAN on concept embeddings
- **DBSCAN params**: eps=0.35 (cosine distance, meaning similarity > 0.65), min_samples=3
- **Cluster quality gate**: concepts must come from 3+ different captures
- **Claude prompt**: "Do these fragments point at a single underlying insight? State the principle, not just 'these are related.'"
- **Time windows**: 14-day window (daily runs) + full history (weekly runs)
- **Output**: Syntheses (status: pending)

#### The Articulation — Naming the Unnamed

Ported from v1. Scheduled weekly + manual trigger.

- **Activation gate**: 5+ captures from last 4 weeks
- **Circling pattern threshold**: concept similarity > 0.70, min 3 appearances across 3+ captures
- **Claude prompt**: Identify implicit question + map to formal literature
- **Confidence gate**: >= 0.7
- **Output**: Synthesis (status: pending)

#### The Edge — Gap Identification

Ported from v1. Scheduled weekly + manual trigger.

- **Activation gate**: 10+ committed captures (20 in production)
- **Process**: Claude generates 12-15 core knowledge areas for craft/niche, identifies 3-5 absent/thin areas
- **Output per gap**: name, why_it_matters, starter_question
- **Output**: Syntheses (status: pending)

#### The Illuminating Encounter — External Discovery

Ported from v1. Scheduled twice weekly + manual trigger.

- **Curated library**: 40 foundational concepts spanning complexity theory, cognitive psychology, philosophy, systems theory, economics, game theory, design, and more
- **Current thinking vector**: craft's current_focus + 10 most recent captures (7-day window)
- **Matching**: Cosine similarity against library embeddings, top 3 candidates
- **Claude quality gate**: Score 0-10, reject all below 7
- **Output**: Synthesis (status: pending)

---

## 5. Graph Module

Application-side graph traversal over Postgres. Designed for clean swap to graph DB (Neo4j / Apache AGE) when scale demands it (~5000+ nodes per user).

### Functions

| Function | Description | Complexity |
|----------|-------------|------------|
| `find_reachable_concepts(concept_id, max_hops=2)` | BFS N-hop reachability from a concept | ~200ms/hop |
| `find_shortest_path(start_id, end_id, max_hops=5)` | BFS shortest path between two concepts | ~200ms/hop |
| `find_bridge_nodes(user_id, min_connections=3)` | High-betweenness nodes connecting clusters | In-memory |
| `get_neighborhood(node_id, depth=1)` | Full subgraph (nodes + edges) around a node | ~200ms/hop |

All functions behind a clean `graph/` module interface. API and power functions import from `graph/`, never query connections directly for traversal.

---

## 6. Project Structure

```
lumen-backend/
├── main.py                    # FastAPI app, routers, CORS, health check
├── config.py                  # Env vars, constants (models, dims, thresholds)
├── auth.py                    # Supabase JWT validation middleware
├── database.py                # Supabase client setup
│
├── api/
│   ├── __init__.py
│   ├── captures.py            # Capture CRUD
│   ├── feed.py                # Polymorphic feed
│   ├── connections.py         # Connection commit/dismiss
│   ├── syntheses.py           # Synthesis commit/dismiss
│   ├── chat.py                # Chat sessions + messages (SSE)
│   ├── search.py              # Semantic search
│   ├── profile.py             # Profile CRUD
│   ├── power_functions.py     # Manual power function triggers
│   └── jobs.py                # Job listing
│
├── agents/
│   ├── __init__.py
│   ├── capture_graph.py       # LangGraph capture processing pipeline
│   ├── nodes/
│   │   ├── __init__.py
│   │   ├── router.py          # Type detection (pure Python)
│   │   ├── extractors.py      # Text, URL, Image, Voice extractors
│   │   ├── embedder.py        # OpenAI embedding node
│   │   ├── concepts.py        # Concept identification + dedup
│   │   └── connections.py     # Connection detection node
│   ├── chat_agent.py          # Chat LangGraph agent
│   ├── synthesis_agent.py     # Coherence detection agent
│   ├── articulation_agent.py  # Articulation detection agent
│   ├── edge_agent.py          # Edge/gap detection agent
│   └── encounter_agent.py     # Illuminating encounter agent
│
├── graph/
│   ├── __init__.py            # Public interface for graph operations
│   └── traversal.py           # BFS, shortest path, bridge nodes, neighborhood
│
├── lib/
│   ├── __init__.py
│   ├── embeddings.py          # embed_text() / embed_texts() via OpenAI
│   ├── llm.py                 # call_llm() / call_llm_json() / stream_llm() via Claude
│   └── encounter_library.py   # 40 curated concepts for Illuminating Encounter
│
├── models/
│   ├── __init__.py
│   └── schemas.py             # Pydantic request/response models
│
├── jobs/
│   └── scheduler.py           # Scheduled power function execution
│
├── scripts/
│   ├── seed.py                # Seed test data
│   └── run_power_functions.py # Evaluate power functions
│
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql
│
├── requirements.txt
├── .env.example
└── start.sh
```

---

## 7. Key Dependencies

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
numpy
scikit-learn              # DBSCAN for coherence
scipy                     # cosine distance
trafilatura               # URL content extraction
readability-lxml          # Fallback URL extraction
```

---

## 8. Realtime & Frontend Integration

Frontend subscribes to Supabase Realtime for:

| Table | Event | Frontend Action |
|-------|-------|-----------------|
| `captures` | `status` changes `processing` → `ready` | Update capture card, remove loading state |
| `connections` | New row with `status: pending` | Show ConnectionCard in feed (amber border) |
| `syntheses` | New row with `status: pending` | Show SynthesisCard in feed (dashed border) |
| `processing_jobs` | Status changes | Drive loading indicators on capture cards |

Frontend uses React Query for API calls to FastAPI, Supabase JS client for Realtime subscriptions.

---

## 9. Auth Flow

1. Frontend uses Supabase Auth (email/password or OAuth) to get a JWT.
2. JWT sent to FastAPI in `Authorization: Bearer <token>` header.
3. FastAPI validates JWT against Supabase's JWKS endpoint.
4. `user_id` extracted from JWT claims, used for all queries.
5. RLS policies on every table ensure data isolation at database level as second layer.

---

## 10. Error Handling

- If any LangGraph node fails, capture `status` → `error`, `processing_jobs` record logs error.
- Frontend shows error state on capture card with retry option.
- Retry triggers pipeline again from failed step (LangGraph checkpointing).
- CORS configured for Vite dev server and production frontend domain.

---

## 11. Scheduled Jobs

| Job | Schedule | Agent | Description |
|-----|----------|-------|-------------|
| Coherence | Daily 2am UTC | synthesis_agent | DBSCAN clustering → Claude synthesis |
| Articulation | Monday 6am UTC | articulation_agent | Implicit question detection |
| Edge | Wednesday 8am UTC | edge_agent | Knowledge gap identification |
| Encounter | Tue + Fri 7am UTC | encounter_agent | External concept discovery |

Invocation: `python jobs/scheduler.py coherence` or `python jobs/scheduler.py all`.

---

## 12. MVP Build Order

Each step produces something testable:

1. **Schema + migrations** — Supabase SQL setup
2. **Auth** — Supabase JWT validation middleware
3. **Profile CRUD** — GET/PUT profile
4. **Capture CRUD** — POST/GET/DELETE captures (no processing yet)
5. **Text extraction pipeline** — LangGraph: router → text extractor → embedder + concept identifier
6. **Connection detection** — Bridge agent auto-runs on new capture
7. **Feed** — Polymorphic feed with priority ordering
8. **Search** — Semantic search via pgvector
9. **Chat** — Session-based, SSE streaming, landscape-aware
10. **URL extraction** — Extend pipeline for URLs
11. **Remaining power functions** — Coherence, Articulation, Edge, Encounter
12. **Scheduled jobs** — Cron triggers for power functions
13. **Syntheses commit/dismiss** — Complete the AI content lifecycle
14. **Realtime** — Supabase Realtime integration

**Post-MVP:** Image extraction, Voice extraction, graph DB upgrade.

---

## 13. Quality Gates & Thresholds (Reference)

Ported from v1, tunable based on real-world results:

| Power Function | Parameter | Value |
|---|---|---|
| Bridge | Similarity threshold | 0.72 (may need 0.65-0.68 for tight domains) |
| Bridge | Min candidates | 3 |
| Bridge | Top candidates evaluated | 8 |
| Bridge | Min connection strength | 0.6 |
| Coherence | DBSCAN eps | 0.35 (similarity > 0.65) |
| Coherence | DBSCAN min_samples | 3 |
| Coherence | Min captures per cluster | 3 |
| Articulation | Circling similarity | 0.70 |
| Articulation | Min captures (4 weeks) | 5 |
| Articulation | Confidence gate | >= 0.7 |
| Edge | Min committed captures | 10 (20 production) |
| Edge | Domain areas generated | 12-15 |
| Edge | Gaps identified | 3-5 |
| Encounter | Library size | 40 concepts |
| Encounter | Top candidates | 3 |
| Encounter | Claude quality score | >= 7 |
| Concept dedup | Similarity threshold | 0.85 |
