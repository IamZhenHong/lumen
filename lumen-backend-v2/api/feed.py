from fastapi import APIRouter, Depends, Query
from auth import get_current_user_id
from database import get_supabase
from models.schemas import FeedResponse, FeedItem

router = APIRouter()


@router.get("", response_model=FeedResponse)
async def get_feed(
    user_id: str = Depends(get_current_user_id),
    cursor: str | None = None,
    limit: int = Query(default=20, ge=1, le=100),
):
    db = get_supabase()

    captures_query = (
        db.table("captures")
        .select("id, title, type, category, processed_content, status, created_at")
        .eq("user_id", user_id)
        .eq("status", "ready")
        .order("created_at", desc=True)
        .limit(limit)
    )
    if cursor:
        captures_query = captures_query.lt("created_at", cursor)
    captures = captures_query.execute().data

    connections = (
        db.table("connections")
        .select("*")
        .eq("user_id", user_id)
        .eq("status", "pending")
        .order("created_at", desc=True)
        .limit(limit)
        .execute()
        .data
    )

    syntheses = (
        db.table("syntheses")
        .select("*")
        .eq("user_id", user_id)
        .eq("status", "pending")
        .order("created_at", desc=True)
        .limit(limit)
        .execute()
        .data
    )

    items: list[FeedItem] = []

    for conn in connections:
        items.append(FeedItem(type="connection", data=conn, sort_key=conn["created_at"]))

    for synth in syntheses:
        items.append(FeedItem(type="synthesis", data=synth, sort_key=synth["created_at"]))

    for cap in captures:
        items.append(FeedItem(type="capture", data=cap, sort_key=cap["created_at"]))

    boosted = [i for i in items if i.type in ("connection", "synthesis")]
    regular = [i for i in items if i.type not in ("connection", "synthesis")]
    regular.sort(key=lambda x: x.sort_key, reverse=True)

    merged = boosted + regular
    merged = merged[:limit]

    next_cursor = merged[-1].sort_key if len(merged) == limit else None

    return FeedResponse(items=merged, next_cursor=next_cursor, has_more=len(merged) == limit)
