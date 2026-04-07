from fastapi import APIRouter, Depends
from auth import get_current_user_id
from models.schemas import BridgeRequest

router = APIRouter()


@router.post("/bridge")
async def trigger_bridge(body: BridgeRequest, user_id: str = Depends(get_current_user_id)):
    from database import get_supabase
    from agents.nodes.connections import detect_connections
    db = get_supabase()
    capture = db.table("captures").select("*").eq("id", body.capture_id).eq("user_id", user_id).single().execute()
    if not capture.data:
        return {"connection": None}
    profile = db.table("profiles").select("*").eq("id", user_id).single().execute()
    connection = detect_connections(
        body.capture_id, user_id, capture.data.get("processed_content", capture.data["raw_content"]),
        capture.data.get("title", ""), capture.data.get("embedding", []), profile.data or {},
    )
    return {"connection": connection}


@router.post("/coherence")
async def trigger_coherence(user_id: str = Depends(get_current_user_id)):
    from agents.synthesis_agent import detect_coherence
    return {"insights": detect_coherence(user_id)}


@router.post("/articulation")
async def trigger_articulation(user_id: str = Depends(get_current_user_id)):
    from agents.articulation_agent import detect_articulation
    return {"articulation": detect_articulation(user_id)}


@router.post("/edge")
async def trigger_edge(user_id: str = Depends(get_current_user_id)):
    from agents.edge_agent import detect_edge
    return {"edges": detect_edge(user_id)}


@router.post("/encounter")
async def trigger_encounter(user_id: str = Depends(get_current_user_id)):
    from agents.encounter_agent import find_encounter
    return {"encounter": find_encounter(user_id)}
