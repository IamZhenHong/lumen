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
