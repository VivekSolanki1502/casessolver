from fastapi.testclient import TestClient
from backend.app.main import app

client = TestClient(app)

def test_idor_protection():
    # 1. Create a private case as plaintiff
    plaintiff_login = client.post("/api/auth/demo-login/plaintiff")
    token_p = plaintiff_login.json()["access_token"]
    
    create_resp = client.post("/api/cases", json={
        "title": "Private Confidential Dispute",
        "category": "Commercial Dispute",
        "defendant_name": "Third Party Corp",
        "defendant_email": "party3@example.com"
    }, headers={"Authorization": f"Bearer {token_p}"})
    assert create_resp.status_code == 200
    private_case_id = create_resp.json()["id"]

    # 2. Register an unrelated user
    reg_resp = client.post("/api/auth/register", json={
        "email": "unrelated.user@external.com",
        "password": "Password123!",
        "full_name": "Unrelated Stranger",
        "role": "defendant"
    })
    
    # 3. Login as unrelated user
    login_unrelated = client.post("/api/auth/login", json={
        "email": "unrelated.user@external.com",
        "password": "Password123!"
    })
    token_unrelated = login_unrelated.json()["access_token"]

    # 4. Attempt to access private case by guessing/using ID
    unauth_resp = client.get(
        f"/api/cases/{private_case_id}",
        headers={"Authorization": f"Bearer {token_unrelated}"}
    )
    # Must be 403 Forbidden
    assert unauth_resp.status_code == 403
    assert "Access Denied" in unauth_resp.json()["detail"]
