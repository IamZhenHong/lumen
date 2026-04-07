"""THE EDGE — Gap identification in the user's knowledge landscape.

Identifies what is missing — the perspective they haven't encountered,
the question they haven't asked, the domain they haven't looked at.
"""
import uuid
from datetime import datetime, timedelta

from lib.clients import get_supabase
from lib.llm import call_llm_json


def detect_edge(craft_id: str) -> list[dict] | None:
    """Identify gaps in the user's knowledge landscape.

    Only surfaces when user has at least 20 committed captures
    (the landscape needs to be rich enough for meaningful gap detection).
    """
    sb = get_supabase()

    # Get craft
    craft = sb.table("crafts").select("*").eq("id", craft_id).single().execute()
    if not craft.data:
        return None
    craft_data = craft.data

    # Count committed captures
    committed_count = (
        sb.table("captures")
        .select("id", count="exact")
        .eq("craft_id", craft_id)
        .eq("committed", True)
        .eq("status", "active")
        .execute()
    )
    total = committed_count.count or 0

    # For testing with sample data, lower the threshold to 10
    # In production this should be 20
    min_captures = 10
    if total < min_captures:
        return None

    # Get top concepts (by importance or frequency)
    concepts = (
        sb.table("concepts")
        .select("name, description, importance_score")
        .eq("craft_id", craft_id)
        .order("importance_score", desc=True)
        .limit(30)
        .execute()
    )

    concept_names = [c["name"] for c in (concepts.data or [])]
    if len(concept_names) < 5:
        return None

    # Get craft context if available
    craft_context = (
        sb.table("craft_context")
        .select("content, context_type")
        .eq("craft_id", craft_id)
        .execute()
    )
    domain_context = ""
    for ctx in craft_context.data or []:
        domain_context += f"\n{ctx['context_type']}: {ctx['content']}"

    system = (
        "You are mapping the knowledge landscape for someone pursuing a craft.\n\n"
        f"Craft: {craft_data['name']}\n"
        f"Niche: {craft_data.get('niche', '')}\n"
        f"Domain context: {craft_data.get('domain_context', '')}{domain_context}"
    )

    user = f"""Part 1: List 12-15 core knowledge areas that a sophisticated practitioner in this craft and niche would have developed views on. Be specific to the niche.

Part 2: Given these concepts the user has captured so far:
{chr(10).join(f'- {name}' for name in concept_names[:20])}

Identify 3-5 knowledge areas from Part 1 that are ABSENT or THIN in the user's current landscape.
These are the edges — territory not yet explored.

For each gap:
- Name it specifically
- Explain why it matters for their current focus: {craft_data.get('current_focus', 'not specified')}
- Suggest one specific question that would start filling this gap

Return JSON:
{{
  "domain_model": ["area1", "area2", ...],
  "gaps": [
    {{
      "name": "specific gap name",
      "why_it_matters": "one sentence on relevance to current focus",
      "starter_question": "one specific question to begin exploring"
    }}
  ]
}}"""

    result = call_llm_json(system, user)

    if not result or not result.get("gaps"):
        return None

    gaps = result["gaps"]

    # Store as edge cards
    user_id = craft_data.get("user_id") or _get_craft_user(sb, craft_id)
    expires = (datetime.utcnow() + timedelta(days=30)).isoformat()

    stored_gaps = []
    for gap in gaps:
        gap_text = (
            f"Knowledge gap: {gap['name']}\n\n"
            f"Why it matters: {gap['why_it_matters']}\n\n"
            f"Start here: {gap['starter_question']}"
        )

        capture_id = str(uuid.uuid4())
        sb.table("captures").insert({
            "id": capture_id,
            "user_id": user_id,
            "craft_id": craft_id,
            "raw_content": gap_text,
            "processed_content": gap_text,
            "source_type": "text",
            "user_type": "reflection",
            "title": f"Edge: {gap['name']}",
            "status": "active",
            "committed": False,
            "expires_at": expires,
        }).execute()

        stored_gaps.append({
            "capture_id": capture_id,
            **gap,
        })

    # Job record
    sb.table("jobs").insert({
        "user_id": user_id,
        "craft_id": craft_id,
        "job_type": "gap_analysis",
        "status": "complete",
        "output_data": {"gaps": stored_gaps, "domain_model": result.get("domain_model", [])},
        "started_at": datetime.utcnow().isoformat(),
        "completed_at": datetime.utcnow().isoformat(),
    }).execute()

    return stored_gaps


def _get_craft_user(sb, craft_id: str) -> str:
    craft = sb.table("crafts").select("user_id").eq("id", craft_id).single().execute()
    return craft.data["user_id"] if craft.data else ""
