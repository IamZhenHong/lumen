from lib.llm import call_llm_json
from database import get_supabase
import config

EDGE_SYSTEM = """You are mapping the knowledge landscape for someone pursuing a craft.

Craft: {craft}
Niche: {niche}
Current focus: {focus}"""

EDGE_USER = """Part 1: List 12-15 core knowledge areas that a sophisticated practitioner in this craft and niche would have developed views on. Be specific to the niche.

Part 2: Given these concepts the user has captured so far:
{concept_names}

Identify 3-5 knowledge areas from Part 1 that are ABSENT or THIN in the user's current landscape.

For each gap:
- Name it specifically
- Explain why it matters for their current focus: {focus}
- Suggest one specific question that would start filling this gap

Return JSON:
{{
  "domain_model": ["area1", "area2"],
  "gaps": [
    {{"name": "specific gap name", "why_it_matters": "one sentence", "starter_question": "one specific question"}}
  ]
}}"""


def detect_edge(user_id):
    db = get_supabase()
    captures = db.table("captures").select("id").eq("user_id", user_id).eq("status", "ready").execute()
    if len(captures.data) < config.EDGE_MIN_COMMITTED_CAPTURES:
        return None

    concepts = db.table("concepts").select("name").eq("user_id", user_id).order("occurrence_count", desc=True).limit(30).execute()
    concept_names = "\n".join(c["name"] for c in concepts.data)

    profile = db.table("profiles").select("craft, niche, current_focus").eq("id", user_id).single().execute()
    p = profile.data or {}

    system = EDGE_SYSTEM.format(craft=p.get("craft", ""), niche=p.get("niche", ""), focus=p.get("current_focus", "Not specified"))
    result = call_llm_json(system, EDGE_USER.format(concept_names=concept_names, focus=p.get("current_focus", "Not specified")))

    stored = []
    for gap in result.get("gaps", []):
        content = f"**Knowledge gap:** {gap['name']}\n\n**Why it matters:** {gap['why_it_matters']}\n\n**Start here:** {gap['starter_question']}"
        synth = db.table("syntheses").insert({"user_id": user_id, "type": "edge", "content": content, "status": "pending"}).execute()
        stored.append({"id": synth.data[0]["id"], **gap})
    return stored
