import asyncio
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from auth import get_current_user_id
from database import get_supabase
from models.schemas import CaptureCreate, CaptureCreateResponse, CaptureStatus
from graph.layout import invalidate_cache

router = APIRouter()


async def process_capture_background(capture_id: str, user_id: str):
    from agents.capture_graph import capture_pipeline

    db = get_supabase()
    capture = db.table("captures").select("*").eq("id", capture_id).single().execute()
    if not capture.data:
        return

    profile = db.table("profiles").select("*").eq("id", user_id).single().execute()
    craft_context = profile.data if profile.data else {}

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
        loop = asyncio.get_event_loop()
        await loop.run_in_executor(None, capture_pipeline.invoke, initial_state)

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
    invalidate_cache(user_id)
    background_tasks.add_task(process_capture_background, capture["id"], user_id)
    return CaptureCreateResponse(id=capture["id"], status=CaptureStatus.pending)


@router.get("")
async def list_captures(
    user_id: str = Depends(get_current_user_id),
    status: str | None = None,
    type: str | None = None,
    limit: int = 50,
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
    capture = result.data
    db.table("captures").update({"access_count": (capture.get("access_count", 0) or 0) + 1}).eq("id", capture_id).execute()
    return capture


@router.delete("/{capture_id}", status_code=204)
async def delete_capture(
    capture_id: str,
    user_id: str = Depends(get_current_user_id),
):
    db = get_supabase()
    db.table("processing_jobs").delete().eq("capture_id", capture_id).execute()
    db.table("connections").delete().eq("source_capture_id", capture_id).execute()
    db.table("connections").delete().eq("target_capture_id", capture_id).execute()
    db.table("capture_concepts").delete().eq("capture_id", capture_id).execute()
    db.table("captures").delete().eq("id", capture_id).eq("user_id", user_id).execute()
    invalidate_cache(user_id)


@router.delete("", status_code=204)
async def clear_all_data(user_id: str = Depends(get_current_user_id)):
    """Delete all user data: captures, concepts, connections, syntheses, jobs, chat."""
    db = get_supabase()
    db.table("chat_messages").delete().eq("user_id", user_id).execute()
    db.table("chat_sessions").delete().eq("user_id", user_id).execute()
    db.table("processing_jobs").delete().eq("user_id", user_id).execute()
    db.table("syntheses").delete().eq("user_id", user_id).execute()
    db.table("connections").delete().eq("user_id", user_id).execute()
    db.table("capture_concepts").delete().in_(
        "capture_id",
        [c["id"] for c in db.table("captures").select("id").eq("user_id", user_id).execute().data]
    ).execute()
    db.table("concepts").delete().eq("user_id", user_id).execute()
    db.table("captures").delete().eq("user_id", user_id).execute()
    invalidate_cache(user_id)
