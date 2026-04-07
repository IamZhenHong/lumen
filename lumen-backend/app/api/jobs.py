"""Jobs endpoint — view and manage background jobs."""
from fastapi import APIRouter, Query

from lib.clients import get_supabase

router = APIRouter()


@router.get("")
async def list_jobs(
    user_id: str = Query(...),
    status: str | None = Query(None),
    limit: int = Query(20, ge=1, le=100),
):
    sb = get_supabase()
    query = sb.table("jobs").select("*").eq("user_id", user_id)
    if status:
        query = query.eq("status", status)
    result = query.order("created_at", desc=True).limit(limit).execute()
    return {"jobs": result.data or []}


@router.get("/{job_id}")
async def get_job(job_id: str):
    sb = get_supabase()
    result = sb.table("jobs").select("*").eq("id", job_id).single().execute()
    return result.data
