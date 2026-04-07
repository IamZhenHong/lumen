import logging
from fastapi import APIRouter, Depends
from auth import get_current_user_id
from models.schemas import BridgeRequest

logger = logging.getLogger("lumen.power_functions")
logging.basicConfig(level=logging.INFO)

router = APIRouter()


@router.post("/bridge")
async def trigger_bridge(body: BridgeRequest, user_id: str = Depends(get_current_user_id)):
    from database import get_supabase
    from agents.nodes.connections import detect_connections
    logger.info(f"[Bridge] Triggered for capture={body.capture_id} user={user_id[:8]}...")
    db = get_supabase()
    capture = db.table("captures").select("*").eq("id", body.capture_id).eq("user_id", user_id).single().execute()
    if not capture.data:
        logger.info("[Bridge] Capture not found")
        return {"connection": None}
    profile = db.table("profiles").select("*").eq("id", user_id).single().execute()
    connection = detect_connections(
        body.capture_id, user_id, capture.data.get("processed_content", capture.data["raw_content"]),
        capture.data.get("title", ""), capture.data.get("embedding", []), profile.data or {},
    )
    logger.info(f"[Bridge] Result: {'connection found' if connection else 'no connection'}")
    return {"connection": connection}


@router.post("/coherence")
async def trigger_coherence(user_id: str = Depends(get_current_user_id)):
    from agents.synthesis_agent import detect_coherence
    logger.info(f"[Coherence] Triggered for user={user_id[:8]}...")

    from database import get_supabase
    db = get_supabase()
    concepts = db.table("concepts").select("id, name, embedding").eq("user_id", user_id).execute()
    concepts_with_emb = [c for c in concepts.data if c.get("embedding")]
    logger.info(f"[Coherence] Found {len(concepts.data)} concepts total, {len(concepts_with_emb)} with embeddings")

    if len(concepts_with_emb) < 3:
        logger.info(f"[Coherence] Not enough concepts with embeddings (need 3, have {len(concepts_with_emb)})")
        return {"insights": []}

    insights = detect_coherence(user_id)
    logger.info(f"[Coherence] Result: {len(insights)} insights")
    return {"insights": insights}


@router.post("/articulation")
async def trigger_articulation(user_id: str = Depends(get_current_user_id)):
    from agents.articulation_agent import detect_articulation
    logger.info(f"[Articulation] Triggered for user={user_id[:8]}...")
    result = detect_articulation(user_id)
    logger.info(f"[Articulation] Result: {'found' if result else 'none (not enough captures or low confidence)'}")
    return {"articulation": result}


@router.post("/edge")
async def trigger_edge(user_id: str = Depends(get_current_user_id)):
    from agents.edge_agent import detect_edge
    logger.info(f"[Edge] Triggered for user={user_id[:8]}...")

    from database import get_supabase
    db = get_supabase()
    captures = db.table("captures").select("id").eq("user_id", user_id).eq("status", "ready").execute()
    logger.info(f"[Edge] User has {len(captures.data)} ready captures (need {10})")

    result = detect_edge(user_id)
    logger.info(f"[Edge] Result: {len(result) if result else 0} gaps found")
    return {"edges": result}


@router.post("/encounter")
async def trigger_encounter(user_id: str = Depends(get_current_user_id)):
    from agents.encounter_agent import find_encounter
    logger.info(f"[Encounter] Triggered for user={user_id[:8]}...")
    result = find_encounter(user_id)
    logger.info(f"[Encounter] Result: {result.get('concept') if result else 'none (rejected or no focus set)'}")
    return {"encounter": result}
