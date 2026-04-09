# Phase 2: Structural Extraction — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add structural extraction to the capture pipeline — every capture gets a domain-agnostic structural profile and a structural embedding for cross-domain pattern matching.

**Architecture:** New `pipeline/structural_extraction.py` module with LLM prompt. Extend `pipeline/runner.py` to chain structural extraction after semantic embedding. Add backfill endpoint to `api/jobs.py` for retroactive processing.

**Tech Stack:** Same as Phase 1 — FastAPI, Supabase, OpenAI/Anthropic LLM (via lib/llm.py), OpenAI text-embedding-3-small (via lib/embeddings.py), pytest

---

## File Structure

### Create
- `pipeline/structural_extraction.py` — LLM prompt + extraction logic + structural embedding
- `tests/test_structural_extraction.py` — unit tests for extraction module

### Modify
- `pipeline/runner.py` — add structural step after semantic embedding, move status='active'
- `api/jobs.py` — add backfill-structural endpoint
- `tests/test_pipeline_runner.py` — update for new pipeline step
- `tests/test_jobs_api.py` — add backfill endpoint test

---

### Task 1: Structural Extraction Module

**Files:**
- Create: `pipeline/structural_extraction.py`
- Create: `tests/test_structural_extraction.py`

- [ ] **Step 1: Write failing tests**

Create `tests/test_structural_extraction.py`:

```python
from unittest.mock import patch
from pipeline.structural_extraction import extract_structure, build_structural_embedding_text


MOCK_LLM_RESPONSE = {
    "mechanism_type": "constraint-driven generation",
    "dynamic_type": "bounded exploration producing emergent complexity",
    "structural_role": "generative constraint",
    "abstract_pattern": "A finite set of rules constrains a system's behavior, but the constraint space is rich enough that the system generates unbounded variation. The rules determine what kinds of outcomes are possible, not which specific outcomes occur.",
    "analogical_domains": ["cellular automata", "evolutionary biology", "formal grammars", "crystallography"],
}


def test_extract_structure_basic():
    with patch("pipeline.structural_extraction.call_llm_json", return_value=MOCK_LLM_RESPONSE):
        result = extract_structure(
            processed_content="Bach's counterpoint rules generated infinite variation from finite structure.",
        )
    assert result["mechanism_type"] == "constraint-driven generation"
    assert result["structural_role"] == "generative constraint"
    assert isinstance(result["analogical_domains"], list)
    assert len(result["analogical_domains"]) >= 3


def test_extract_structure_validates_required_fields():
    incomplete = {"mechanism_type": "test", "dynamic_type": "test"}
    with patch("pipeline.structural_extraction.call_llm_json", return_value=incomplete):
        result = extract_structure(processed_content="some content")
    # Missing fields filled with defaults
    assert "structural_role" in result
    assert "abstract_pattern" in result
    assert "analogical_domains" in result


def test_extract_structure_cleans_empty_analogical_domains():
    response = {**MOCK_LLM_RESPONSE, "analogical_domains": []}
    with patch("pipeline.structural_extraction.call_llm_json", return_value=response):
        result = extract_structure(processed_content="some content")
    assert result["analogical_domains"] == []


def test_build_structural_embedding_text():
    text = build_structural_embedding_text(MOCK_LLM_RESPONSE)
    assert text.startswith("constraint-driven generation.")
    assert "bounded exploration" in text
    assert "finite set of rules" in text
    # Should NOT contain source domain vocabulary
    assert "Bach" not in text
    assert "counterpoint" not in text


def test_build_structural_embedding_text_handles_missing_fields():
    partial = {"mechanism_type": "recursion", "dynamic_type": "", "abstract_pattern": ""}
    text = build_structural_embedding_text(partial)
    assert text.startswith("recursion.")
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd /Users/zhenhongseng/projects/lumen/lumen-backend-v2
python -m pytest tests/test_structural_extraction.py -v
```

Expected: FAIL — module doesn't exist.

- [ ] **Step 3: Write pipeline/structural_extraction.py**

Create `pipeline/structural_extraction.py`:

