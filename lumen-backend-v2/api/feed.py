from fastapi import APIRouter, Depends, Query
from auth import get_current_user_id
from database import get_supabase
from models.schemas import FeedResponse, CaptureFeedItem

router = APIRouter()


@router.get("", response_model=FeedResponse)
async def get_feed(
    craft_id: str = Query(...),
    user_id: str = Depends(get_current_user_id),
    cursor: str | None = None,
    limit: int = Query(default=20, ge=1, le=100),
    content_type: str | None = None,
    committed: bool | None = None,
    status: str = "active",
):
    db = get_supabase()

    query = (
        db.table("captures")
        .select(
            "id, title, raw_content, processed_content, content_type, "
            "content_type_confidence, source_type, committed, status, "
            "engagement_score, created_at"
        )
        .eq("user_id", user_id)
        .eq("craft_id", craft_id)
    )

    if status == "active":
        query = query.in_("status", ["active", "staged"])
    else:
        query = query.eq("status", status)

    if content_type:
        query = query.eq("content_type", content_type)
    if committed is not None:
        query = query.eq("committed", committed)
    if cursor:
        query = query.lt("created_at", cursor)

    query = query.order("created_at", desc=True).limit(limit)
    captures = query.execute().data

    items = [CaptureFeedItem(**cap) for cap in captures]

    next_cursor = items[-1].created_at if len(items) == limit else None

    return FeedResponse(
        items=items,
        next_cursor=next_cursor,
        has_more=len(items) == limit,
    )
