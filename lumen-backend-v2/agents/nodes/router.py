import re

URL_PATTERN = re.compile(r"https?://[^\s]+")


def detect_capture_type(raw_content: str) -> str:
    if URL_PATTERN.search(raw_content):
        return "url"
    return "text"
