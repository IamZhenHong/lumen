import numpy as np
from scipy.spatial.distance import cosine
from lib.llm import call_llm_json
from lib.embeddings import embed_text, embed_texts
from lib.encounter_library import ENCOUNTER_CONCEPTS
from database import get_supabase
import config

_library_embeddings = None

ENCOUNTER_SYSTEM = """You are finding something from outside the user's existing knowledge that will land exactly where their thinking currently is.

Current focus: {focus}
What they have been thinking about recently:
{recent_text}"""

ENCOUNTER_USER = """Candidate external concepts:
{candidates_text}

For EACH candidate, evaluate:
Would this genuinely illuminate something the user has been holding without full vocabulary?
Is this non-obvious given what they have already captured?
Would a thoughtful mentor who knew their work choose this to share with them right now?

Score each 0-10. Pick the best one. If the best is below 7: reject all.

Return JSON:
{{"score": 0-10, "accept": true/false, "concept_index": 1-3, "framing": "one sentence if accepted"}}"""


def _get_library_embeddings():
    global _library_embeddings
    if _library_embeddings is None:
        texts = [f"{c['name']}: {c['description']}" for c in ENCOUNTER_CONCEPTS]
        _library_embeddings = embed_texts(texts)
    return _library_embeddings


def find_encounter(user_id):
    db = get_supabase()
    profile = db.table("profiles").select("*").eq("id", user_id).single().execute()
    p = profile.data or {}

    focus = p.get("current_focus", "")
    recent = db.table("captures").select("title, processed_content").eq("user_id", user_id).eq("status", "ready").order("created_at", desc=True).limit(10).execute()

    thinking_parts = [focus] if focus else []
    for cap in recent.data:
        thinking_parts.append(f"{cap.get('title', '')}: {(cap.get('processed_content') or '')[:200]}")

    if not thinking_parts:
        return None

    thinking_embedding = embed_text("\n".join(thinking_parts))
    library_embeddings = _get_library_embeddings()

    similarities = [(i, 1 - cosine(thinking_embedding, lib_emb)) for i, lib_emb in enumerate(library_embeddings)]
    similarities.sort(key=lambda x: x[1], reverse=True)
    top = similarities[:config.ENCOUNTER_TOP_CANDIDATES]

    candidates_text = ""
    for rank, (idx, sim) in enumerate(top, 1):
        c = ENCOUNTER_CONCEPTS[idx]
        candidates_text += f"\n{rank}. {c['name']} ({c['domain']})\n   {c['description']}\n   Similarity: {sim:.3f}\n"

    recent_text = "".join(f"- {cap.get('title', 'Untitled')}: {(cap.get('processed_content') or '')[:150]}\n" for cap in recent.data[:5])

    system = ENCOUNTER_SYSTEM.format(focus=p.get("current_focus", "Not specified"), recent_text=recent_text)
    result = call_llm_json(system, ENCOUNTER_USER.format(candidates_text=candidates_text))

    if not result.get("accept") or result.get("score", 0) < config.ENCOUNTER_MIN_SCORE:
        return None

    concept_idx = top[result.get("concept_index", 1) - 1][0]
    concept = ENCOUNTER_CONCEPTS[concept_idx]
    content = f"**{concept['name']}** ({concept['domain']})\n\n{concept['description']}\n\n**Why now:** {result.get('framing', '')}"

    synth = db.table("syntheses").insert({"user_id": user_id, "type": "encounter", "content": content, "status": "pending"}).execute()
    return {"id": synth.data[0]["id"], "concept": concept["name"], "framing": result.get("framing", "")}
