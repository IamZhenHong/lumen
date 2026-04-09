from lib.embeddings import embed_text


def embed_capture(processed_content: str) -> list[float]:
    """Generate semantic embedding from processed (not raw) content."""
    return embed_text(processed_content)
