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
    db.insert.return_value = db
    db.update.return_value = db
    db.eq.return_value = db
    db.single.return_value = db
    db.order.return_value = db
    db.limit.return_value = db
    db.in_.return_value = db
    return db


SAMPLE_CAPTURE = {
    "id": "cap-1",
    "user_id": "test-user-id",
    "craft_id": "craft-1",
    "raw_content": "Bach counterpoint is rules generating freedom",
    "processed_content": None,
    "title": None,
    "source_url": None,
    "source_type": "user",
    "content_type": "note",
    "content_type_confidence": None,
    "committed": True,
    "expires_at": None,
    "embedding": None,
    "status": "staged",
    "engagement_score": 0.5,
    "access_count": 0,
    "last_accessed_at": None,
    "created_at": "2026-04-09T00:00:00Z",
    "updated_at": "2026-04-09T00:00:00Z",
}


def test_create_capture(client):
    db = _mock_db()
    db.execute.return_value = MagicMock(data=[SAMPLE_CAPTURE])
    with patch("api.captures.get_supabase", return_value=db), \
         patch("api.captures.run_capture_pipeline"):
        resp = client.post("/api/captures", json={
            "raw_content": "Bach counterpoint is rules generating freedom",
            "craft_id": "craft-1",
        })
    assert resp.status_code == 201
    assert resp.json()["id"] == "cap-1"
    assert resp.json()["status"] == "staged"


def test_create_capture_with_content_type(client):
    db = _mock_db()
    db.execute.return_value = MagicMock(data=[{**SAMPLE_CAPTURE, "content_type": "framework"}])
    with patch("api.captures.get_supabase", return_value=db), \
         patch("api.captures.run_capture_pipeline"):
        resp = client.post("/api/captures", json={
            "raw_content": "My framework for constraints",
            "craft_id": "craft-1",
            "content_type": "framework",
        })
    assert resp.status_code == 201


def test_list_captures(client):
    db = _mock_db()
    db.execute.return_value = MagicMock(data=[SAMPLE_CAPTURE])
    with patch("api.captures.get_supabase", return_value=db):
        resp = client.get("/api/captures?craft_id=craft-1")
    assert resp.status_code == 200
    assert len(resp.json()) == 1


def test_list_captures_requires_craft_id(client):
    resp = client.get("/api/captures")
    assert resp.status_code == 422


def test_get_capture(client):
    db = _mock_db()
    db.execute.return_value = MagicMock(data=SAMPLE_CAPTURE)
    with patch("api.captures.get_supabase", return_value=db):
        resp = client.get("/api/captures/cap-1")
    assert resp.status_code == 200
    assert resp.json()["id"] == "cap-1"


def test_get_capture_not_found(client):
    db = _mock_db()
    db.execute.return_value = MagicMock(data=None)
    with patch("api.captures.get_supabase", return_value=db):
        resp = client.get("/api/captures/nonexistent")
    assert resp.status_code == 404


def test_patch_capture_content_type(client):
    db = _mock_db()
    db.execute.return_value = MagicMock(data=[{**SAMPLE_CAPTURE, "content_type": "insight", "content_type_confidence": 1.0}])
    with patch("api.captures.get_supabase", return_value=db):
        resp = client.patch("/api/captures/cap-1", json={"content_type": "insight"})
    assert resp.status_code == 200
