"""Craft management endpoint."""
import uuid
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from lib.clients import get_supabase

router = APIRouter()


class CraftCreate(BaseModel):
    user_id: str
    name: str
    niche: str | None = None
    current_focus: str | None = None
    open_questions: list[str] = []


@router.post("")
async def create_craft(body: CraftCreate):
    sb = get_supabase()
    craft_id = str(uuid.uuid4())
    sb.table("crafts").insert({
        "id": craft_id,
        "user_id": body.user_id,
        "name": body.name,
        "niche": body.niche,
        "current_focus": body.current_focus,
        "open_questions": body.open_questions,
    }).execute()
    return {"craft_id": craft_id}


@router.get("/{craft_id}")
async def get_craft(craft_id: str):
    sb = get_supabase()
    result = sb.table("crafts").select("*").eq("id", craft_id).single().execute()
    if not result.data:
        raise HTTPException(404, "Craft not found")
    return result.data


@router.get("")
async def list_crafts(user_id: str):
    sb = get_supabase()
    result = sb.table("crafts").select("*").eq("user_id", user_id).execute()
    return {"crafts": result.data or []}
