from fastapi import APIRouter, Depends
from auth import get_current_user_id
from database import get_supabase
from models.schemas import ProfileResponse, ProfileUpdate

router = APIRouter()


@router.get("", response_model=ProfileResponse)
async def get_profile(user_id: str = Depends(get_current_user_id)):
    db = get_supabase()
    result = db.table("profiles").select("*").eq("id", user_id).single().execute()
    return result.data


@router.put("", response_model=ProfileResponse)
async def update_profile(
    body: ProfileUpdate,
    user_id: str = Depends(get_current_user_id),
):
    db = get_supabase()
    updates = body.model_dump(exclude_none=True)
    updates["updated_at"] = "now()"
    result = db.table("profiles").update(updates).eq("id", user_id).execute()
    return result.data[0]