```python
from lib.llm import call_llm_json
from lib.embeddings import embed_text

STRUCTURAL_SYSTEM = """You are extracting the deep structural pattern from a knowledge capture.
Your job is to identify the underlying mechanism, dynamic, and abstract pattern — completely independent of the source domain.

Return JSON with exactly these fields:

- mechanism_type: The core mechanism at work (2-4 words). Examples: "constraint-driven generation", "recursive self-reference", "selective pressure", "phase transition"
- dynamic_type: How the mechanism behaves over time (one sentence). Examples: "bounded exploration producing emergent complexity", "iterative refinement converging on a fixed point"
- structural_role: What role this pattern plays in the user's thinking (2-4 words). Examples: "generative constraint", "resolution mechanism", "bridging analogy"
- abstract_pattern: A domain-agnostic description of the pattern (2-4 sentences). Describe the underlying dynamic as if explaining it to someone who has never encountered the source domain.
- analogical_domains: 3-6 other domains where this exact same structural pattern appears. Exclude the source domain entirely.

CRITICAL RULES:
- abstract_pattern MUST NOT contain ANY vocabulary specific to the source domain. If the content is about music, do not use words like "music", "melody", "harmony", "counterpoint", "rhythm", "notes", "composition". If it is about biology, do not use "cells", "genes", "organisms". Strip ALL domain-specific language.
- abstract_pattern should read like a description of a general dynamic that could apply to any domain.
- analogical_domains should be genuinely different fields — not subfields of the source domain.
- If the content is too vague or generic to extract a meaningful structural pattern, return mechanism_type as "unresolved" and keep other fields minimal."""

REQUIRED_FIELDS = ("mechanism_type", "dynamic_type", "structural_role", "abstract_pattern", "analogical_domains")
DEFAULTS = {
    "mechanism_type": "unresolved",
    "dynamic_type": "",
    "structural_role": "unclassified",
    "abstract_pattern": "",
    "analogical_domains": [],
}


def extract_structure(processed_content: str) -> dict:
    """Extract domain-agnostic structural profile from processed capture text.

    Returns dict with keys: mechanism_type, dynamic_type, structural_role,
    abstract_pattern, analogical_domains
    """
    user_prompt = (
        f"Content to analyze:\n{processed_content}\n\n"
        f'Return JSON: {{"mechanism_type": "...", "dynamic_type": "...", '
        f'"structural_role": "...", "abstract_pattern": "...", '
        f'"analogical_domains": ["...", "...", "..."]}}'
    )

    result = call_llm_json(STRUCTURAL_SYSTEM, user_prompt)

    # Ensure all required fields present with defaults
    for field in REQUIRED_FIELDS:
        if field not in result or result[field] is None:
            result[field] = DEFAULTS[field]

    return result


def build_structural_embedding_text(profile: dict) -> str:
    """Build the text string used to generate the structural embedding.

    Concatenates mechanism_type, dynamic_type, and abstract_pattern.
    The embedding of this text is what gets compared across captures
    for structural similarity.
    """
    parts = [
        profile.get("mechanism_type", ""),
        profile.get("dynamic_type", ""),
        profile.get("abstract_pattern", ""),
    ]
    return ". ".join(p for p in parts if p)


def embed_structure(profile: dict) -> list[float]:
    """Generate structural embedding from the abstract pattern description."""
    text = build_structural_embedding_text(profile)
    if not text or text == "unresolved":
        return []
    return embed_text(text)
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
python -m pytest tests/test_structural_extraction.py -v
```

Expected: All 5 PASS.

- [ ] **Step 5: Commit**

```bash
git add pipeline/structural_extraction.py tests/test_structural_extraction.py
git commit -m "feat: add structural extraction module with domain-agnostic LLM prompt"
```

---

### Task 2: Update Pipeline Runner

**Files:**
- Modify: `pipeline/runner.py`
- Modify: `tests/test_pipeline_runner.py`

- [ ] **Step 1: Write new tests for structural step**

Add these tests to `tests/test_pipeline_runner.py`:

