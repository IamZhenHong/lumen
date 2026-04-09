from unittest.mock import patch, MagicMock
import pytest
from fastapi.testclient import TestClient
from main import app
from auth import get_current_user_id


@pytest.fixture
def client():
    app.dependency_overrides[get_current_user_id] = lambda: "test-user-id"
    yield TestClient(app)
    app.dependency_overrides.clear()


def _mock_db():
    db = MagicMock()
    db.table.return_value = db
    db.select.return_value = db
    db.eq.return_value = db
    db.order.return_value = db
    db.limit.return_value = db
    db.is_.return_value = db
    db.insert.return_value = db
    db.update.return_value = db
    return db


SAMPLE_JOBS = [
    {
        "id": "job-1",
        "user_id": "test-user-id",
        "craft_id": "craft-1",
        "job_type": "concept_extraction",
        "status": "complete",
        "input_capture_ids": ["cap-1"],
        "output_capture_id": None,
        "error_message": None,
        "started_at": "2026-04-09T00:00:00Z",
        "completed_at": "2026-04-09T00:00:01Z",
        "created_at": "2026-04-09T00:00:00Z",
    },
]


def test_list_jobs(client):
    db = _mock_db()
    db.execute.return_value = MagicMock(data=SAMPLE_JOBS)
    with patch("api.jobs.get_supabase", return_value=db):
        resp = client.get("/api/jobs?craft_id=craft-1")
    assert resp.status_code == 200
    assert len(resp.json()) == 1
    assert resp.json()[0]["job_type"] == "concept_extraction"


def test_list_jobs_filter_by_status(client):
    db = _mock_db()
    db.execute.return_value = MagicMock(data=[])
    with patch("api.jobs.get_supabase", return_value=db):
        resp = client.get("/api/jobs?craft_id=craft-1&status=failed")
    assert resp.status_code == 200
    assert len(resp.json()) == 0


SAMPLE_CAPTURE_FOR_BACKFILL = {
    "id": "cap-1",
    "processed_content": "Enriched content about constraints.",
    "craft_id": "craft-1",
}


def test_backfill_structural(client):
    db = _mock_db()
    db.execute.return_value = MagicMock(data=[SAMPLE_CAPTURE_FOR_BACKFILL])
    with patch("api.jobs.get_supabase", return_value=db), \
         patch("api.jobs.extract_structure", return_value={
             "mechanism_type": "test",
             "dynamic_type": "test",
             "structural_role": "test",
             "abstract_pattern": "test pattern",
             "analogical_domains": ["domain1"],
         }), \
         patch("api.jobs.embed_structure", return_value=[0.1] * 1536):
        resp = client.post("/api/jobs/backfill-structural?craft_id=craft-1")
    assert resp.status_code == 200
    assert resp.json()["processed"] >= 0


def test_backfill_structural_requires_craft_id(client):
    resp = client.post("/api/jobs/backfill-structural")
    assert resp.status_code == 422
