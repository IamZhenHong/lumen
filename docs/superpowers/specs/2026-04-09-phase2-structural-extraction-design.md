# Phase 2: Structural Extraction Pipeline

**Date:** 2026-04-09
**Status:** Approved
**Scope:** Structural extraction prompt, structural embedding, pipeline integration, backfill job

---

## Context

Phase 1 deployed the schema, capture pipeline (concept extraction + semantic embedding), and feed. Every capture now has `processed_content` and a semantic `embedding`. Phase 2 adds the structural intelligence layer: extracting domain-agnostic structural patterns and embedding them separately so captures from different domains can be compared by underlying mechanism.

The schema columns (`structural_profile` JSONB, `structural_embedding` vector(1536)) already exist from Phase 1 — they're just empty. Phase 2 fills them.

## 1. Structural Extraction

### What it produces

For each capture, the LLM analyzes `processed_content` and produces a `structural_profile`:

```json
{
  "mechanism_type": "constraint-driven generation",
  "dynamic_type": "bounded exploration producing emergent complexity",
  "structural_role": "generative constraint",
  "abstract_pattern": "A finite set of rules constrains a system's behavior, but the constraint space is rich enough that the system generates unbounded variation. The rules determine what kinds of outcomes are possible, not which specific outcomes occur.",
  "analogical_domains": ["cellular automata", "evolutionary biology", "formal grammars", "crystallography"]
}
```

### Field definitions

- `mechanism_type`: The core mechanism at work (2-4 words). e.g., "constraint-driven generation", "recursive self-reference", "selective pressure"
- `dynamic_type`: How the mechanism behaves over time (one sentence). e.g., "bounded exploration producing emergent complexity"
- `structural_role`: What role this pattern plays in the user's thinking (2-4 words). e.g., "generative constraint", "resolution mechanism", "bridging analogy"
- `abstract_pattern`: A domain-agnostic description of the pattern (2-4 sentences). MUST NOT contain any vocabulary specific to the source domain. If the capture is about music, this field must not mention music, notes, melody, harmony, etc.
- `analogical_domains`: 3-6 domains where this same pattern appears, excluding the source domain

### Critical quality requirement

No source domain vocabulary in `abstract_pattern`. The prompt enforces this through explicit instruction. No automated domain-leak detection — quality is validated manually during Phase 2 testing.

### LLM provider

Uses the same configurable provider as Phase 1 (`call_llm_json` from `lib/llm.py`). No separate model config.

## 2. Structural Embedding

The structural embedding is generated from the abstract pattern description, NOT from the processed_content.

**Embedding source string:** `"{mechanism_type}. {dynamic_type}. {abstract_pattern}"`

This ensures two captures from completely different domains will have similar structural embeddings if they share the same underlying pattern. Embedding the processed_content would just duplicate the semantic embedding.

Uses the same embedding function (`embed_text` from `lib/embeddings.py`).

## 3. Pipeline Integration

### New captures (auto-chained)

The existing pipeline runner is extended. Current flow:

1. Concept extraction → title, processed_content, content_type
2. Semantic embedding → embedding on processed_content
3. Status → 'active', create concept_timeline

Updated flow:

1. Concept extraction → title, processed_content, content_type
2. Semantic embedding → embedding on processed_content
3. **Structural extraction → structural_profile**
4. **Structural embedding → structural_embedding on abstract pattern string**
5. Status → 'active', create concept_timeline

Status only goes to 'active' after ALL extractions complete. The semantic embedding step no longer sets status='active' — the structural embedding step does.

### Job tracking

Two new job records per capture:
- `job_type: 'structural_extraction'` for the LLM extraction
- Structural embedding is part of the same step (no separate job — it's a deterministic operation after extraction)

### Error handling

If structural extraction fails, the capture still has its semantic embedding and processed_content. It goes active anyway — the runner sets status='active' in the error path too, since structural data is enriching, not blocking. The structural_profile and structural_embedding remain NULL. The job is marked failed, and the backfill can retry later.

### Backfill (existing captures)

A standalone function `backfill_structural_profiles(craft_id)` that:
1. Queries all active captures where `structural_profile IS NULL`
2. For each capture: runs structural extraction, generates structural embedding, updates capture row
3. Creates a job record per capture for audit

Exposed as: `POST /api/jobs/backfill-structural?craft_id={id}`

Triggered manually. Not scheduled.

## 4. API Changes

### New endpoint

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/api/jobs/backfill-structural?craft_id={id}` | Trigger structural backfill for all captures missing structural_profile |

### No other API changes

The captures API and feed API already return all capture fields. Once structural_profile is populated, it's automatically included in responses.

## 5. Files Changed

- **Create:** `pipeline/structural_extraction.py` — LLM prompt + extraction logic
- **Modify:** `pipeline/runner.py` — add structural extraction + embedding step, move status='active' to after structural step
- **Modify:** `api/jobs.py` — add backfill endpoint
- **Create:** `tests/test_structural_extraction.py`
- **Modify:** `tests/test_pipeline_runner.py` — update for new step

## 6. Quality Bar (from vision doc)

Phase 2 is complete when:
- Structural extraction runs on all active captures
- `abstract_pattern` contains no source domain vocabulary
- Two captures from different domains with the same underlying pattern score >0.65 structural similarity
- Verified with manual SQL query, not automated tests

## 7. What Phase 2 Does NOT Include

- Connection detection using structural similarity (Phase 3)
- Any UI changes
- Any feed changes (structural data is in the capture row, automatically returned)
- Automated domain-leak detection
- Separate LLM model configuration
