from datetime import datetime, timezone
from fastapi import APIRouter, Depends, Query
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
