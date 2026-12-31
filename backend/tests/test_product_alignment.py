import asyncio

from backend.app.ai.agent_orchestrator import AGENT_NAMES, BRIEF_KEYS, SevenAgentOrchestrator
from backend.app.ai.gemini_client import AIResponse, gemini_client


def _login(client, role):
    response = client.post(f"/api/auth/demo-login/{role}")
    assert response.status_code == 200
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def _case_id(client, headers):
    response = client.get("/api/cases", headers=headers)
    assert response.status_code == 200
    return response.json()[0]["id"]


def test_seven_agents_coordinate_and_only_return_linked_partial_citations(monkeypatch):
    monkeypatch.setattr(gemini_client, "is_configured", lambda: True)
    calls = []
    authority = {
        "title": "Patil Automation Pvt. Ltd. v. Rakheja Engineers Pvt. Ltd.",
        "citation": "(2022) 10 SCC 1",
    }
    qa_citations = [[
        authority,
        {"title": "Invented authority", "citation": "Invented v. Fake (2099) 1 SCC 1"},
    ]]

    async def fake_generate_structured_json(prompt, required_keys=None, system_instruction=None):
        calls.append(required_keys)
        if "case_summary" in required_keys:
            output = {
                "case_summary": "Recorded facts only.",
                "plaintiff_position": "Not established.",
                "defendant_position": "Not established.",
                "material_facts": [],
                "missing_facts": [],
            }
        elif "research_questions" in required_keys:
            output = {"research_questions": [], "candidate_sources": [authority]}
        elif "applicability_issues" in required_keys:
            output = {
                "applicability_issues": [{
                    "issue": "Check relevance against the record.",
                    "source_citations": [
                        authority,
                        {"title": "Invented authority", "citation": "Invented v. Fake (2099) 1 SCC 1"},
                    ],
                    "verification_status": "Verified",
                }],
                "missing_authority": [],
            }
        elif "counterarguments" in required_keys and "neutral_summary" not in required_keys:
            output = {"counterarguments": [], "unresolved_disputes": []}
        elif "verification_limitations" in required_keys:
            output = {"candidate_sources": [authority], "verification_limitations": []}
        elif "referenced_evidence_ids" in required_keys:
            output = {
                "referenced_evidence_ids": [],
                "referenced_document_ids": [],
                "referenced_legal_source_citations": [],
                "timeline_observations": [],
                "potential_reassessment": [],
            }
        else:
            output = {key: [] for key in BRIEF_KEYS}
            output.update({
                "neutral_summary": "Record-linked summary.",
                "citations": qa_citations[0],
                "confidence_caveats": {"caveats": []},
                "qa_notes": [],
            })
        return AIResponse(status="success", parsed_json=output, model="test-model")

    monkeypatch.setattr(gemini_client, "generate_structured_json", fake_generate_structured_json)
    result = asyncio.run(SevenAgentOrchestrator().analyze_case({}, [], []))

    assert len(calls) == 7
    assert calls[0][0] == "case_summary"
    assert calls[1][0] == "research_questions"
    assert calls[-1][0] == "neutral_summary"
    assert [agent["status"] for agent in result["workflow"]["agents"]] == ["success"] * 7
    assert [agent["name"] for agent in result["workflow"]["agents"]] == AGENT_NAMES
    assert len(result["brief"]["citations"]) == 1
    citation = result["brief"]["citations"][0]
    assert citation["source_url"].startswith("https://")
    assert citation["verification_status"] == "Partially verified"
    assert citation["is_verified"] is False
    applicability_issue = result["workflow"]["agents"][2]["findings"]["applicability_issues"][0]
    assert applicability_issue["verification_status"] == "Partially verified"
    assert len(applicability_issue["source_citations"]) == 1

    qa_citations[0] = None
    malformed = asyncio.run(SevenAgentOrchestrator().analyze_case({}, [], []))
    assert malformed["brief"] is None
    assert malformed["workflow"]["agents"][-1]["status"] == "invalid_response"


