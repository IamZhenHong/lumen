from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from auth import get_current_user_id
from database import get_supabase
from graph.layout import invalidate_cache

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
    return query.execute().data


@router.post("/{connection_id}/commit")
async def commit_connection(
    connection_id: str,
    user_id: str = Depends(get_current_user_id),
):
    db = get_supabase()
    result = (
        db.table("connections")
        .update({"status": "committed", "resolved_at": datetime.now(timezone.utc).isoformat()})
        .eq("id", connection_id)
        .eq("user_id", user_id)
        .execute()
    )
    invalidate_cache(user_id)
    return result.data[0]


@router.post("/{connection_id}/dismiss")
async def dismiss_connection(
    connection_id: str,
    user_id: str = Depends(get_current_user_id),
):
    db = get_supabase()
    result = (
        db.table("connections")
        .update({"status": "dismissed", "resolved_at": datetime.now(timezone.utc).isoformat()})
        .eq("id", connection_id)
        .eq("user_id", user_id)
        .execute()
    )
    invalidate_cache(user_id)
    return result.data[0]
