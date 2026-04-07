"""Feed endpoint — mixed priority feed with cursor pagination."""
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Query

from lib.clients import get_supabase

router = APIRouter()


@router.get("")
async def get_feed(
    craft_id: str = Query(...),
    cursor: str | None = Query(None),
    limit: int = Query(20, ge=1, le=100),
):
    sb = get_supabase()
    items: list[dict] = []

    # Priority 1: Uncommitted connection cards (pending user action)
    connections = (
        sb.table("connections")
        .select("*")
        .eq("craft_id", craft_id)
        .eq("committed", False)
        .is_("user_signal", "null")
        .order("created_at", desc=True)
        .limit(limit)
        .execute()
    )
    for c in connections.data or []:
        items.append({"type": "connection", "id": c["id"], "data": c, "created_at": c["created_at"], "priority": 1})

    # Priority 2: Recent user captures (last 7 days)
    recent_captures = (
        sb.table("captures")
        .select("id, title, raw_content, processed_content, user_type, source_type, status, committed, created_at")
        .eq("craft_id", craft_id)
        .eq("committed", True)
        .eq("status", "active")
        .gte("created_at", (datetime.now(timezone.utc) - timedelta(days=7)).isoformat())
        .order("created_at", desc=True)
        .limit(limit)
        .execute()
    )
    for c in recent_captures.data or []:
        items.append({"type": "capture", "id": c["id"], "data": c, "created_at": c["created_at"], "priority": 2})

    # Priority 3: Uncommitted AI synthesis cards
    synthesis = (
        sb.table("captures")
        .select("id, title, raw_content, processed_content, user_type, source_type, status, committed, created_at, expires_at")
        .eq("craft_id", craft_id)
        .eq("committed", False)
        .eq("status", "active")
        .order("created_at", desc=True)
        .limit(limit)
        .execute()
    )
    for c in synthesis.data or []:
        items.append({"type": "synthesis", "id": c["id"], "data": c, "created_at": c["created_at"], "priority": 3})

    # Priority 4: Older captures and committed AI cards
    older_captures = (
        sb.table("captures")
        .select("id, title, raw_content, processed_content, user_type, source_type, status, committed, created_at")
        .eq("craft_id", craft_id)
        .eq("status", "active")
        .eq("committed", True)
        .order("created_at", desc=True)
        .limit(limit)
        .execute()
    )
    for c in older_captures.data or []:
        # Skip if already in recent captures
        if not any(i["id"] == c["id"] for i in items):
            items.append({"type": "capture", "id": c["id"], "data": c, "created_at": c["created_at"], "priority": 4})

    # Sort by priority, then by created_at desc
    items.sort(key=lambda x: (x["priority"], x["created_at"]), reverse=False)
    items.sort(key=lambda x: x["priority"])

    # Apply cursor pagination
    if cursor:
        found = False
        filtered = []
        for item in items:
            if found:
                filtered.append(item)
            if item["id"] == cursor:
                found = True
        items = filtered

    items = items[:limit]

    next_cursor = items[-1]["id"] if len(items) == limit else None

    return {
        "items": items,
        "next_cursor": next_cursor,
        "count": len(items),
    }