def test_judicial_review_is_judge_only_and_final_judgment_is_separate(client):
    judge_headers = _login(client, "judge")
    case_id = _case_id(client, judge_headers)
    brief = client.get(f"/api/judicial-briefs/{case_id}", headers=judge_headers)
    assert brief.status_code == 200

    review_payload = {
        "decision": "accept",
        "reviewed_case": True,
        "reviewed_evidence": True,
        "reviewed_both_arguments": True,
        "reviewed_legal_sources": True,
    }
    admin_headers = _login(client, "admin")
    assert client.post(
        f"/api/judicial-briefs/{case_id}/review",
        json=review_payload,
        headers=admin_headers,
    ).status_code == 403

    order_payload = {
        "case_id": case_id,
        "order_type": "final_judgment",
        "order_title": "Final judgment",
        "order_body": "Decision independently authored by the presiding judge.",
        "sign_and_record": True,
    }
    assert client.post("/api/judicial-orders", json=order_payload, headers=judge_headers).status_code == 409

    incomplete_review = {**review_payload, "reviewed_both_arguments": False}
    assert client.post(
        f"/api/judicial-briefs/{case_id}/review",
        json=incomplete_review,
        headers=judge_headers,
    ).status_code == 422
    reviewed = client.post(
        f"/api/judicial-briefs/{case_id}/review",
        json=review_payload,
        headers=judge_headers,
    )
    assert reviewed.status_code == 200
    recorded = client.post("/api/judicial-orders", json=order_payload, headers=judge_headers)
    assert recorded.status_code == 200
    assert recorded.json()["status"] == "recorded"
    assert recorded.json()["judge_id"]
    assert recorded.json()["order_body"] == order_payload["order_body"]

    graph = client.get(f"/api/evidence-graph/{case_id}", headers=judge_headers).json()
    assert any(node["type"] == "judgment" for node in graph["nodes"])


def test_new_material_marks_findings_stale_and_confidential_documents_stay_private(client):
    judge_headers = _login(client, "judge")
    case_id = _case_id(client, judge_headers)
    assert client.get(f"/api/judicial-briefs/{case_id}", headers=judge_headers).status_code == 200
    reviewed = client.post(
        f"/api/judicial-briefs/{case_id}/review",
        json={
            "decision": "accept",
            "reviewed_case": True,
            "reviewed_evidence": True,
            "reviewed_both_arguments": True,
            "reviewed_legal_sources": True,
        },
        headers=judge_headers,
    )
    assert reviewed.status_code == 200

    plaintiff_headers = _login(client, "plaintiff")
    upload = client.post(
        "/api/documents/upload",
        data={"case_id": case_id, "is_confidential": "true"},
        files={"file": ("private-evidence.txt", b"Confidential record text.", "text/plain")},
        headers=plaintiff_headers,
    )
    assert upload.status_code == 200
    document_id = upload.json()["id"]
    assert upload.json()["is_confidential"] is True

    evidence = client.post(
        "/api/evidence",
        json={
            "case_id": case_id,
            "party_type": "plaintiff",
            "title": "Newly submitted evidence",
            "description": "New source material for reassessment.",
            "category": "Documentary",
            "status": "formally_submitted",
        },
        headers=plaintiff_headers,
    )
    assert evidence.status_code == 200
    evidence_id = evidence.json()["id"]

    defendant_headers = _login(client, "defendant")
    assert client.get(f"/api/judicial-briefs/{case_id}", headers=defendant_headers).status_code == 403
    party_graph = client.get(f"/api/evidence-graph/{case_id}", headers=defendant_headers)
    assert party_graph.status_code == 200
    assert f"doc-{document_id}" not in {node["id"] for node in party_graph.json()["nodes"]}
    assert not any(node["type"] == "ai_finding" for node in party_graph.json()["nodes"])

    judge_graph = client.get(f"/api/evidence-graph/{case_id}", headers=judge_headers)
    assert judge_graph.status_code == 200
    graph = judge_graph.json()
    assert f"doc-{document_id}" in {node["id"] for node in graph["nodes"]}
    reassessment_sources = {
        link["source"] for link in graph["links"] if link["type"] == "needs_reassessment"
    }
    assert f"doc-{document_id}" in reassessment_sources
    assert f"ev-{evidence_id}" in reassessment_sources
    assert client.post(
        "/api/judicial-orders",
        json={
            "case_id": case_id,
            "order_type": "final_judgment",
            "order_title": "Premature final judgment",
            "order_body": "Must be blocked until the new material has been reviewed.",
            "sign_and_record": True,
        },
        headers=judge_headers,
    ).status_code == 409

    reassessed = client.get(f"/api/judicial-briefs/{case_id}", headers=judge_headers)
    assert reassessed.status_code == 200
    assert reassessed.json()["judicial_review"] is None
    history = reassessed.json()["confidence_caveats"]["reassessment_history"]
    assert {change["source_type"] for change in history} == {"document", "evidence"}
    assert all(change["status"] == "reassessed" for change in history)


def test_legal_research_exposes_source_and_local_only_verification_status(client):
    response = client.get("/api/legal-research/verify", params={"query": "(2022) 10 SCC 1"})
    assert response.status_code == 200
    result = response.json()
    assert result["verification_status"] == "Partially verified"
    assert result["is_verified"] is False
    assert result["source"]["source_url"].startswith("https://")
