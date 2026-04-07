from datetime import datetime, timedelta, timezone
from lib.llm import call_llm_json
from database import get_supabase
import config

ARTICULATION_SYSTEM = """You are a research partner who has been watching someone's thinking over time. You have noticed they keep returning to the same territory without naming it.

Craft: {craft} — {niche}"""

ARTICULATION_USER = """Here is what they have been capturing over the last 4 weeks, in chronological order:
{captures_text}

Question 1: What implicit question have they been circling that they have not explicitly asked?
State it as a precise question in one sentence.

Question 2: Does this question have a name in any academic field or intellectual tradition?

Return JSON:
{{
  "unnamed_question": "the question in one sentence",
  "has_formal_equivalent": true/false,
  "formal_name": "what it is called if it exists",
  "literature_hint": "where to look — field, key authors, or concept names",
  "confidence": 0.0-1.0
}}"""


def detect_articulation(user_id):
    db = get_supabase()
    cutoff = (datetime.now(timezone.utc) - timedelta(weeks=4)).isoformat()
    captures = db.table("captures").select("id, title, processed_content, category, created_at").eq("user_id", user_id).eq("status", "ready").gte("created_at", cutoff).order("created_at", desc=False).execute()

    if len(captures.data) < config.ARTICULATION_MIN_CAPTURES:
        return None

    profile = db.table("profiles").select("craft, niche").eq("id", user_id).single().execute()
    profile_data = profile.data or {}

    captures_text = ""
    for cap in captures.data:
        excerpt = (cap.get("processed_content") or "")[:200]
        captures_text += f"- [{cap.get('category', 'note')}] {cap.get('created_at', '')[:10]}: {cap.get('title', 'Untitled')} — {excerpt}\n"

    system = ARTICULATION_SYSTEM.format(craft=profile_data.get("craft", ""), niche=profile_data.get("niche", ""))
    result = call_llm_json(system, ARTICULATION_USER.format(captures_text=captures_text))

    if result.get("confidence", 0) < config.ARTICULATION_CONFIDENCE_GATE:
        return None

    content = f"**Implicit question:** {result['unnamed_question']}"
    if result.get("has_formal_equivalent"):
        content += f"\n\n**Formal name:** {result.get('formal_name', '')}\n\n**Where to look:** {result.get('literature_hint', '')}"

    synth = db.table("syntheses").insert({
        "user_id": user_id, "type": "articulation", "content": content,
        "source_capture_ids": [c["id"] for c in captures.data], "status": "pending",
    }).execute()
    return {"id": synth.data[0]["id"], **result}
