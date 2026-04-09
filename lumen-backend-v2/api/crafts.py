from fastapi import APIRouter, Depends, HTTPException
from auth import get_current_user_id
from database import get_supabase
from models.schemas import CraftCreate, CraftResponse

router = APIRouter()


@router.post("", response_model=CraftResponse, status_code=201)
async def create_craft(
    body: CraftCreate,
    user_id: str = Depends(get_current_user_id),
):
    db = get_supabase()
    row = {
        "user_id": user_id,
        "name": body.name,
        "niche": body.niche,
        "current_focus": body.current_focus,
        "open_questions": body.open_questions,
        "domain_context": body.domain_context,
    }
    result = db.table("crafts").insert(row).execute()
    return result.data[0]


@router.get("")
async def list_crafts(user_id: str = Depends(get_current_user_id)):
    db = get_supabase()
    result = (
        db.table("crafts")
        .select("*")
        .eq("user_id", user_id)
        .order("created_at", desc=True)
        .execute()
    )
    return result.data


@router.get("/{craft_id}", response_model=CraftResponse)
async def get_craft(
    craft_id: str,
    user_id: str = Depends(get_current_user_id),
):
    db = get_supabase()
    result = (
        db.table("crafts")
        .select("*")
        .eq("id", craft_id)
        .eq("user_id", user_id)
        .single()
        .execute()
    )
    if not result.data:
        raise HTTPException(status_code=404, detail="Craft not found")
    return result.data
