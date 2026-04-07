from anthropic import Anthropic
from typing import Generator
import json
import config

_anthropic: Anthropic | None = None


def _get_anthropic() -> Anthropic:
    global _anthropic
    if _anthropic is None:
        _anthropic = Anthropic(api_key=config.ANTHROPIC_API_KEY)
    return _anthropic


def call_llm(system: str, user: str, max_tokens: int = 2048) -> str:
    client = _get_anthropic()
    response = client.messages.create(
        model=config.LLM_MODEL,
        max_tokens=max_tokens,
        system=system,
        messages=[{"role": "user", "content": user}],
    )
    return response.content[0].text


def call_llm_json(system: str, user: str, max_tokens: int = 2048) -> dict:
    client = _get_anthropic()
    response = client.messages.create(
        model=config.LLM_MODEL,
        max_tokens=max_tokens,
        system=system,
        messages=[{"role": "user", "content": user}],
    )
    text = response.content[0].text
    if "```json" in text:
        text = text.split("```json")[1].split("```")[0]
    elif "```" in text:
        text = text.split("```")[1].split("```")[0]
    return json.loads(text.strip())


def stream_llm(
    system: str,
    messages: list[dict],
    max_tokens: int = 4096,
) -> Generator[str, None, None]:
    client = _get_anthropic()
    with client.messages.stream(
        model=config.LLM_MODEL,
        max_tokens=max_tokens,
        system=system,
        messages=messages,
    ) as stream:
        for text in stream.text_stream:
            yield text
