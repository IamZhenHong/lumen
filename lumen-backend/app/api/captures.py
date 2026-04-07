"""Capture pipeline — ingest, process, embed, queue bridge detection."""
import uuid
from fastapi import APIRouter, HTTPException, BackgroundTasks
from pydantic import BaseModel

from lib.clients import get_supabase
from lib.embeddings import embed_text
from lib.llm import call_llm_json

router = APIRouter()


class CaptureCreate(BaseModel):
    user_id: str
    craft_id: str
    raw_content: str
    source_type: str = "text"
    source_url: str | None = None


class CaptureResponse(BaseModel):
    capture_id: str
    status: str


def _extract_concepts_and_metadata(raw_content: str, craft_name: str, craft_niche: str) -> dict:
    """Use Claude to extract concepts, infer user_type, and generate title."""
    system = (
        "You extract structured information from a knowledge capture. "
        f"Context: this is for someone studying {craft_name} — {craft_niche}."
    )
    user = f"""Analyze this capture and return JSON:

CONTENT: {raw_content}

Return:
{{
  "title": "short descriptive title (5-10 words)",
  "user_type": "note|reflection|reference|inspiration|citation",
  "processed_content": "cleaned/enhanced version of the content",
  "concepts": [
    {{"name": "concept name", "description": "one sentence description", "importance_score": 0.0-1.0}}
  ]
}}

Extract 2-5 key concepts. Be specific — not generic topic labels."""
    return call_llm_json(system, user)


def _run_bridge_detection(capture_id: str, craft_id: str):
    """Background task: run bridge detection after capture processing."""
    from lib.power_functions.bridge import detect_bridge
    try:
        detect_bridge(capture_id, craft_id)
    except Exception as e:
        print(f"Bridge detection failed for capture {capture_id}: {e}")


@router.post("", response_model=CaptureResponse)
async def create_capture(body: CaptureCreate, background_tasks: BackgroundTasks):
    sb = get_supabase()

    # 1. Fetch craft for context
    craft = sb.table("crafts").select("*").eq("id", body.craft_id).single().execute()
    if not craft.data:
        raise HTTPException(404, "Craft not found")
    craft_data = craft.data

    # 2. Store raw capture (staged)
    capture_id = str(uuid.uuid4())
    sb.table("captures").insert({
        "id": capture_id,
        "user_id": body.user_id,
        "craft_id": body.craft_id,
        "raw_content": body.raw_content,
        "source_type": body.source_type,
        "source_url": body.source_url,
        "status": "staged",
        "committed": True,
    }).execute()

    # 3. Extract concepts + metadata via Claude
    extracted = _extract_concepts_and_metadata(
        body.raw_content, craft_data["name"], craft_data.get("niche", "")
    )

    # 4. Embed capture
    embed_content = extracted.get("processed_content", body.raw_content)
    capture_embedding = embed_text(embed_content)

    # 5. Update capture with processed data + embedding
    sb.table("captures").update({
        "processed_content": extracted["processed_content"],
        "title": extracted["title"],
        "user_type": extracted["user_type"],
        "embedding": capture_embedding,
        "status": "active",
    }).eq("id", capture_id).execute()

    # 6. Insert concepts with embeddings
    concept_texts = [f"{c['name']}: {c['description']}" for c in extracted["concepts"]]
    if concept_texts:
        from lib.embeddings import embed_texts
        concept_embeddings = embed_texts(concept_texts)
        for i, concept in enumerate(extracted["concepts"]):
            sb.table("concepts").insert({
                "capture_id": capture_id,
                "craft_id": body.craft_id,
                "name": concept["name"],
                "description": concept["description"],
                "importance_score": concept.get("importance_score", 0.5),
                "embedding": concept_embeddings[i],
            }).execute()

    # 7. Queue bridge detection in background
    background_tasks.add_task(_run_bridge_detection, capture_id, body.craft_id)

    return CaptureResponse(capture_id=capture_id, status="processing")


@router.get("/{capture_id}")
async def get_capture(capture_id: str):
    sb = get_supabase()
    result = sb.table("captures").select("*").eq("id", capture_id).single().execute()
    if not result.data:
        raise HTTPException(404, "Capture not found")
    # Strip embedding from response (too large)
    data = result.data
    data.pop("embedding", None)
    return data
