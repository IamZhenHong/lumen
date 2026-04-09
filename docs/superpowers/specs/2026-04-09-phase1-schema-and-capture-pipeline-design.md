# Phase 1: Schema, Capture Pipeline, and Feed

**Date:** 2026-04-09
**Status:** Approved
**Scope:** Fresh schema deployment, capture ingest + concept extraction + embedding pipeline, basic feed endpoint

---

## Context

Lumen's data layer is being rebuilt from the ground up. The revised product vision (April 2026) introduces a "one node, one edge" philosophy — everything is a capture, every relationship is a connection. This replaces the previous V2 schema which had separate tables for concepts, syntheses, and capture_concepts.

Phase 1 is the foundation. Nothing else works without it. The quality bar: 20+ real captures with accurate concept extraction, feed shows cards.

## Approach

In-place rewrite of `lumen-backend-v2`. Keep proven infrastructure (FastAPI app, config, auth, Supabase client). Replace schema, models, routes, and pipeline.

---

## 1. Schema

### Migration strategy

- `000_drop_v1_tables.sql` — keep as-is
- `001_initial_schema.sql` — replace entirely with revised schema
- `002_graph_columns.sql` — delete (absorbed into new schema)

### Tables (13 total)

| Table | Phase 1 active | Purpose |
|-------|---------------|---------|
| users | Yes | Auth trigger creates row |
| crafts | Yes | User's intellectual pursuit |
| captures | Yes | Universal node — everything in the landscape |
| connections | Schema only | Universal edge — Phase 3 |
| craft_context | Schema only | LLM prompts — Phase 4 |
| user_style | Schema only | Intellectual fingerprint — Phase 7 |
| interactions | Schema only | User action log — Phase 5 |
| concept_timeline | Yes | Engagement tracking per capture |
| temporal_patterns | Schema only | Recurring structures — Phase 7 |
| graph_snapshots | Schema only | Landscape history — Phase 6 |
| sessions | Schema only | Chat — Phase 4 |
| messages | Schema only | Chat messages — Phase 4 |
| jobs | Yes | Processing queue |

### Index change from vision doc

The vision doc specifies `ivfflat` indexes for vector columns. These require ~100+ rows to build properly. For early development, use `hnsw` instead (works at any scale). Switch to ivfflat later if needed at larger scale.

### SQL

Exact SQL from the revised vision document, with three changes:
1. `ivfflat` → `hnsw` for embedding indexes
2. Add `content_type_confidence float` to captures table (supports the correctable badge UX — not in vision SQL, added for Phase 1 pipeline)
3. Add `updated_at timestamptz default now()` to captures table (needed for feed ordering and cache invalidation)

---

## 2. Backend Structure

### Stays (proven infrastructure)

- `main.py` — FastAPI app, CORS, router mounting (update imports)
- `config.py` — env-based config
- `auth.py` — JWT auth middleware
- `database.py` — Supabase client

### Rewritten

- `api/` — new routes for crafts, captures, feed, jobs
- `agents/nodes/extractors.py` — concept extraction with new prompt
- `agents/nodes/embedder.py` — embedding on processed_content
- Pydantic models — new schemas matching revised tables

### Deleted

- `api/profile.py` — replaced by crafts route
- `api/connections.py` — Phase 3
- `api/syntheses.py` — syntheses are now captures
- `api/power_functions.py` — Phase 2+
- `api/search.py` — folded into captures as query param
- `agents/articulation_agent.py` — Phase 7
- `agents/edge_agent.py` — Phase 8
- `agents/encounter_agent.py` — Phase 8
- `agents/synthesis_agent.py` — Phase 5
- `agents/capture_graph.py` — Phase 6
- `graph/` — Phase 6
- `supabase/migrations/002_graph_columns.sql` — absorbed

