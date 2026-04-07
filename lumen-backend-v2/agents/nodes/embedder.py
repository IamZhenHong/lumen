from lib.embeddings import embed_text


def embed_capture(processed_content: str) -> list[float]:
    return embed_text(processed_content)
