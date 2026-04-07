from typing import Generator
import json
import config

_openai_client = None
_anthropic_client = None


def _get_openai():
    global _openai_client
    if _openai_client is None:
        from openai import OpenAI
        _openai_client = OpenAI(api_key=config.OPENAI_API_KEY)
    return _openai_client


def _get_anthropic():
    global _anthropic_client
    if _anthropic_client is None:
        from anthropic import Anthropic
        _anthropic_client = Anthropic(api_key=config.ANTHROPIC_API_KEY)
    return _anthropic_client


def _is_openai() -> bool:
    return config.LLM_PROVIDER == "openai"


# --- OpenAI implementations ---

def _openai_call(system: str, user: str, max_tokens: int) -> str:
    client = _get_openai()
    response = client.chat.completions.create(
        model=config.OPENAI_LLM_MODEL,
        max_tokens=max_tokens,
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
    )
    return response.choices[0].message.content


def _openai_call_json(system: str, user: str, max_tokens: int) -> dict:
    client = _get_openai()
    response = client.chat.completions.create(
        model=config.OPENAI_LLM_MODEL,
        max_tokens=max_tokens,
        response_format={"type": "json_object"},
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
    )
    return json.loads(response.choices[0].message.content)


def _openai_stream(system: str, messages: list[dict], max_tokens: int) -> Generator[str, None, None]:
    client = _get_openai()
    stream = client.chat.completions.create(
        model=config.OPENAI_LLM_MODEL,
        max_tokens=max_tokens,
        messages=[{"role": "system", "content": system}] + messages,
        stream=True,
    )
    for chunk in stream:
        delta = chunk.choices[0].delta.content
        if delta:
            yield delta


# --- Anthropic implementations ---

def _anthropic_call(system: str, user: str, max_tokens: int) -> str:
    client = _get_anthropic()
    response = client.messages.create(
        model=config.ANTHROPIC_LLM_MODEL,
        max_tokens=max_tokens,
        system=system,
        messages=[{"role": "user", "content": user}],
    )
    return response.content[0].text


def _anthropic_call_json(system: str, user: str, max_tokens: int) -> dict:
    client = _get_anthropic()
    response = client.messages.create(
        model=config.ANTHROPIC_LLM_MODEL,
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


def _anthropic_stream(system: str, messages: list[dict], max_tokens: int) -> Generator[str, None, None]:
    client = _get_anthropic()
    with client.messages.stream(
        model=config.ANTHROPIC_LLM_MODEL,
        max_tokens=max_tokens,
        system=system,
        messages=messages,
    ) as stream:
        for text in stream.text_stream:
            yield text


# --- Public interface (provider-agnostic) ---

def call_llm(system: str, user: str, max_tokens: int = 2048) -> str:
    if _is_openai():
        return _openai_call(system, user, max_tokens)
    return _anthropic_call(system, user, max_tokens)


def call_llm_json(system: str, user: str, max_tokens: int = 2048) -> dict:
    if _is_openai():
        return _openai_call_json(system, user, max_tokens)
    return _anthropic_call_json(system, user, max_tokens)


def stream_llm(system: str, messages: list[dict], max_tokens: int = 4096) -> Generator[str, None, None]:
    if _is_openai():
        yield from _openai_stream(system, messages, max_tokens)
    else:
        yield from _anthropic_stream(system, messages, max_tokens)
