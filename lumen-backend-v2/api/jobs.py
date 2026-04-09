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
