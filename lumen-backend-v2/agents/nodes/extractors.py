import re
import httpx
from lib.llm import call_llm_json

EXTRACT_SYSTEM = """You are processing a knowledge capture for someone deeply focused on their craft.
Extract and return JSON with these fields:
- title: short descriptive title (5-10 words)
- category: one of "note", "reference", "reflection"
- processed_content: the content cleaned up, preserving the user's voice. Minimal transformation.

Rules:
- Never alter the user's meaning or inject your opinions
- "note" = raw thought or observation
- "reference" = external information, article summary, quote
- "reflection" = deeper thinking about their work, meta-cognition"""

URL_EXTRACT_SYSTEM = """You are processing a URL capture. You have been given the extracted text content from a web page.
Extract and return JSON with:
- title: the article/page title
- category: "reference"
- processed_content: a concise summary preserving key ideas (200-400 words)
- domain: the topic domain of this content"""


def extract_text(raw_content: str, craft_context: str) -> dict:
    user_prompt = f"Craft context: {craft_context}\n\nContent to process:\n{raw_content}\n\nReturn JSON: {{\"title\": \"...\", \"category\": \"note|reference|reflection\", \"processed_content\": \"...\"}}"
    return call_llm_json(EXTRACT_SYSTEM, user_prompt)


def extract_url(raw_content: str, craft_context: str) -> dict:
    url_match = re.search(r"https?://[^\s]+", raw_content)
    if not url_match:
        return extract_text(raw_content, craft_context)

    url = url_match.group()
    try:
        response = httpx.get(url, follow_redirects=True, timeout=15)
        response.raise_for_status()
        page_content = response.text[:10000]
    except (httpx.HTTPError, httpx.TimeoutException):
        return extract_text(raw_content, craft_context)

    try:
        from trafilatura import extract as trafilatura_extract
        extracted = trafilatura_extract(page_content)
        if extracted:
            page_content = extracted
    except ImportError:
        pass

    user_prompt = f"Craft context: {craft_context}\n\nURL: {url}\nPage content:\n{page_content[:8000]}\n\nReturn JSON: {{\"title\": \"...\", \"category\": \"reference\", \"processed_content\": \"...\", \"domain\": \"...\"}}"
    result = call_llm_json(URL_EXTRACT_SYSTEM, user_prompt)
    result["source"] = url
    return result
