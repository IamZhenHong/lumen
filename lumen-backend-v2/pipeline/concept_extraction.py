from lib.llm import call_llm_json

EXTRACTION_SYSTEM = """You are processing a knowledge capture for someone deeply focused on their craft.
Extract and return JSON with exactly these fields:

- title: descriptive title, 6-8 words, capturing the core idea
- processed_content: the content cleaned and enriched — preserve the user's voice but make key ideas explicit. If the content circles around a concept without naming it, name it. If it implies connections, make them visible. Do not add opinions or interpretations that aren't grounded in the text.
- content_type: one of "note", "reflection", "insight", "question", "reference", "framework"
- content_type_confidence: float 0.0-1.0, how confident you are in the content_type classification

Content type definitions:
- "note": raw immediate thought, unprocessed observation
- "reflection": processed personal response — the user sat with something and articulated what it means
- "insight": moment of arrival — something clicked, there is a before and after
- "question": open unresolved question the user keeps returning to
- "reference": content that exists in the world independently — articles, papers, quotes, other people's work
- "framework": conscious lens or organising principle the user has developed — explicit, articulable, reusable

Never classify as "synthesis" — that type is reserved for system-generated content only.

Rules:
- Never alter the user's meaning or inject opinions
- Make implicit ideas explicit without changing what the user said
- If the content is ambiguous between types, pick the best fit and reflect uncertainty in confidence
- Title should capture the specific idea, not be generic"""

VALID_CONTENT_TYPES = ("note", "reflection", "insight", "question", "reference", "framework")


def extract_capture(raw_content: str, craft_context: str) -> dict:
    """Extract title, processed_content, content_type from raw capture text.

    Returns dict with keys: title, processed_content, content_type, content_type_confidence
    """
    context_line = f"Craft context: {craft_context}\n\n" if craft_context else ""
    user_prompt = (
        f"{context_line}"
        f"Content to process:\n{raw_content}\n\n"
        f'Return JSON: {{"title": "...", "processed_content": "...", "content_type": "...", "content_type_confidence": 0.0}}'
    )

    result = call_llm_json(EXTRACTION_SYSTEM, user_prompt)

    # Guard: never auto-suggest synthesis
    if result.get("content_type") not in VALID_CONTENT_TYPES:
        result["content_type"] = "note"
        result["content_type_confidence"] = 0.5

    return result
