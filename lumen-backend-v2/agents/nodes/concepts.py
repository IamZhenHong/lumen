from lib.llm import call_llm_json
from lib.embeddings import embed_text
from database import get_supabase
import config

CONCEPT_SYSTEM = """You identify key concepts in a knowledge capture. These concepts form the nodes of a knowledge graph.

Rules:
- Identify 2-5 key concepts
- Each concept should be a reusable idea, not a one-off detail
- Use precise, canonical names
- Assign relevance 0.0-1.0 based on how central the concept is to this capture"""


def identify_concepts(processed_content: str, craft_context: str) -> list[dict]:
    user_prompt = f"Craft context: {craft_context}\n\nContent:\n{processed_content}\n\nReturn JSON: {{\"concepts\": [{{\"name\": \"...\", \"description\": \"one sentence\", \"relevance\": 0.0-1.0}}]}}"
    result = call_llm_json(CONCEPT_SYSTEM, user_prompt)
    return result.get("concepts", [])


def dedup_and_store_concepts(concepts: list[dict], user_id: str, capture_id: str) -> list[str]:
    db = get_supabase()
    concept_ids = []

    for concept in concepts:
        name = concept["name"]
        description = concept.get("description", "")
        relevance = concept.get("relevance", 0.5)

        existing = db.table("concepts").select("id, name").eq("user_id", user_id).ilike("name", name).execute()
        if existing.data:
            concept_id = existing.data[0]["id"]
            db.table("concepts").update({"occurrence_count": existing.data[0].get("occurrence_count", 1) + 1}).eq("id", concept_id).execute()
        else:
            concept_embedding = embed_text(f"{name}: {description}")
            similar = db.rpc("match_concepts", {
                "query_embedding": concept_embedding, "match_user_id": user_id,
                "match_threshold": config.CONCEPT_DEDUP_THRESHOLD, "match_limit": 1,
            }).execute()

            if similar.data:
                concept_id = similar.data[0]["id"]
                db.table("concepts").update({"occurrence_count": similar.data[0].get("occurrence_count", 1) + 1}).eq("id", concept_id).execute()
            else:
                result = db.table("concepts").insert({
                    "user_id": user_id, "name": name,
                    "description": description, "embedding": concept_embedding,
                }).execute()
                concept_id = result.data[0]["id"]

        concept_ids.append(concept_id)
        db.table("capture_concepts").insert({
            "capture_id": capture_id, "concept_id": concept_id, "relevance": relevance,
        }).execute()

    return concept_ids
