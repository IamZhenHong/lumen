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
    db.neq.return_value = db
    db.in_.return_value = db
    db.order.return_value = db
    db.limit.return_value = db
    db.lt.return_value = db
    return db


SAMPLE_CAPTURES = [
    {
        "id": "cap-1",
        "title": "Constraint as Freedom",
        "raw_content": "Bach counterpoint...",
        "processed_content": "Enriched content about Bach...",
        "content_type": "reflection",
        "content_type_confidence": 0.92,
        "source_type": "user",
        "committed": True,
        "status": "active",
        "engagement_score": 0.5,
        "created_at": "2026-04-09T12:00:00Z",
    },
    {
        "id": "cap-2",
        "title": "Rule 110 Universality",
        "raw_content": "Rule 110...",
        "processed_content": "Enriched content about Rule 110...",
        "content_type": "note",
        "content_type_confidence": 0.78,
        "source_type": "user",
        "committed": True,
        "status": "active",
        "engagement_score": 0.5,
        "created_at": "2026-04-09T11:00:00Z",
    },
]


def test_feed_returns_captures(client):
    db = _mock_db()
    db.execute.return_value = MagicMock(data=SAMPLE_CAPTURES)
    with patch("api.feed.get_supabase", return_value=db):
        resp = client.get("/api/feed?craft_id=craft-1")
    assert resp.status_code == 200
    body = resp.json()
    assert len(body["items"]) == 2
    assert body["items"][0]["id"] == "cap-1"


def test_feed_requires_craft_id(client):
    resp = client.get("/api/feed")
    assert resp.status_code == 422


def test_feed_pagination(client):
    db = _mock_db()
    twenty_captures = [SAMPLE_CAPTURES[0]] * 20
    db.execute.return_value = MagicMock(data=twenty_captures)
    with patch("api.feed.get_supabase", return_value=db):
        resp = client.get("/api/feed?craft_id=craft-1&limit=20")
    body = resp.json()
    assert body["has_more"] is True
    assert body["next_cursor"] is not None


def test_feed_empty(client):
    db = _mock_db()
    db.execute.return_value = MagicMock(data=[])
    with patch("api.feed.get_supabase", return_value=db):
        resp = client.get("/api/feed?craft_id=craft-1")
    body = resp.json()
    assert len(body["items"]) == 0
    assert body["has_more"] is False
