from fastapi import APIRouter, Depends
from auth import get_current_user_id
from database import get_supabase

router = APIRouter()


@router.post("/{synthesis_id}/commit")
async def commit_synthesis(
    synthesis_id: str,
    user_id: str = Depends(get_current_user_id),
):
    db = get_supabase()
    result = (
        db.table("syntheses")
        .update({"status": "committed"})
        .eq("id", synthesis_id)
        .eq("user_id", user_id)
        .execute()
    )
    return result.data[0]


@router.post("/{synthesis_id}/dismiss")
async def dismiss_synthesis(
    synthesis_id: str,
    user_id: str = Depends(get_current_user_id),
):
    db = get_supabase()
    result = (
        db.table("syntheses")
        .update({"status": "dismissed"})
        .eq("id", synthesis_id)
        .eq("user_id", user_id)
        .execute()
    )
    return result.data[0]