### Phase 1 API surface

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/crafts` | Create a craft |
| GET | `/crafts` | List user's crafts |
| GET | `/crafts/{id}` | Get craft detail |
| POST | `/captures` | Create capture (triggers pipeline) |
| GET | `/captures` | List captures (filter by craft, type, status) |
| GET | `/captures/{id}` | Get single capture |
| PATCH | `/captures/{id}` | Update (override content_type, archive, etc.) |
| GET | `/feed` | Feed — capture cards by recency |
| GET | `/jobs` | List jobs for a craft |

Auth endpoints kept as-is.

---

## 3. Capture Pipeline

### Flow

```
User submits raw_content
        |
        v
[1] INGEST — capture row created (status=staged, committed=true for user source)
        |     job created (concept_extraction, queued)
        |     return capture immediately
        v
[2] CONCEPT EXTRACTION — background task
        |     LLM processes raw_content (+ craft_context if available)
        |     produces: title, processed_content, content_type, confidence
        |     updates capture row
        |     queues embedding job
        v
[3] SEMANTIC EMBEDDING — background task
        |     text-embedding-3-small on processed_content (not raw)
        |     updates capture.embedding
        |     status -> active
        |     creates concept_timeline row
        v
[4] APPEARS IN FEED
```

### Concept extraction prompt output

```json
{
  "title": "6-8 word descriptive title",
  "processed_content": "cleaned enriched text with key ideas explicit",
  "content_type": "note|reflection|insight|question|reference|framework",
  "content_type_confidence": 0.85
}
```

- If user pre-selected content_type, extraction still suggests one but user's selection takes precedence
- content_type `synthesis` is never auto-suggested — only the system creates syntheses (Phase 5)
- Embedding runs on `processed_content` not `raw_content` — better semantic search quality because enriched text is cleaner and more representative

### Job runner

FastAPI `BackgroundTasks` — no Celery/Redis for Phase 1. Personal scale (single user, captures arriving one at a time) doesn't need a distributed queue. Jobs table serves as audit trail and status tracking.

Pipeline steps chain: concept_extraction completion triggers embedding job creation.

### Error handling

- If extraction fails: job → `failed` with error_message, capture stays `staged`
- If embedding fails: same — capture has title/processed_content but no embedding, stays `staged`
- User sees retry option on staged cards in feed

---

## 4. Feed Endpoint

### Query

```
GET /feed?craft_id={id}&page=1&limit=20
```

Optional filters: `content_type`, `status` (default: active), `committed`

### Response per card

```json
{
  "id": "uuid",
  "title": "6-8 word title",
  "raw_content": "original text (truncated)",
  "processed_content": "enriched text (truncated)",
  "content_type": "note",
  "content_type_confidence": 0.85,
  "source_type": "user",
  "committed": true,
  "status": "active",
  "engagement_score": 0.5,
  "created_at": "2026-04-09T..."
}
```

### Ordering

`created_at desc` for Phase 1. Later phases add engagement-weighted ordering.

### Content type badge

- Shown on every card
- If `content_type_confidence < 0.7`: badge renders with uncertain visual state (dashed border), more prominent tap target
- User tap opens picker to override content_type
- Override: `PATCH /captures/{id}` sets new content_type, confidence → 1.0

### Staged captures in feed

Shown with "processing" indicator. Update to active state via Supabase realtime subscription or frontend polling.

---

## 5. What Phase 1 Does NOT Include

- Connections (Phase 3)
- Structural extraction / structural_embedding / structural_profile (Phase 2)
- Chat (Phase 4)
- Power functions (Phases 3-8)
- Landscape/graph view (Phase 6)
- Interaction logging beyond basic access_count (Phase 5)
- User style model (Phase 7)
- External encounter surfacing (Phase 8)

---

## 6. Quality Bar (from vision doc)

Phase 1 is complete when:
- Schema deployed and all tables exist with RLS
- 20+ real captures ingested through the pipeline
- Concept extraction produces accurate titles and content_types
- Feed shows capture cards with correctable content_type badges
- Embedding search works (semantic similarity on processed_content embeddings)
