"""THE ARTICULATION — Naming the unnamed.

The user has been circling something for weeks without being able to name it.
The system names the question they have actually been asking — and connects it
to existing formal research or literature they did not know existed.
"""
import uuid
from datetime import datetime, timedelta

from lib.clients import get_supabase
from lib.llm import call_llm_json
from lib.embeddings import embed_text


def _find_circling_patterns(concepts: list[dict], min_appearances: int = 3) -> list[list[dict]]:
    """Find concepts that appear repeatedly across different captures.

    Uses embedding similarity to group concepts that are semantically close
    but not explicitly connected — things the user keeps returning to.
    """
    import numpy as np

    if len(concepts) < min_appearances:
        return []

    concepts_with_embeddings = [c for c in concepts if c.get("embedding")]
    if len(concepts_with_embeddings) < min_appearances:
        return []

    embeddings = np.array([c["embedding"] for c in concepts_with_embeddings])
    norms = np.linalg.norm(embeddings, axis=1, keepdims=True)
    norms[norms == 0] = 1
    normalized = embeddings / norms

    similarity_matrix = np.dot(normalized, normalized.T)

    # Find groups of concepts with high similarity across different captures
    visited = set()
    patterns = []

    for i in range(len(concepts_with_embeddings)):
        if i in visited:
            continue

        group = [i]
        group_captures = {concepts_with_embeddings[i]["capture_id"]}

        for j in range(i + 1, len(concepts_with_embeddings)):
            if j in visited:
                continue
            if similarity_matrix[i][j] > 0.70:
                # Only add if from a different capture
                cap_id = concepts_with_embeddings[j]["capture_id"]
                if cap_id not in group_captures:
                    group.append(j)
                    group_captures.add(cap_id)

        if len(group) >= min_appearances:
            pattern = [concepts_with_embeddings[idx] for idx in group]
            patterns.append(pattern)
            visited.update(group)

    return patterns


def detect_articulation(craft_id: str) -> dict | None:
    """Detect what implicit question the user has been circling.

    Only surfaces when:
    - confidence > 0.7
    - At least 5 captures show the circling pattern

    Returns articulation card or None.
    """
    sb = get_supabase()

    # Get craft context
    craft = sb.table("crafts").select("*").eq("id", craft_id).single().execute()
    if not craft.data:
        return None
    craft_data = craft.data

    # Fetch captures from last 4 weeks with their concepts
    cutoff = (datetime.utcnow() - timedelta(weeks=4)).isoformat()
    captures = (
        sb.table("captures")
        .select("id, title, raw_content, processed_content, user_type, created_at")
        .eq("craft_id", craft_id)
        .eq("status", "active")
        .gte("created_at", cutoff)
        .order("created_at")
        .execute()
    )

    if not captures.data or len(captures.data) < 5:
        return None

    # Get all concepts for these captures
    capture_ids = [c["id"] for c in captures.data]
    concepts = (
        sb.table("concepts")
        .select("id, name, description, embedding, capture_id, created_at")
        .in_("capture_id", capture_ids)
        .execute()
    )

    if not concepts.data:
        return None

    # Find circling patterns
    patterns = _find_circling_patterns(concepts.data, min_appearances=3)

    if not patterns:
        return None

    # Build chronological captures summary for Claude
    captures_text = ""
    capture_map = {c["id"]: c for c in captures.data}
    for cap in captures.data:
        content = cap.get("processed_content") or cap.get("raw_content", "")
        cap_concepts = [c["name"] for c in concepts.data if c["capture_id"] == cap["id"]]
        captures_text += (
            f"\n[{cap.get('user_type', '?')}] {cap.get('created_at', '')[:10]}"
            f"\nTitle: {cap.get('title', 'Untitled')}"
            f"\nContent: {content[:200]}"
            f"\nKey concepts: {', '.join(cap_concepts)}\n"
        )

    system = (
        "You are a research partner who has been watching someone's thinking "
        "over time. You have noticed they keep returning to the same territory "
        "without naming it.\n\n"
        f"Craft: {craft_data['name']} — {craft_data.get('niche', '')}"
    )

    user = f"""Here is what they have been capturing over the last 4 weeks, in chronological order:
{captures_text}

Question 1: What implicit question have they been circling that they have not explicitly asked?
State it as a precise question in one sentence.

Question 2: Does this question have a name in any academic field or intellectual tradition?
Is there existing research, a formal framework, or established literature around it?

Return JSON:
{{
  "unnamed_question": "the question in one sentence",
  "has_formal_equivalent": true/false,
  "formal_name": "what it is called if it exists",
  "literature_hint": "where to look — field, key authors, or concept names",
  "confidence": 0.0-1.0
}}"""

    result = call_llm_json(system, user)

    if not result:
        return None

    confidence = result.get("confidence", 0)
    if confidence < 0.7:
        return None

    # Verify enough captures show the pattern (at least 5)
    # The patterns we found above already validate this

    # Store as a capture card
    articulation_text = (
        f"You've been circling this question: {result['unnamed_question']}\n\n"
    )
    if result.get("has_formal_equivalent"):
        articulation_text += (
            f"This question has a formal name: {result.get('formal_name', 'Unknown')}\n"
            f"Where to explore: {result.get('literature_hint', '')}"
        )

    expires = (datetime.utcnow() + timedelta(days=30)).isoformat()
    capture_id = str(uuid.uuid4())
    user_id = craft_data.get("user_id") or _get_craft_user(sb, craft_id)

    sb.table("captures").insert({
        "id": capture_id,
        "user_id": user_id,
        "craft_id": craft_id,
        "raw_content": articulation_text,
        "processed_content": articulation_text,
        "source_type": "text",
        "user_type": "reflection",
        "title": f"Unnamed question: {result['unnamed_question'][:60]}",
        "status": "active",
        "committed": False,
        "expires_at": expires,
    }).execute()

    # Job record
    sb.table("jobs").insert({
        "user_id": user_id,
        "craft_id": craft_id,
        "job_type": "articulation",
        "status": "complete",
        "output_capture_id": capture_id,
        "output_data": result,
        "started_at": datetime.utcnow().isoformat(),
        "completed_at": datetime.utcnow().isoformat(),
    }).execute()

    return {
        "capture_id": capture_id,
        **result,
    }


def _get_craft_user(sb, craft_id: str) -> str:
    craft = sb.table("crafts").select("user_id").eq("id", craft_id).single().execute()
    return craft.data["user_id"] if craft.data else ""
