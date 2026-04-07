"""Search endpoint — semantic search over captures via embeddings."""
from fastapi import APIRouter
from pydantic import BaseModel

from lib.clients import get_supabase
from lib.embeddings import embed_text

router = APIRouter()


class SearchRequest(BaseModel):
    craft_id: str
    query: str
    limit: int = 10


@router.post("")
async def search(body: SearchRequest):
    query_embedding = embed_text(body.query)
    sb = get_supabase()

    # Use Supabase RPC for cosine similarity search
    # This requires a function in Supabase — we'll use the postgrest approach
    # with a raw SQL function call
    result = sb.rpc("match_captures", {
        "query_embedding": query_embedding,
        "match_craft_id": body.craft_id,
        "match_count": body.limit,
    }).execute()

    return {
        "results": result.data or [],
        "query": body.query,
        "count": len(result.data or []),
    }
