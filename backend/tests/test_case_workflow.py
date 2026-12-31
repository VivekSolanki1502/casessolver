from fastapi.testclient import TestClient
from backend.app.main import app

client = TestClient(app)

def test_create_and_fetch_case():
    # Login as plaintiff
    login_resp = client.post("/api/auth/demo-login/plaintiff")
    assert login_resp.status_code == 200
    token = login_resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Create new case
    case_payload = {
        "title": "Alpha Logistics v. Beta Freight Corp",
        "category": "Commercial Dispute",
        "description": "Dispute concerning unpaid demurrage charges",
        "defendant_name": "Beta Freight Corp",
        "defendant_email": "legal@betafreight.in",
        "defendant_phone": "+91 98765 43210"
    }
    create_resp = client.post("/api/cases", json=case_payload, headers=headers)
    assert create_resp.status_code == 200
    case_data = create_resp.json()
    assert case_data["case_number"].startswith("NF-")
    assert case_data["procedural_status"] == "Submitted"

    # Fetch case details
    case_id = case_data["id"]
    detail_resp = client.get(f"/api/cases/{case_id}", headers=headers)
    assert detail_resp.status_code == 200
    detail_data = detail_resp.json()
    assert len(detail_data["parties"]) == 2
