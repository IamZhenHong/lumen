import json
from lib.clients import get_openai
from lib.config import LLM_MODEL


def call_llm(system: str, user: str, max_tokens: int = 2048) -> str:
    """Call OpenAI and return the text response."""
    client = get_openai()
    response = client.chat.completions.create(
        model=LLM_MODEL,
        max_tokens=max_tokens,
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
    )
    return response.choices[0].message.content


def call_llm_json(system: str, user: str, max_tokens: int = 2048) -> dict:
    """Call OpenAI and parse the response as JSON."""
    client = get_openai()
    response = client.chat.completions.create(
        model=LLM_MODEL,
        max_tokens=max_tokens,
        response_format={"type": "json_object"},
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
    )
    return json.loads(response.choices[0].message.content)


def stream_llm(system: str, messages: list[dict], max_tokens: int = 4096):
    """Stream OpenAI response, yielding text deltas."""
    client = get_openai()
    stream = client.chat.completions.create(
        model=LLM_MODEL,
        max_tokens=max_tokens,
        messages=[{"role": "system", "content": system}] + messages,
        stream=True,
    )
    for chunk in stream:
        delta = chunk.choices[0].delta
        if delta.content:
            yield delta.content
