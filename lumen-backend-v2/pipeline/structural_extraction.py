from lib.llm import call_llm_json
from lib.embeddings import embed_text

STRUCTURAL_SYSTEM = """You are extracting the deep structural pattern from a knowledge capture.
Your job is to identify the underlying mechanism, dynamic, and abstract pattern — completely independent of the source domain.

Return JSON with exactly these fields:

- mechanism_type: The core mechanism at work (2-4 words). Examples: "constraint-driven generation", "recursive self-reference", "selective pressure", "phase transition"
- dynamic_type: How the mechanism behaves over time (one sentence). Examples: "bounded exploration producing emergent complexity", "iterative refinement converging on a fixed point"
- structural_role: What role this pattern plays in the user's thinking (2-4 words). Examples: "generative constraint", "resolution mechanism", "bridging analogy"
- abstract_pattern: A domain-agnostic description of the pattern (2-4 sentences). Describe the underlying dynamic as if explaining it to someone who has never encountered the source domain.
- analogical_domains: 3-6 other domains where this exact same structural pattern appears. Exclude the source domain entirely.

CRITICAL RULES:
- abstract_pattern MUST NOT contain ANY vocabulary specific to the source domain. If the content is about music, do not use words like "music", "melody", "harmony", "counterpoint", "rhythm", "notes", "composition". If it is about biology, do not use "cells", "genes", "organisms". Strip ALL domain-specific language.
- abstract_pattern should read like a description of a general dynamic that could apply to any domain.
- analogical_domains should be genuinely different fields — not subfields of the source domain.
- If the content is too vague or generic to extract a meaningful structural pattern, return mechanism_type as "unresolved" and keep other fields minimal."""

REQUIRED_FIELDS = ("mechanism_type", "dynamic_type", "structural_role", "abstract_pattern", "analogical_domains")
DEFAULTS = {
    "mechanism_type": "unresolved",
    "dynamic_type": "",
    "structural_role": "unclassified",
    "abstract_pattern": "",
    "analogical_domains": [],
}


def extract_structure(processed_content: str) -> dict:
    """Extract domain-agnostic structural profile from processed capture text.

    Returns dict with keys: mechanism_type, dynamic_type, structural_role,
    abstract_pattern, analogical_domains
    """
    user_prompt = (
        f"Content to analyze:\n{processed_content}\n\n"
        f'Return JSON: {{"mechanism_type": "...", "dynamic_type": "...", '
        f'"structural_role": "...", "abstract_pattern": "...", '
        f'"analogical_domains": ["...", "...", "..."]}}'
    )

    result = call_llm_json(STRUCTURAL_SYSTEM, user_prompt)

    for field in REQUIRED_FIELDS:
        if field not in result or result[field] is None:
            result[field] = DEFAULTS[field]

    return result


def build_structural_embedding_text(profile: dict) -> str:
    """Build the text string used to generate the structural embedding.

    Concatenates mechanism_type, dynamic_type, and abstract_pattern.
    """
    parts = [
        profile.get("mechanism_type", ""),
        profile.get("dynamic_type", ""),
        profile.get("abstract_pattern", ""),
    ]
    return ". ".join(p for p in parts if p)


def embed_structure(profile: dict) -> list[float]:
    """Generate structural embedding from the abstract pattern description."""
    text = build_structural_embedding_text(profile)
    if not text or text == "unresolved":
        return []
    return embed_text(text)
