"""THE ILLUMINATING ENCOUNTER — External discovery.

Reaches outside the user's knowledge base and brings back something from the
world that lands precisely where their thinking currently lives. A formal concept
that names an intuition. A finding from an adjacent domain that rhymes structurally.
"""
import uuid
from datetime import datetime, timedelta

import numpy as np

from lib.clients import get_supabase
from lib.embeddings import embed_text, embed_texts
from lib.llm import call_llm_json


# Curated foundational concepts across domains relevant to knowledge work
FOUNDATIONAL_CONCEPTS = [
    {"name": "Adjacent Possible (Stuart Kauffman)", "domain": "complexity theory",
     "description": "At any moment, the set of things that can be created next is constrained by what already exists. Innovation happens at the boundary of the adjacent possible."},
    {"name": "Einstellung Effect", "domain": "cognitive psychology",
     "description": "The tendency to apply a familiar solution to a problem even when a better solution exists. Expertise creates blindness to novel approaches."},
    {"name": "Mimetic Theory (René Girard)", "domain": "philosophy",
     "description": "Desire is not intrinsic — we want things because others want them. Competition escalates when rivals become more similar, not more different."},
    {"name": "Stigmergy", "domain": "systems biology",
     "description": "Indirect coordination where the trace left by an action in a medium stimulates subsequent actions. The work itself becomes the communication channel."},
    {"name": "Overton Window", "domain": "political science",
     "description": "The range of policies or ideas considered acceptable shifts over time. What was radical becomes mainstream through graduated exposure."},
    {"name": "Dunbar's Number", "domain": "evolutionary psychology",
     "description": "Cognitive limit to the number of stable social relationships (~150). Beyond this, institutions and hierarchies emerge as coordination mechanisms."},
    {"name": "Goodhart's Law", "domain": "economics",
     "description": "When a measure becomes a target, it ceases to be a good measure. Optimizing for proxies corrupts the underlying thing being measured."},
    {"name": "Satisficing (Herbert Simon)", "domain": "behavioral economics",
     "description": "Decision-making by seeking a 'good enough' solution rather than an optimal one. Bounded rationality recognizes that optimization is often impossible."},
    {"name": "Chesterton's Fence", "domain": "philosophy",
     "description": "Do not remove a fence until you understand why it was put there. Existing systems encode knowledge that may not be immediately visible."},
    {"name": "Schelling Points", "domain": "game theory",
     "description": "In the absence of communication, people converge on solutions that seem natural, special, or relevant. Coordination happens through shared context."},
    {"name": "Curse of Knowledge", "domain": "cognitive psychology",
     "description": "Once you know something, you cannot easily imagine not knowing it. This makes experts systematically bad at explaining to novices."},
    {"name": "Jevons Paradox", "domain": "economics",
     "description": "Increasing efficiency in resource use often leads to increased total consumption, not decreased. Making something cheaper makes people use more of it."},
    {"name": "Desire Paths", "domain": "urban planning",
     "description": "The paths worn by actual use rather than planned design. Users reveal optimal design through their behavior, not their stated preferences."},
    {"name": "Legibility (James Scott)", "domain": "political science",
     "description": "States and organizations make complex systems 'legible' through simplification. This simplification destroys local knowledge and creates fragility."},
    {"name": "Metcalfe's Law", "domain": "network theory",
     "description": "The value of a network is proportional to the square of its users. But this applies to connections, not to individual value."},
    {"name": "Boundary Objects (Susan Leigh Star)", "domain": "sociology of science",
     "description": "Objects flexible enough to be interpreted differently across communities while robust enough to maintain identity. They enable collaboration without consensus."},
    {"name": "Negative Space", "domain": "art/design",
     "description": "The space around and between subjects. What is absent defines what is present. Constraints and limitations shape the creative output."},
    {"name": "Wittgenstein's Ladder", "domain": "philosophy",
     "description": "A framework you must use to reach understanding, then throw away once you've arrived. The tool that gets you there is not the truth itself."},
    {"name": "Red Queen Effect", "domain": "evolutionary biology",
     "description": "In a competitive ecosystem, you must keep running (innovating) just to stay in place. Competitive advantage is always temporary."},
    {"name": "Gall's Law", "domain": "systems theory",
     "description": "A complex system that works evolved from a simple system that worked. Complex systems designed from scratch never work."},
    {"name": "Focusing Illusion (Daniel Kahneman)", "domain": "behavioral economics",
     "description": "Nothing in life is as important as you think it is while you are thinking about it. Attention distorts perceived importance."},
    {"name": "Weak Ties (Mark Granovetter)", "domain": "sociology",
     "description": "Novel information and opportunities come from weak ties, not strong ones. Your close network knows what you know."},
    {"name": "Epistemic Humility", "domain": "epistemology",
     "description": "Recognizing the limits of your own knowledge. The more you know, the more you realize what you don't know. Expertise includes knowing boundaries."},
    {"name": "Lindy Effect", "domain": "probability theory",
     "description": "The longer a non-perishable thing has survived, the longer it is expected to survive. Old ideas that persist have passed more tests."},
    {"name": "Campbell's Law", "domain": "social science",
     "description": "The more a quantitative indicator is used for decision-making, the more corruption pressures it is subject to. Closely related to Goodhart's Law."},
    {"name": "Emergent Strategy (adrienne maree brown)", "domain": "organizational theory",
     "description": "Strategy that emerges from intentional adaptation rather than top-down planning. Small actions create patterns that become strategy."},
    {"name": "Convexity (Nassim Taleb)", "domain": "risk theory",
     "description": "Positioning to gain more from upside than you lose from downside. Optionality is more valuable than prediction."},
    {"name": "Affordance (James Gibson)", "domain": "ecological psychology",
     "description": "The possibilities for action that an environment or object offers to an agent. Design is about making affordances visible."},
    {"name": "Premature Optimization", "domain": "computer science",
     "description": "Optimizing before understanding the problem leads to local maxima. Explore before exploit."},
    {"name": "Cognitive Load Theory (John Sweller)", "domain": "educational psychology",
     "description": "Working memory is severely limited. Effective learning requires managing intrinsic, extraneous, and germane cognitive load."},
    {"name": "Obliquity (John Kay)", "domain": "economics/philosophy",
     "description": "Complex goals are often best achieved indirectly. Companies that focus on purpose outperform those that focus directly on profit."},
    {"name": "OODA Loop (John Boyd)", "domain": "military strategy",
     "description": "Observe-Orient-Decide-Act. Speed of cycling through this loop matters more than the quality of any single decision."},
    {"name": "Ensoulment (Christopher Alexander)", "domain": "architecture/design",
     "description": "The quality that makes a thing feel alive. Not aesthetic beauty but structural wholeness that creates emotional resonance."},
    {"name": "Epistemic Closure", "domain": "philosophy",
     "description": "If you know P, and you know P implies Q, then you know Q. But in practice, we don't follow all implications — we have bounded reasoning."},
    {"name": "Streetlight Effect", "domain": "cognitive psychology",
     "description": "Searching where it is easiest to look rather than where the answer is most likely to be. Methodology constraints shape what we discover."},
    {"name": "Technology Adoption Lifecycle", "domain": "innovation theory",
     "description": "Different groups adopt at different times for different reasons. The chasm between early adopters and early majority is a change in decision criteria, not just speed."},
    {"name": "Counterfactual Thinking", "domain": "cognitive science",
     "description": "Imagining alternative scenarios to what actually happened. 'What if' reasoning is essential for learning from experience and planning."},
    {"name": "Double-Loop Learning (Chris Argyris)", "domain": "organizational learning",
     "description": "Single-loop: fix the error. Double-loop: question the assumptions that led to the error. Most organizations only do single-loop."},
    {"name": "Kairos vs Chronos", "domain": "philosophy",
     "description": "Chronos is sequential time. Kairos is the right or opportune moment. Timing in strategy is about kairos, not chronos."},
    {"name": "Constructive Developmental Theory (Robert Kegan)", "domain": "adult development",
     "description": "Adults develop through qualitatively different stages of meaning-making complexity. What was subject becomes object at each transition."},
]

