import jwt
from unittest.mock import patch
from fastapi import FastAPI, Depends
from fastapi.testclient import TestClient
from auth import get_current_user_id

app = FastAPI()

@app.get("/test-auth")
def test_auth_endpoint(user_id: str = Depends(get_current_user_id)):
    return {"user_id": user_id}

client = TestClient(app)
TEST_USER_ID = "550e8400-e29b-41d4-a716-446655440000"
TEST_SECRET = "test-secret-key-that-is-long-enough-for-hs256"

def make_token(payload):
    return jwt.encode(payload, TEST_SECRET, algorithm="HS256")

# All tests patch DEV_USER_ID="" to disable dev mode
@patch("auth.config.DEV_USER_ID", "")
@patch("auth.config.SUPABASE_JWT_SECRET", TEST_SECRET)
def test_valid_token():
    token = make_token({"sub": TEST_USER_ID, "role": "authenticated"})
    response = client.get("/test-auth", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    assert response.json()["user_id"] == TEST_USER_ID

@patch("auth.config.DEV_USER_ID", "")
def test_missing_token():
    response = client.get("/test-auth")
    assert response.status_code == 401

@patch("auth.config.DEV_USER_ID", "")
@patch("auth.config.SUPABASE_JWT_SECRET", TEST_SECRET)
def test_invalid_token():
    response = client.get("/test-auth", headers={"Authorization": "Bearer garbage"})
    assert response.status_code == 401

@patch("auth.config.DEV_USER_ID", "")
@patch("auth.config.SUPABASE_JWT_SECRET", TEST_SECRET)
def test_missing_sub_claim():
    token = make_token({"role": "authenticated"})
    response = client.get("/test-auth", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 401

def test_dev_mode_bypasses_auth():
    with patch("auth.config.DEV_USER_ID", "dev-user-123"):
        response = client.get("/test-auth")
        assert response.status_code == 200
        assert response.json()["user_id"] == "dev-user-123"
