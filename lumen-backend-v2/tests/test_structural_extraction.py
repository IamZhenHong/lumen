from unittest.mock import patch
from pipeline.structural_extraction import extract_structure, build_structural_embedding_text


MOCK_LLM_RESPONSE = {
    "mechanism_type": "constraint-driven generation",
    "dynamic_type": "bounded exploration producing emergent complexity",
    "structural_role": "generative constraint",
    "abstract_pattern": "A finite set of rules constrains a system's behavior, but the constraint space is rich enough that the system generates unbounded variation. The rules determine what kinds of outcomes are possible, not which specific outcomes occur.",
    "analogical_domains": ["cellular automata", "evolutionary biology", "formal grammars", "crystallography"],
}


def test_extract_structure_basic():
    with patch("pipeline.structural_extraction.call_llm_json", return_value=MOCK_LLM_RESPONSE):
        result = extract_structure(
            processed_content="Bach's counterpoint rules generated infinite variation from finite structure.",
        )
    assert result["mechanism_type"] == "constraint-driven generation"
    assert result["structural_role"] == "generative constraint"
    assert isinstance(result["analogical_domains"], list)
    assert len(result["analogical_domains"]) >= 3


def test_extract_structure_validates_required_fields():
    incomplete = {"mechanism_type": "test", "dynamic_type": "test"}
    with patch("pipeline.structural_extraction.call_llm_json", return_value=incomplete):
        result = extract_structure(processed_content="some content")
    assert "structural_role" in result
    assert "abstract_pattern" in result
    assert "analogical_domains" in result


def test_extract_structure_cleans_empty_analogical_domains():
    response = {**MOCK_LLM_RESPONSE, "analogical_domains": []}
    with patch("pipeline.structural_extraction.call_llm_json", return_value=response):
        result = extract_structure(processed_content="some content")
    assert result["analogical_domains"] == []


def test_build_structural_embedding_text():
    text = build_structural_embedding_text(MOCK_LLM_RESPONSE)
    assert text.startswith("constraint-driven generation.")
    assert "bounded exploration" in text
    assert "finite set of rules" in text
    assert "Bach" not in text
    assert "counterpoint" not in text


def test_build_structural_embedding_text_handles_missing_fields():
    partial = {"mechanism_type": "recursion", "dynamic_type": "", "abstract_pattern": ""}
    text = build_structural_embedding_text(partial)
    assert text.startswith("recursion")
