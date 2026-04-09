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

    background_tasks.add_task(
        run_capture_pipeline,
        capture_id=capture["id"],
        user_id=user_id,
        craft_id=body.craft_id,
        raw_content=body.raw_content,
        user_content_type=body.content_type,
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

    capture = result.data
    from datetime import datetime, timezone
    new_count = (capture.get("access_count") or 0) + 1
    db.table("captures").update({
        "access_count": new_count,
        "last_accessed_at": datetime.now(timezone.utc).isoformat(),
    }).eq("id", capture_id).execute()

    capture["access_count"] = new_count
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
        updates["content_type_confidence"] = 1.0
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
    if not result.data:
        raise HTTPException(status_code=404, detail="Capture not found")
    return result.data[0]
