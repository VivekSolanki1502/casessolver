from fastapi.testclient import TestClient
from backend.app.main import app

client = TestClient(app)

def test_evidence_workflow():
    login_resp = client.post("/api/auth/demo-login/plaintiff")
    token = login_resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Fetch existing demo case
    cases_resp = client.get("/api/cases", headers=headers)
    case_id = cases_resp.json()[0]["id"]

    # Submit evidence
    ev_payload = {
        "case_id": case_id,
        "party_type": "plaintiff",
        "title": "Bank Transfer Transaction Slip",
        "description": "Proof of RTGS payment of milestone fee",
        "category": "Electronic",
        "status": "formally_submitted"
    }
    submit_resp = client.post("/api/evidence", json=ev_payload, headers=headers)
    assert submit_resp.status_code == 200
    ev_data = submit_resp.json()
    assert ev_data["party_type"] == "plaintiff"
    assert ev_data["hash_verified"] is True
    assert "Exhibit P-" in ev_data["evidence_tag"]