# Module-level cache for concept embeddings
_concept_embeddings_cache: list[list[float]] | None = None


def _get_concept_embeddings() -> list[list[float]]:
    """Get or compute embeddings for foundational concepts."""
    global _concept_embeddings_cache
    if _concept_embeddings_cache is None:
        texts = [f"{c['name']}: {c['description']}" for c in FOUNDATIONAL_CONCEPTS]
        _concept_embeddings_cache = embed_texts(texts)
    return _concept_embeddings_cache


def _build_current_thinking_vector(craft_id: str) -> list[float] | None:
    """Build a 'current thinking vector' from current focus + recent captures."""
    sb = get_supabase()

    craft = sb.table("crafts").select("*").eq("id", craft_id).single().execute()
    if not craft.data:
        return None
    craft_data = craft.data

    # Get recent captures (last 7 days)
    cutoff = (datetime.utcnow() - timedelta(days=7)).isoformat()
    recent = (
        sb.table("captures")
        .select("processed_content, raw_content, title")
        .eq("craft_id", craft_id)
        .eq("status", "active")
        .gte("created_at", cutoff)
        .order("created_at", desc=True)
        .limit(10)
        .execute()
    )

    # Combine current focus + recent captures into a single text
    parts = []
    if craft_data.get("current_focus"):
        parts.append(f"Current focus: {craft_data['current_focus']}")
    for cap in recent.data or []:
        content = cap.get("processed_content") or cap.get("raw_content", "")
        parts.append(content[:200])

    if not parts:
        return None

    combined_text = "\n".join(parts)
    return embed_text(combined_text)