```python
# Add these imports at the top (alongside existing ones)
# from pipeline.runner import run_capture_pipeline  (already imported)

MOCK_STRUCTURAL_PROFILE = {
    "mechanism_type": "constraint-driven generation",
    "dynamic_type": "bounded exploration producing emergent complexity",
    "structural_role": "generative constraint",
    "abstract_pattern": "A finite set of rules constrains a system's behavior.",
    "analogical_domains": ["cellular automata", "evolutionary biology"],
}

MOCK_STRUCTURAL_EMBEDDING = [0.2] * 1536


# Add after existing tests:

@patch("pipeline.runner.embed_structure", return_value=MOCK_STRUCTURAL_EMBEDDING)
@patch("pipeline.runner.extract_structure", return_value=MOCK_STRUCTURAL_PROFILE)
@patch("pipeline.runner.embed_capture", return_value=MOCK_EMBEDDING)
@patch("pipeline.runner.extract_capture", return_value=EXTRACTION_RESULT)
@patch("pipeline.runner.get_supabase")
def test_pipeline_runs_structural_extraction(mock_get_db, mock_extract, mock_embed, mock_struct, mock_struct_embed):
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

    mock_struct.assert_called_once_with(
        processed_content="Enriched content about constraints and creativity.",
    )
    mock_struct_embed.assert_called_once_with(MOCK_STRUCTURAL_PROFILE)


@patch("pipeline.runner.embed_structure", return_value=MOCK_STRUCTURAL_EMBEDDING)
@patch("pipeline.runner.extract_structure", side_effect=Exception("structural LLM failed"))
@patch("pipeline.runner.embed_capture", return_value=MOCK_EMBEDDING)
@patch("pipeline.runner.extract_capture", return_value=EXTRACTION_RESULT)
@patch("pipeline.runner.get_supabase")
def test_pipeline_activates_on_structural_failure(mock_get_db, mock_extract, mock_embed, mock_struct, mock_struct_embed):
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

    # Should still create concept_timeline — capture goes active even on structural failure
    db.table.assert_any_call("concept_timeline")
```

- [ ] **Step 2: Run tests to verify new tests fail**

```bash
python -m pytest tests/test_pipeline_runner.py -v
```

Expected: New tests FAIL (extract_structure not imported in runner), old tests still pass.

- [ ] **Step 3: Update pipeline/runner.py**

Replace `pipeline/runner.py`:

```python
from datetime import datetime, timezone
from database import get_supabase
from pipeline.concept_extraction import extract_capture
from pipeline.embedding import embed_capture
from pipeline.structural_extraction import extract_structure, embed_structure


def run_capture_pipeline(
    capture_id: str,
    user_id: str,
    craft_id: str,
    raw_content: str,
    user_content_type: str | None,
    craft_context: str,
) -> None:
    """Run the full capture pipeline: concept extraction -> semantic embedding
    -> structural extraction -> structural embedding -> activate.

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
        "job_type": "concept_extraction",
        "status": "running",
        "input_capture_ids": [capture_id],
    }).execute().data[0]

    try:
        embedding = embed_capture(result["processed_content"])
    except Exception as e:
        _fail_job(db, embedding_job["id"], str(e))
        return

    # Update capture with semantic embedding (do NOT set active yet)
    db.table("captures").update({
        "embedding": embedding,
    }).eq("id", capture_id).execute()

    _complete_job(db, embedding_job["id"])

    # --- Step 3: Structural extraction + embedding ---
    structural_job = db.table("jobs").insert({
        "user_id": user_id,
        "craft_id": craft_id,
        "job_type": "structural_extraction",
        "status": "running",
        "input_capture_ids": [capture_id],
    }).execute().data[0]

    try:
        profile = extract_structure(processed_content=result["processed_content"])
        structural_embedding = embed_structure(profile)

        update = {"structural_profile": profile}
        if structural_embedding:
            update["structural_embedding"] = structural_embedding

        db.table("captures").update(update).eq("id", capture_id).execute()
        _complete_job(db, structural_job["id"])
    except Exception as e:
        _fail_job(db, structural_job["id"], str(e))
        # Structural failure is non-blocking — continue to activation

    # --- Step 4: Activate and create concept_timeline ---
    db.table("captures").update({
        "status": "active",
    }).eq("id", capture_id).execute()

    now = datetime.now(timezone.utc).isoformat()
    db.table("concept_timeline").insert({
        "capture_id": capture_id,
        "craft_id": craft_id,
        "first_seen": now,
        "engagement_trend": "rising",
    }).execute()


def _complete_job(db, job_id: str) -> None:
    db.table("jobs").update({
        "status": "complete",
        "completed_at": datetime.now(timezone.utc).isoformat(),
    }).eq("id", job_id).execute()


def _fail_job(db, job_id: str, error: str) -> None:
    db.table("jobs").update({
        "status": "failed",
        "error_message": error,
        "completed_at": datetime.now(timezone.utc).isoformat(),
    }).eq("id", job_id).execute()
```

