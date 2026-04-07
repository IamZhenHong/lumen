from lib.llm import call_llm_json
from database import get_supabase
import config

BRIDGE_SYSTEM = """You are evaluating potential connections in a knowledge landscape for someone obsessed with their craft.

Craft: {craft}
Niche: {niche}
Current focus: {focus}"""

BRIDGE_USER = """New capture:
TITLE: {title}
CONTENT: {content}

Candidate connections from previous captures:
{candidates}

Find the SINGLE most interesting connection — one that:
- The user is unlikely to already know about
- Bridges time (old thing, newly relevant) OR bridges domain (structural parallel across fields)
- Produces genuine insight neither item contained alone

Quality bar: if you are not confident this connection would make a thoughtful person say "I hadn't thought of it that way" — return null.

Return JSON only:
{{"connection": {{"target_capture_id": "...", "connection_type": "semantic|structural|extends|contradicts|instances_of|parallel", "strength": 0.0-1.0, "reasoning": "one sentence why this matters"}}}}
OR {{"connection": null}}"""


def detect_connections(capture_id, user_id, processed_content, title, embedding, craft_context):
    db = get_supabase()

    similar = db.rpc("match_captures", {
        "query_embedding": embedding, "match_user_id": user_id, "match_limit": 10,
    }).execute()

    if not similar.data:
        return None

    candidates = [c for c in similar.data if c["id"] != capture_id]
    if len(candidates) < config.BRIDGE_MIN_CANDIDATES:
        return None

    candidate_ids = [c["id"] for c in candidates[:config.BRIDGE_TOP_CANDIDATES]]
    enriched = db.table("captures").select("id, title, processed_content, created_at").in_("id", candidate_ids).execute()

    candidate_text = ""
    for i, cap in enumerate(enriched.data, 1):
        excerpt = (cap.get("processed_content") or "")[:300]
        candidate_text += f"\n{i}. ID: {cap['id']}\n   TITLE: {cap.get('title', 'Untitled')}\n   EXCERPT: {excerpt}\n   DATE: {cap.get('created_at', 'unknown')}\n"

    system = BRIDGE_SYSTEM.format(
        craft=craft_context.get("craft", ""), niche=craft_context.get("niche", ""),
        focus=craft_context.get("current_focus", "Not specified"),
    )
    user_prompt = BRIDGE_USER.format(
        title=title or "Untitled", content=processed_content[:2000], candidates=candidate_text,
    )

    result = call_llm_json(system, user_prompt)
    connection = result.get("connection")

    if not connection or connection.get("strength", 0) < config.BRIDGE_MIN_STRENGTH:
        return None

    conn_record = {
        "user_id": user_id, "source_capture_id": capture_id,
        "target_capture_id": connection["target_capture_id"],
        "connection_type": connection.get("connection_type", "semantic"),
        "reasoning": connection["reasoning"], "strength": connection["strength"],
        "status": "pending",
    }
    db.table("connections").insert(conn_record).execute()
    return connection