def find_encounter_semantic_library(craft_id: str) -> dict | None:
    """Approach B: Find illuminating concepts from the curated semantic library."""
    sb = get_supabase()

    # Build current thinking vector
    thinking_vector = _build_current_thinking_vector(craft_id)
    if not thinking_vector:
        return None

    # Get craft data
    craft = sb.table("crafts").select("*").eq("id", craft_id).single().execute()
    if not craft.data:
        return None
    craft_data = craft.data

    # Get recent captures for context
    cutoff = (datetime.utcnow() - timedelta(days=7)).isoformat()
    recent = (
        sb.table("captures")
        .select("title, processed_content, raw_content")
        .eq("craft_id", craft_id)
        .eq("status", "active")
        .gte("created_at", cutoff)
        .order("created_at", desc=True)
        .limit(5)
        .execute()
    )

    recent_summary = ""
    for cap in recent.data or []:
        content = cap.get("processed_content") or cap.get("raw_content", "")
        recent_summary += f"- {cap.get('title', 'Untitled')}: {content[:150]}\n"

    # Compute similarities against foundational concepts
    concept_embeddings = _get_concept_embeddings()
    thinking_vec = np.array(thinking_vector)
    thinking_norm = np.linalg.norm(thinking_vec)
    if thinking_norm == 0:
        return None
    thinking_vec = thinking_vec / thinking_norm

    similarities = []
    for i, emb in enumerate(concept_embeddings):
        emb_arr = np.array(emb)
        emb_norm = np.linalg.norm(emb_arr)
        if emb_norm == 0:
            continue
        emb_arr = emb_arr / emb_norm
        sim = float(np.dot(thinking_vec, emb_arr))
        similarities.append((i, sim))

    similarities.sort(key=lambda x: x[1], reverse=True)
    top_3 = similarities[:3]

    # Have Claude evaluate which is most illuminating
    candidates_text = ""
    for rank, (idx, sim) in enumerate(top_3, 1):
        c = FOUNDATIONAL_CONCEPTS[idx]
        candidates_text += (
            f"\n{rank}. {c['name']} ({c['domain']})"
            f"\n   {c['description']}"
            f"\n   Similarity: {sim:.3f}\n"
        )

    system = (
        "You are finding something from outside the user's existing knowledge "
        "that will land exactly where their thinking currently is.\n\n"
        f"Current focus: {craft_data.get('current_focus', 'Not specified')}\n"
        f"What they have been thinking about recently:\n{recent_summary}"
    )

    user = f"""Candidate external concepts:
{candidates_text}

For EACH candidate, evaluate:
Would this genuinely illuminate something the user has been holding without full vocabulary?
Is this non-obvious given what they have already captured?
Would a thoughtful mentor who knew their work choose this to share with them right now?

Score each 0-10. Pick the best one. If the best is below 7: reject all.

Return JSON:
{{"score": 0-10, "accept": true/false, "concept_index": 1-3, "framing": "one sentence if accepted"}}"""

    result = call_llm_json(system, user)

    if not result or not result.get("accept"):
        return None

    idx_in_top3 = result.get("concept_index", 1) - 1
    if idx_in_top3 < 0 or idx_in_top3 >= len(top_3):
        idx_in_top3 = 0

    concept_idx = top_3[idx_in_top3][0]
    concept = FOUNDATIONAL_CONCEPTS[concept_idx]

    return {
        "concept": concept,
        "score": result["score"],
        "framing": result.get("framing", ""),
        "approach": "semantic_library",
    }


def find_encounter(craft_id: str) -> dict | None:
    """Find an illuminating encounter using the semantic library approach.

    Returns the encounter card or None.
    """
    sb = get_supabase()

    craft = sb.table("crafts").select("*").eq("id", craft_id).single().execute()
    if not craft.data:
        return None
    craft_data = craft.data

    # Run semantic library approach
    result = find_encounter_semantic_library(craft_id)

    if not result:
        return None

    # Store as a capture card
    concept = result["concept"]
    encounter_text = (
        f"{concept['name']}\n\n"
        f"{concept['description']}\n\n"
        f"Why this lands now: {result['framing']}"
    )

    expires = (datetime.utcnow() + timedelta(days=30)).isoformat()
    capture_id = str(uuid.uuid4())
    user_id = craft_data.get("user_id") or _get_craft_user(sb, craft_id)

    sb.table("captures").insert({
        "id": capture_id,
        "user_id": user_id,
        "craft_id": craft_id,
        "raw_content": encounter_text,
        "processed_content": encounter_text,
        "source_type": "text",
        "user_type": "inspiration",
        "title": f"Encounter: {concept['name']}",
        "status": "active",
        "committed": False,
        "expires_at": expires,
    }).execute()

    # Job record
    sb.table("jobs").insert({
        "user_id": user_id,
        "craft_id": craft_id,
        "job_type": "illuminating_encounter",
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
