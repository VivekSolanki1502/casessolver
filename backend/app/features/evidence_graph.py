import json
from typing import Dict, Any, List
from sqlalchemy.orm import Session
from backend.app.models.case import Case
from backend.app.models.party import Party
from backend.app.models.evidence import Evidence
from backend.app.models.document import Document
from backend.app.models.hearing import Hearing
from backend.app.models.legal_source import LegalSource
from backend.app.models.judicial_order import JudicialOrder
from backend.app.models.analysis_report import AnalysisReport
from backend.app.models.user import User
from backend.app.services.permission_service import PermissionService
from backend.app.services.evidence_service import EvidenceService


def _decode_json(value: str | None) -> Any:
    if not value:
        return None
    try:
        return json.loads(value)
    except json.JSONDecodeError:
        return value


def _display_value(value: Any, limit: int = 700) -> str:
    text = value if isinstance(value, str) else json.dumps(value, ensure_ascii=False, default=str)
    return text[:limit]


def _list_value(value: Any) -> List[Any]:
    return value if isinstance(value, list) else []


class EvidenceGraphService:
    @staticmethod
    def build_case_graph(db: Session, case_id: str, current_user: User) -> Dict[str, Any]:
        """
        Builds a strictly source-grounded relationship graph from real database records:
        case root, actual pleaded claims/relief, actual parties, actual evidence items,
        and linked documents. Never injects fabricated claims, witnesses, or exhibits.
        """
        case = db.query(Case).filter(Case.id == case_id).first()
        if not case:
            return {
                "case_id": case_id,
                "case_number": "",
                "nodes": [],
                "links": [],
                "timeline": [],
                "statistics": {
                    "total_nodes": 0,
                    "total_links": 0,
                    "contradictions_flagged": 0,
                    "supporting_links": 0,
                },
            }

        parties = db.query(Party).filter(Party.case_id == case_id).all()
        evidence_items = db.query(Evidence).filter(Evidence.case_id == case_id).all()
        case_documents = db.query(Document).filter(Document.case_id == case_id).all()
        documents = [
            document for document in case_documents
            if PermissionService.can_view_document(db, document, current_user)
        ]
        hearings = db.query(Hearing).filter(Hearing.case_id == case_id).all()
        legal_sources = db.query(LegalSource).filter(LegalSource.case_id == case_id).all()
        recorded_judgments = db.query(JudicialOrder).filter(
            JudicialOrder.case_id == case_id,
            JudicialOrder.order_type == "final_judgment",
            JudicialOrder.status == "recorded",
        ).all()
        analysis_report = (
            db.query(AnalysisReport).filter(AnalysisReport.case_id == case_id).first()
            if current_user.role in {"judge", "court_staff", "admin"}
            else None
        )
        doc_map = {d.id: d for d in documents}
        document_integrity = {
            document.id: EvidenceService.verify_document_integrity(document)
            for document in documents
        }

        nodes: List[Dict[str, Any]] = []
        links: List[Dict[str, Any]] = []
        timeline: List[Dict[str, Any]] = []
        party_nodes: Dict[str, str] = {}

        root_id = f"case-{case.id}"
        nodes.append({
            "id": root_id,
            "label": case.case_number,
            "title": case.title,
            "type": "case_root",
            "group": "core",
            "color": "#0284c7",
            "size": 25,
        })

        # Actual party nodes
        for p in parties:
            p_id = f"party-{p.id}"
            party_nodes[p.id] = p_id
            nodes.append({
                "id": p_id,
                "label": p.full_name[:28],
                "title": f"{p.party_type.capitalize()}: {p.full_name}",
                "type": "party",
                "party": p.party_type,
                "group": p.party_type,
                "color": "#8b5cf6",
                "size": 16,
            })
            links.append({
                "source": root_id,
                "target": p_id,
                "type": "relates_to",
                "label": f"Registered {p.party_type.capitalize()}",
            })

        # Actual claim / relief nodes ONLY when populated on the docket
        claim_targets: dict[str, str] = {}
        if case.initial_allegations and case.initial_allegations.strip():
            claim_p_id = f"claim-allegations-{case.id}"
            nodes.append({
                "id": claim_p_id,
                "label": "Pleaded Allegations",
                "title": case.initial_allegations[:400],
                "type": "claim",
                "party": "plaintiff",
                "group": "plaintiff",
                "color": "#3b82f6",
                "size": 18,
            })
            links.append({
                "source": root_id,
                "target": claim_p_id,
                "type": "relates_to",
                "label": "Asserted in Plaint (Unverified)",
            })
            claim_targets["plaintiff"] = claim_p_id

        if case.relief_sought and case.relief_sought.strip():
            relief_id = f"claim-relief-{case.id}"
            nodes.append({
                "id": relief_id,
                "label": "Requested Relief",
                "title": case.relief_sought[:400],
                "type": "claim",
                "party": "plaintiff",
                "group": "plaintiff",
                "color": "#0ea5e9",
                "size": 16,
            })
            links.append({
                "source": root_id,
                "target": relief_id,
                "type": "relates_to",
                "label": "Prayer on Docket",
            })

        # Actual evidence records from DB
        for ev in evidence_items:
            ev_node_id = f"ev-{ev.id}"
            nodes.append({
                "id": ev_node_id,
                "label": ev.evidence_tag or ev.title[:22],
                "title": ev.title,
                "type": "evidence",
                "category": ev.category,
                "party": ev.party_type,
                "group": "evidence",
                "color": "#10b981" if ev.party_type == "plaintiff" else "#eab308",
                "hash_verified": document_integrity.get(ev.document_id, False),
                "status": ev.status,
                "size": 14,
            })

            target = claim_targets.get(ev.party_type, root_id)
            links.append({
                "source": ev_node_id,
                "target": target,
                "type": "supports" if target != root_id else "relates_to",
                "label": (
                    "Linked to Allegations (Unverified)"
                    if ev.party_type == "plaintiff" and target != root_id
                    else f"Submitted by {ev.party_type.capitalize()}"
                ),
                "color": "#10b981" if target != root_id else "#64748b",
            })

            if ev.document_id and ev.document_id in doc_map:
                doc = doc_map[ev.document_id]
                doc_node_id = f"doc-{doc.id}"
                if not any(n["id"] == doc_node_id for n in nodes):
                    nodes.append({
                        "id": doc_node_id,
                        "label": doc.title[:24],
                        "title": f"Document: {doc.file_name} (SHA-256: {doc.file_hash[:12]}...)",
                        "type": "evidence",
                        "category": doc.classification,
                        "group": "document",
                        "color": "#14b8a6",
                        "hash_verified": document_integrity[doc.id],
                        "size": 12,
                    })
                links.append({
                    "source": doc_node_id,
                    "target": ev_node_id,
                    "type": "relates_to",
                    "label": "Source File",
                })

        # Include every actual document record, including documents not yet filed as evidence.
        document_nodes: Dict[str, str] = {}
        party_by_user = {p.user_id: p for p in parties if p.user_id}
        for doc in documents:
            doc_node_id = f"doc-{doc.id}"
            document_nodes[doc.id] = doc_node_id
            if not any(node["id"] == doc_node_id for node in nodes):
                nodes.append({
                    "id": doc_node_id,
                    "label": doc.title[:24],
                    "title": f"Document record: {doc.file_name} (SHA-256: {doc.file_hash[:12]}...)",
                    "type": "document",
                    "category": doc.classification,
                    "group": "document",
                    "color": "#14b8a6",
                    "hash_verified": document_integrity[doc.id],
                    "size": 12,
                })
                links.append({
                    "source": root_id,
                    "target": doc_node_id,
                    "type": "relates_to",
                    "label": "Document on case record",
                })
            party = party_by_user.get(doc.uploader_id)
            if party and party.id in party_nodes:
                links.append({
                    "source": party_nodes[party.id],
                    "target": doc_node_id,
                    "type": "relates_to",
                    "label": "Uploaded by case party",
                })

        # Link only the hearings actually recorded for this case.
        for hearing in hearings:
            event_id = f"hearing-{hearing.id}"
            event_date = hearing.hearing_date.strftime("%Y-%m-%d")
            title = f"{hearing.purpose} ({hearing.status})"
            event = {
                "id": event_id,
                "date": event_date,
                "title": title,
                "description": hearing.summary_of_proceedings or hearing.adjournment_reason or hearing.purpose,
                "source_type": "Hearing Record",
                "source_ref": hearing.id,
                "party": "Court",
                "confidence": 1.0,
                "has_conflict": False,
            }
            timeline.append(event)
            nodes.append({
                "id": event_id,
                "label": hearing.purpose[:24],
                "title": f"{event_date}: {title}",
                "type": "event",
                "group": "court",
                "color": "#f59e0b",
                "status": hearing.status,
                "size": 13,
            })
            links.append({
                "source": root_id,
                "target": event_id,
                "type": "relates_to",
                "label": "Recorded hearing",
            })

        source_nodes: Dict[str, str] = {}
        source_nodes_by_citation: Dict[str, str] = {}
        for source in legal_sources:
            source_id = f"source-{source.id}"
            source_nodes[source.id] = source_id
            source_nodes_by_citation[source.citation] = source_id
            nodes.append({
                "id": source_id,
                "label": source.citation[:28],
                "title": source.title,
                "type": "legal_source",
                "group": "law",
                "color": "#8b5cf6",
                "source_url": source.source_url,
                "verification_status": source.verification_status,
                "authority_type": source.authority_type,
                "size": 14,
            })
            links.append({
                "source": root_id,
                "target": source_id,
                "type": "relates_to",
                "label": f"Case-linked source ({source.verification_status})",
            })
            if source.claim_supported:
                target_claim = claim_targets.get("plaintiff")
                if target_claim:
                    links.append({
                        "source": source_id,
                        "target": target_claim,
                        "type": "relates_to",
                        "label": "Source record names a related claim",
                    })

        for judgment in recorded_judgments:
            judgment_id = f"judgment-{judgment.id}"
            nodes.append({
                "id": judgment_id,
                "label": judgment.order_title[:28],
                "title": judgment.order_body[:700],
                "type": "judgment",
                "group": "court",
                "color": "#0f766e",
                "status": judgment.status,
                "order_type": judgment.order_type,
                "judge_id": judgment.judge_id,
                "recorded_at": judgment.recorded_at.isoformat() if judgment.recorded_at else None,
                "size": 17,
            })
            links.append({
                "source": root_id,
                "target": judgment_id,
                "type": "relates_to",
                "label": "Judge-authored recorded final judgment",
            })

        finding_nodes: List[str] = []
        report_citations = _decode_json(analysis_report.citations) if analysis_report else []
        for citation in report_citations if isinstance(report_citations, list) else []:
            if not isinstance(citation, dict):
                continue
            citation_text = str(citation.get("citation") or "")
            node_id = source_nodes_by_citation.get(citation_text)
            if not node_id:
                node_id = f"brief-source-{analysis_report.id}-{len(source_nodes_by_citation)}"
                source_nodes_by_citation[citation_text] = node_id
                nodes.append({
                    "id": node_id,
                    "label": citation_text[:28] or "Citation",
                    "title": str(citation.get("title") or "Citation listed in advisory brief"),
                    "type": "legal_source",
                    "group": "law",
                    "color": "#8b5cf6",
                    "source_url": citation.get("source_url"),
                    "verification_status": citation.get("verification_status", "Unverified"),
                    "authority_type": citation.get("authority", "unverified"),
                    "size": 14,
                })
                links.append({
                    "source": root_id,
                    "target": node_id,
                    "type": "relates_to",
                    "label": f"Citation in advisory brief ({citation.get('verification_status', 'Unverified')})",
                })

        if analysis_report:
            report_sections = {
                "summary": ("neutral_summary", analysis_report.neutral_summary),
                "issues": ("determination_issues", _decode_json(analysis_report.determination_issues)),
                "plaintiff_arguments": ("plaintiff_claims", _decode_json(analysis_report.plaintiff_claims)),
                "defendant_arguments": ("defendant_claims", _decode_json(analysis_report.defendant_claims)),
                "evidence_analysis": ("evidence_matrix", _decode_json(analysis_report.evidence_matrix)),
                "timeline": ("timeline_events", _decode_json(analysis_report.timeline_events)),
                "missing_facts": ("missing_facts", _decode_json(analysis_report.missing_facts)),
                "counter_analysis": ("counterarguments", _decode_json(analysis_report.counterarguments)),
            }
            for section_id, (section_name, section_value) in report_sections.items():
                if not section_value:
                    continue
                finding_id = f"finding-{analysis_report.id}-{section_id}"
                finding_nodes.append(finding_id)
                nodes.append({
                    "id": finding_id,
                    "label": section_name.replace("_", " ").title(),
                    "title": _display_value(section_value),
                    "type": "ai_finding",
                    "group": "analysis",
                    "color": "#d946ef",
                    "status": analysis_report.status,
                    "model_version": analysis_report.model_version,
                    "size": 15,
                })
                links.append({
                    "source": root_id,
                    "target": finding_id,
                    "type": "relates_to",
                    "label": f"Stored advisory analysis ({analysis_report.status})",
                })

            caveats = _decode_json(analysis_report.confidence_caveats)
            if isinstance(caveats, dict):
                workflow = caveats.get("agent_workflow", {})
                agents = workflow.get("agents", []) if isinstance(workflow, dict) else []
                for index, agent in enumerate(agents):
                    if not isinstance(agent, dict) or agent.get("status") != "success":
                        continue
                    findings = agent.get("findings")
                    if not isinstance(findings, dict) or not findings:
                        continue
                    agent_id = f"agent-{analysis_report.id}-{index}"
                    finding_nodes.append(agent_id)
                    nodes.append({
                        "id": agent_id,
                        "label": str(agent.get("name") or "AI Agent")[:28],
                        "title": _display_value(findings),
                        "type": "ai_finding",
                        "group": "analysis",
                        "color": "#d946ef",
                        "status": "unverified_ai_finding",
                        "size": 15,
                    })
                    links.append({
                        "source": root_id,
                        "target": agent_id,
                        "type": "relates_to",
                        "label": "Unverified specialist-agent finding",
                    })
                    for evidence_id in _list_value(findings.get("referenced_evidence_ids")):
                        if evidence_id in {item.id for item in evidence_items}:
                            links.append({
                                "source": agent_id,
                                "target": f"ev-{evidence_id}",
                                "type": "relates_to",
                                "label": "Agent-referenced evidence (verify source)",
                            })
                    for document_id in _list_value(findings.get("referenced_document_ids")):
                        if document_id in document_nodes:
                            links.append({
                                "source": agent_id,
                                "target": document_nodes[document_id],
                                "type": "relates_to",
                                "label": "Agent-referenced document (verify source)",
                            })
                    for citation in _list_value(findings.get("referenced_legal_source_citations")):
                        source_id = source_nodes_by_citation.get(str(citation))
                        if source_id:
                            links.append({
                                "source": agent_id,
                                "target": source_id,
                                "type": "relates_to",
                                "label": "Agent-referenced legal source (verify status)",
                            })

                source_changes = caveats.get("source_changes", [])
                if not isinstance(source_changes, list):
                    source_changes = []
                evidence_ids = {item.id for item in evidence_items}
                document_ids = set(document_nodes)
                for change in source_changes:
                    if not isinstance(change, dict):
                        continue
                    source_type = change.get("source_type")
                    source_id = change.get("source_id")
                    if source_type == "evidence" and source_id in evidence_ids:
                        changed_node_id = f"ev-{source_id}"
                    elif source_type == "document" and source_id in document_ids:
                        changed_node_id = document_nodes[source_id]
                    else:
                        continue
                    for finding_id in finding_nodes:
                        links.append({
                            "source": changed_node_id,
                            "target": finding_id,
                            "type": "needs_reassessment",
                            "label": "New case material may affect this previous finding",
                        })

        return {
            "case_id": case.id,
            "case_number": case.case_number,
            "nodes": nodes,
            "links": links,
            "timeline": timeline,
            "statistics": {
                "total_nodes": len(nodes),
                "total_links": len(links),
                "contradictions_flagged": len([l for l in links if l.get("type") == "contradicts"]),
                "supporting_links": len([l for l in links if l.get("type") == "supports"]),
            },
        }
