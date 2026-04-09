from unittest.mock import patch
from pipeline.concept_extraction import extract_capture


MOCK_LLM_RESPONSE = {
    "title": "Constraint as Creative Liberation",
    "processed_content": "The tension between constraint and freedom in creative work. Constraints don't limit creativity — they channel it. Bach's counterpoint rules generated infinite variation from finite structure. The rule determines what kinds of persistence are possible, not what persists.",
    "content_type": "reflection",
    "content_type_confidence": 0.92,
}


def test_extract_capture_basic():
    with patch("pipeline.concept_extraction.call_llm_json", return_value=MOCK_LLM_RESPONSE):
        result = extract_capture(
            raw_content="Bach's counterpoint is all rules but it sounds like freedom",
            craft_context="",
        )
    assert result["title"] == "Constraint as Creative Liberation"
    assert result["content_type"] == "reflection"
    assert result["content_type_confidence"] == 0.92
    assert "constraint" in result["processed_content"].lower()


def test_extract_capture_with_craft_context():
    with patch("pipeline.concept_extraction.call_llm_json", return_value=MOCK_LLM_RESPONSE) as mock:
        extract_capture(
            raw_content="Some thought",
            craft_context="User studies generative music composition",
        )
    call_args = mock.call_args
    assert "generative music composition" in call_args[0][1]


def test_extract_capture_user_override_preserved():
    with patch("pipeline.concept_extraction.call_llm_json", return_value=MOCK_LLM_RESPONSE):
        result = extract_capture(
            raw_content="My framework for thinking about constraints",
            craft_context="",
        )
    assert result["content_type"] == "reflection"
    assert isinstance(result["content_type_confidence"], float)


def test_extract_capture_never_suggests_synthesis():
    bad_response = {**MOCK_LLM_RESPONSE, "content_type": "synthesis"}
    with patch("pipeline.concept_extraction.call_llm_json", return_value=bad_response):
        result = extract_capture(raw_content="test", craft_context="")
    assert result["content_type"] == "note"
