"""API endpoints for manually triggering power functions."""
from fastapi import APIRouter, BackgroundTasks
from pydantic import BaseModel

from lib.power_functions.bridge import detect_bridge
from lib.power_functions.coherence import detect_coherence
from lib.power_functions.articulation import detect_articulation
from lib.power_functions.edge import detect_edge
from lib.power_functions.illuminating_encounter import find_encounter

router = APIRouter()


class BridgeRequest(BaseModel):
    capture_id: str
    craft_id: str


class CraftRequest(BaseModel):
    craft_id: str


@router.post("/bridge")
async def run_bridge(body: BridgeRequest):
    result = detect_bridge(body.capture_id, body.craft_id)
    return {"connection": result}


@router.post("/coherence")
async def run_coherence(body: CraftRequest, background_tasks: BackgroundTasks):
    result = detect_coherence(body.craft_id)
    return {"insights": result}


@router.post("/articulation")
async def run_articulation(body: CraftRequest):
    result = detect_articulation(body.craft_id)
    return {"articulation": result}


@router.post("/edge")
async def run_edge(body: CraftRequest):
    result = detect_edge(body.craft_id)
    return {"edges": result}


@router.post("/illuminating-encounter")
async def run_encounter(body: CraftRequest):
    result = find_encounter(body.craft_id)
    return {"encounter": result}
