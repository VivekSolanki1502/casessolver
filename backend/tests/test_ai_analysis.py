from fastapi.testclient import TestClient
from backend.app.main import app

client = TestClient(app)

def test_ai_analysis_brief():
    judge_login = client.post("/api/auth/demo-login/judge")
    token = judge_login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Fetch demo case
    cases_resp = client.get("/api/cases", headers=headers)
    case_id = cases_resp.json()[0]["id"]

    # Fetch judicial brief
    brief_resp = client.get(f"/api/judicial-briefs/{case_id}", headers=headers)
    assert brief_resp.status_code == 200
    brief_data = brief_resp.json()
    assert "neutral_summary" in brief_data
    assert "determination_issues" in brief_data
    assert "confidence_caveats" in brief_data
    assert len(brief_data["determination_issues"]) > 0

def test_evidence_graph_and_readiness():
    judge_login = client.post("/api/auth/demo-login/judge")
    token = judge_login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    cases_resp = client.get("/api/cases", headers=headers)
    case_id = cases_resp.json()[0]["id"]

    # Graph
    graph_resp = client.get(f"/api/evidence-graph/{case_id}", headers=headers)
    assert graph_resp.status_code == 200
    assert len(graph_resp.json()["nodes"]) > 0
    assert len(graph_resp.json()["links"]) > 0

    # Readiness
    readiness_resp = client.get(f"/api/readiness/{case_id}", headers=headers)
    assert readiness_resp.status_code == 200
    assert "readiness_score" in readiness_resp.json()
