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
