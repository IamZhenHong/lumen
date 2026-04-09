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
    return db


def test_create_craft(client):
    db = _mock_db()
    db.execute.return_value = MagicMock(data=[{
        "id": "craft-1",
        "user_id": "test-user-id",
        "name": "Music Production",
        "niche": None,
        "current_focus": None,
        "open_questions": [],
        "domain_context": None,
        "created_at": "2026-04-09T00:00:00Z",
        "updated_at": "2026-04-09T00:00:00Z",
    }])
    with patch("api.crafts.get_supabase", return_value=db):
        resp = client.post("/api/crafts", json={"name": "Music Production"})
    assert resp.status_code == 201
    assert resp.json()["name"] == "Music Production"


def test_list_crafts(client):
    db = _mock_db()
    db.execute.return_value = MagicMock(data=[
        {"id": "craft-1", "user_id": "test-user-id", "name": "Music", "niche": None,
         "current_focus": None, "open_questions": [], "domain_context": None,
         "created_at": "2026-04-09T00:00:00Z", "updated_at": "2026-04-09T00:00:00Z"},
    ])
    with patch("api.crafts.get_supabase", return_value=db):
        resp = client.get("/api/crafts")
    assert resp.status_code == 200
    assert len(resp.json()) == 1


def test_get_craft(client):
    db = _mock_db()
    db.execute.return_value = MagicMock(data={
        "id": "craft-1", "user_id": "test-user-id", "name": "Music", "niche": None,
        "current_focus": None, "open_questions": [], "domain_context": None,
        "created_at": "2026-04-09T00:00:00Z", "updated_at": "2026-04-09T00:00:00Z",
    })
    with patch("api.crafts.get_supabase", return_value=db):
        resp = client.get("/api/crafts/craft-1")
    assert resp.status_code == 200
    assert resp.json()["id"] == "craft-1"


def test_get_craft_not_found(client):
    db = _mock_db()
    db.execute.return_value = MagicMock(data=None)
    with patch("api.crafts.get_supabase", return_value=db):
        resp = client.get("/api/crafts/nonexistent")
    assert resp.status_code == 404
