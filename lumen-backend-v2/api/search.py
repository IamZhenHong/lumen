from fastapi import APIRouter, Depends, Query
from auth import get_current_user_id
from database import get_supabase
from lib.embeddings import embed_text
from models.schemas import SearchResponse, SearchResult

router = APIRouter()


@router.get("", response_model=SearchResponse)
async def search(
    q: str = Query(..., min_length=1),
    limit: int = Query(default=10, ge=1, le=50),
    user_id: str = Depends(get_current_user_id),
):
    db = get_supabase()
    query_embedding = embed_text(q)

    results = db.rpc(
        "match_captures",
        {"query_embedding": query_embedding, "match_user_id": user_id, "match_limit": limit},
    ).execute()

    search_results = []
    if results.data:
        capture_ids = [r["id"] for r in results.data]
        captures = db.table("captures").select("id, title, processed_content").in_("id", capture_ids).execute()
        capture_map = {c["id"]: c for c in captures.data}
        for r in results.data:
            cap = capture_map.get(r["id"], {})
            search_results.append(SearchResult(
                id=r["id"], title=cap.get("title"), processed_content=cap.get("processed_content"),
                similarity=r["similarity"], type="capture",
            ))

    return SearchResponse(results=search_results, query=q, count=len(search_results))
