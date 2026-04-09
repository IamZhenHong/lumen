from unittest.mock import patch, MagicMock, call
import pytest
from pipeline.runner import run_capture_pipeline


EXTRACTION_RESULT = {
    "title": "Constraint as Creative Liberation",
    "processed_content": "Enriched content about constraints and creativity.",
    "content_type": "reflection",
    "content_type_confidence": 0.92,
}

MOCK_EMBEDDING = [0.1] * 1536

MOCK_STRUCTURAL_PROFILE = {
    "mechanism_type": "constraint-driven generation",
    "dynamic_type": "bounded exploration producing emergent complexity",
    "structural_role": "generative constraint",
    "abstract_pattern": "A finite set of rules constrains a system's behavior.",
    "analogical_domains": ["cellular automata", "evolutionary biology"],
}

MOCK_STRUCTURAL_EMBEDDING = [0.2] * 1536


def _mock_db():
    db = MagicMock()
    db.table.return_value = db
    db.select.return_value = db
    db.insert.return_value = db
    db.update.return_value = db
    db.eq.return_value = db
    db.single.return_value = db
    db.execute.return_value = MagicMock(data=[{"id": "job-1"}])
    return db


@patch("pipeline.runner.embed_structure", return_value=MOCK_STRUCTURAL_EMBEDDING)
@patch("pipeline.runner.extract_structure", return_value=MOCK_STRUCTURAL_PROFILE)
@patch("pipeline.runner.embed_capture", return_value=MOCK_EMBEDDING)
@patch("pipeline.runner.extract_capture", return_value=EXTRACTION_RESULT)
@patch("pipeline.runner.get_supabase")
def test_pipeline_runs_extraction_then_embedding(mock_get_db, mock_extract, mock_embed, mock_struct, mock_struct_embed):
    db = _mock_db()
    mock_get_db.return_value = db

    run_capture_pipeline(
        capture_id="cap-1",
        user_id="user-1",
        craft_id="craft-1",
        raw_content="Bach's counterpoint rules",
        user_content_type=None,
        craft_context="",
    )

    mock_extract.assert_called_once_with(
        raw_content="Bach's counterpoint rules",
        craft_context="",
    )
    mock_embed.assert_called_once_with("Enriched content about constraints and creativity.")


@patch("pipeline.runner.embed_structure", return_value=MOCK_STRUCTURAL_EMBEDDING)
@patch("pipeline.runner.extract_structure", return_value=MOCK_STRUCTURAL_PROFILE)
@patch("pipeline.runner.embed_capture", return_value=MOCK_EMBEDDING)
@patch("pipeline.runner.extract_capture", return_value=EXTRACTION_RESULT)
@patch("pipeline.runner.get_supabase")
def test_pipeline_respects_user_content_type(mock_get_db, mock_extract, mock_embed, mock_struct, mock_struct_embed):
    db = _mock_db()
    mock_get_db.return_value = db

    run_capture_pipeline(
        capture_id="cap-1",
        user_id="user-1",
        craft_id="craft-1",
        raw_content="test",
        user_content_type="framework",
        craft_context="",
    )

    db.table.assert_any_call("captures")


@patch("pipeline.runner.embed_structure", return_value=MOCK_STRUCTURAL_EMBEDDING)
@patch("pipeline.runner.extract_structure", return_value=MOCK_STRUCTURAL_PROFILE)
@patch("pipeline.runner.embed_capture", side_effect=Exception("embedding API down"))
@patch("pipeline.runner.extract_capture", return_value=EXTRACTION_RESULT)
@patch("pipeline.runner.get_supabase")
def test_pipeline_handles_embedding_failure(mock_get_db, mock_extract, mock_embed, mock_struct, mock_struct_embed):
    db = _mock_db()
    mock_get_db.return_value = db

    run_capture_pipeline(
        capture_id="cap-1",
        user_id="user-1",
        craft_id="craft-1",
        raw_content="test",
        user_content_type=None,
        craft_context="",
    )

    db.table.assert_any_call("jobs")


@patch("pipeline.runner.embed_structure", return_value=MOCK_STRUCTURAL_EMBEDDING)
@patch("pipeline.runner.extract_structure", return_value=MOCK_STRUCTURAL_PROFILE)
@patch("pipeline.runner.embed_capture", return_value=MOCK_EMBEDDING)
@patch("pipeline.runner.extract_capture", return_value=EXTRACTION_RESULT)
@patch("pipeline.runner.get_supabase")
def test_pipeline_creates_concept_timeline(mock_get_db, mock_extract, mock_embed, mock_struct, mock_struct_embed):
    db = _mock_db()
    mock_get_db.return_value = db

    run_capture_pipeline(
        capture_id="cap-1",
        user_id="user-1",
        craft_id="craft-1",
        raw_content="test",
        user_content_type=None,
        craft_context="",
    )

    db.table.assert_any_call("concept_timeline")


@patch("pipeline.runner.embed_structure", return_value=MOCK_STRUCTURAL_EMBEDDING)
@patch("pipeline.runner.extract_structure", return_value=MOCK_STRUCTURAL_PROFILE)
@patch("pipeline.runner.embed_capture", return_value=MOCK_EMBEDDING)
@patch("pipeline.runner.extract_capture", return_value=EXTRACTION_RESULT)
@patch("pipeline.runner.get_supabase")
def test_pipeline_runs_structural_extraction(mock_get_db, mock_extract, mock_embed, mock_struct, mock_struct_embed):
    db = _mock_db()
    mock_get_db.return_value = db

    run_capture_pipeline(
        capture_id="cap-1",
        user_id="user-1",
        craft_id="craft-1",
        raw_content="Bach's counterpoint rules",
        user_content_type=None,
        craft_context="",
    )

    mock_struct.assert_called_once_with(
        processed_content="Enriched content about constraints and creativity.",
    )
    mock_struct_embed.assert_called_once_with(MOCK_STRUCTURAL_PROFILE)


@patch("pipeline.runner.embed_structure", return_value=MOCK_STRUCTURAL_EMBEDDING)
@patch("pipeline.runner.extract_structure", side_effect=Exception("structural LLM failed"))
@patch("pipeline.runner.embed_capture", return_value=MOCK_EMBEDDING)
@patch("pipeline.runner.extract_capture", return_value=EXTRACTION_RESULT)
@patch("pipeline.runner.get_supabase")
def test_pipeline_activates_on_structural_failure(mock_get_db, mock_extract, mock_embed, mock_struct, mock_struct_embed):
    db = _mock_db()
    mock_get_db.return_value = db

    run_capture_pipeline(
        capture_id="cap-1",
        user_id="user-1",
        craft_id="craft-1",
        raw_content="test",
        user_content_type=None,
        craft_context="",
    )

    # Should still create concept_timeline — capture goes active even on structural failure
    db.table.assert_any_call("concept_timeline")