- [ ] **Step 4: Update existing tests to mock the new structural functions**

The 4 existing tests in `test_pipeline_runner.py` need to also mock `extract_structure` and `embed_structure` since the runner now imports and calls them. Update ALL existing tests to add these patches.

Update `test_pipeline_runs_extraction_then_embedding`:
```python
@patch("pipeline.runner.embed_structure", return_value=MOCK_STRUCTURAL_EMBEDDING)
@patch("pipeline.runner.extract_structure", return_value=MOCK_STRUCTURAL_PROFILE)
@patch("pipeline.runner.embed_capture", return_value=MOCK_EMBEDDING)
@patch("pipeline.runner.extract_capture", return_value=EXTRACTION_RESULT)
@patch("pipeline.runner.get_supabase")
def test_pipeline_runs_extraction_then_embedding(mock_get_db, mock_extract, mock_embed, mock_struct, mock_struct_embed):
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
```

Update `test_pipeline_respects_user_content_type`:
```python
@patch("pipeline.runner.embed_structure", return_value=MOCK_STRUCTURAL_EMBEDDING)
@patch("pipeline.runner.extract_structure", return_value=MOCK_STRUCTURAL_PROFILE)
@patch("pipeline.runner.embed_capture", return_value=MOCK_EMBEDDING)
@patch("pipeline.runner.extract_capture", return_value=EXTRACTION_RESULT)
@patch("pipeline.runner.get_supabase")
def test_pipeline_respects_user_content_type(mock_get_db, mock_extract, mock_embed, mock_struct, mock_struct_embed):
    db = _mock_db()
    mock_get_db.return_value = db

    run_capture_pipeline(
        capture_id="cap-1",
        user_id="user-1",
        craft_id="craft-1",
        raw_content="test",
        user_content_type="framework",
        craft_context="",
    )

    db.table.assert_any_call("captures")
```

Update `test_pipeline_handles_embedding_failure`:
```python
@patch("pipeline.runner.embed_structure", return_value=MOCK_STRUCTURAL_EMBEDDING)
@patch("pipeline.runner.extract_structure", return_value=MOCK_STRUCTURAL_PROFILE)
@patch("pipeline.runner.embed_capture", side_effect=Exception("embedding API down"))
@patch("pipeline.runner.extract_capture", return_value=EXTRACTION_RESULT)
@patch("pipeline.runner.get_supabase")
def test_pipeline_handles_embedding_failure(mock_get_db, mock_extract, mock_embed, mock_struct, mock_struct_embed):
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

    db.table.assert_any_call("jobs")
```

Update `test_pipeline_creates_concept_timeline`:
```python
@patch("pipeline.runner.embed_structure", return_value=MOCK_STRUCTURAL_EMBEDDING)
@patch("pipeline.runner.extract_structure", return_value=MOCK_STRUCTURAL_PROFILE)
@patch("pipeline.runner.embed_capture", return_value=MOCK_EMBEDDING)
@patch("pipeline.runner.extract_capture", return_value=EXTRACTION_RESULT)
@patch("pipeline.runner.get_supabase")
def test_pipeline_creates_concept_timeline(mock_get_db, mock_extract, mock_embed, mock_struct, mock_struct_embed):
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

- [ ] **Step 5: Run all pipeline tests**

```bash
python -m pytest tests/test_pipeline_runner.py -v
```

Expected: All 6 tests PASS (4 existing + 2 new).

- [ ] **Step 6: Commit**

```bash
git add pipeline/runner.py tests/test_pipeline_runner.py
git commit -m "feat: integrate structural extraction into capture pipeline"
```

---

### Task 3: Backfill Endpoint

**Files:**
- Modify: `api/jobs.py`
- Modify: `tests/test_jobs_api.py`

- [ ] **Step 1: Write failing test**

Add to `tests/test_jobs_api.py`:

```python
# Add this import at the top alongside existing ones:
# from unittest.mock import patch, MagicMock  (already imported)

