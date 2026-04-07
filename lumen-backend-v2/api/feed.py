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

    # Captures (ready only)
    captures_query = (
        db.table("captures")
        .select("id, title, type, category, raw_content, processed_content, domain, status, created_at")
        .eq("user_id", user_id)
        .eq("status", "ready")
        .order("created_at", desc=True)
        .limit(limit)
    )
    if cursor:
        captures_query = captures_query.lt("created_at", cursor)
    captures = captures_query.execute().data

    # Connections — pending AND committed (not dismissed)
    connections = (
        db.table("connections")
        .select("*")
        .eq("user_id", user_id)
        .neq("status", "dismissed")
        .order("created_at", desc=True)
        .limit(limit)
        .execute()
        .data
    )

    # Syntheses — pending AND committed (not dismissed)
    syntheses = (
        db.table("syntheses")
        .select("*")
        .eq("user_id", user_id)
        .neq("status", "dismissed")
        .order("created_at", desc=True)
        .limit(limit)
        .execute()
        .data
    )

    items: list[FeedItem] = []

    # Pending connections/syntheses get boosted to top
    for conn in connections:
        items.append(FeedItem(type="connection", data=conn, sort_key=conn["created_at"]))

    for synth in syntheses:
        items.append(FeedItem(type="synthesis", data=synth, sort_key=synth["created_at"]))

    for cap in captures:
        items.append(FeedItem(type="capture", data=cap, sort_key=cap["created_at"]))

    # Pending items boosted, everything else by time
    pending = [i for i in items if i.type in ("connection", "synthesis") and i.data.get("status") == "pending"]
    rest = [i for i in items if i not in pending]
    rest.sort(key=lambda x: x.sort_key, reverse=True)

    merged = pending + rest
    merged = merged[:limit]

    next_cursor = merged[-1].sort_key if len(merged) == limit else None

    return FeedResponse(items=merged, next_cursor=next_cursor, has_more=len(merged) == limit)