SAMPLE_CAPTURE_FOR_BACKFILL = {
    "id": "cap-1",
    "processed_content": "Enriched content about constraints.",
    "craft_id": "craft-1",
}


def test_backfill_structural(client):
    db = _mock_db()
    # First call: select captures without structural_profile
    # Second+ calls: job inserts, capture updates
    db.execute.return_value = MagicMock(data=[SAMPLE_CAPTURE_FOR_BACKFILL])
    with patch("api.jobs.get_supabase", return_value=db), \
         patch("api.jobs.extract_structure", return_value={
             "mechanism_type": "test",
             "dynamic_type": "test",
             "structural_role": "test",
             "abstract_pattern": "test pattern",
             "analogical_domains": ["domain1"],
         }), \
         patch("api.jobs.embed_structure", return_value=[0.1] * 1536):
        resp = client.post("/api/jobs/backfill-structural?craft_id=craft-1")
    assert resp.status_code == 200
    assert resp.json()["processed"] >= 0


def test_backfill_structural_requires_craft_id(client):
    resp = client.post("/api/jobs/backfill-structural")
    assert resp.status_code == 422
```

- [ ] **Step 2: Run tests to verify new tests fail**

```bash
python -m pytest tests/test_jobs_api.py -v
```

Expected: New tests FAIL (endpoint doesn't exist).

- [ ] **Step 3: Update api/jobs.py**

Replace `api/jobs.py`:

```python
from fastapi import APIRouter, BackgroundTasks, Depends, Query
from auth import get_current_user_id
from database import get_supabase
from pipeline.structural_extraction import extract_structure, embed_structure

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


@router.post("/backfill-structural")
async def backfill_structural(
    craft_id: str = Query(...),
    background_tasks: BackgroundTasks = None,
    user_id: str = Depends(get_current_user_id),
):
    db = get_supabase()

    # Find active captures missing structural_profile
    captures = (
        db.table("captures")
        .select("id, processed_content, craft_id")
        .eq("user_id", user_id)
        .eq("craft_id", craft_id)
        .eq("status", "active")
        .is_("structural_profile", "null")
        .execute()
        .data
    )

    processed = 0
    failed = 0

    for capture in captures:
        from datetime import datetime, timezone

        job = db.table("jobs").insert({
            "user_id": user_id,
            "craft_id": craft_id,
            "job_type": "structural_extraction",
            "status": "running",
            "input_capture_ids": [capture["id"]],
        }).execute().data[0]

        try:
            profile = extract_structure(processed_content=capture["processed_content"])
            structural_embedding = embed_structure(profile)

            update = {"structural_profile": profile}
            if structural_embedding:
                update["structural_embedding"] = structural_embedding

            db.table("captures").update(update).eq("id", capture["id"]).execute()

            db.table("jobs").update({
                "status": "complete",
                "completed_at": datetime.now(timezone.utc).isoformat(),
            }).eq("id", job["id"]).execute()

            processed += 1
        except Exception as e:
            db.table("jobs").update({
                "status": "failed",
                "error_message": str(e),
                "completed_at": datetime.now(timezone.utc).isoformat(),
            }).eq("id", job["id"]).execute()
            failed += 1

    return {"processed": processed, "failed": failed, "total": len(captures)}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
python -m pytest tests/test_jobs_api.py -v
```

Expected: All 4 tests PASS (2 existing + 2 new).

- [ ] **Step 5: Run full test suite**

```bash
python -m pytest tests/ -v
```

Expected: All tests pass.

- [ ] **Step 6: Commit**

```bash
git add api/jobs.py tests/test_jobs_api.py
git commit -m "feat: add backfill-structural endpoint for retroactive structural extraction"
```

---

## Summary

| Task | What it builds | Files touched |
|------|---------------|---------------|
| 1 | Structural extraction module | pipeline/structural_extraction.py, tests/test_structural_extraction.py |
| 2 | Pipeline integration | pipeline/runner.py, tests/test_pipeline_runner.py |
| 3 | Backfill endpoint | api/jobs.py, tests/test_jobs_api.py |

After Task 3, every new capture gets structural extraction automatically, and existing captures can be backfilled via `POST /api/jobs/backfill-structural?craft_id={id}`. Ready for Phase 2 quality bar testing.
