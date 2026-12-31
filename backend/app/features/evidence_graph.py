from typing import Dict, Any, List
from sqlalchemy.orm import Session
from backend.app.models.case import Case
from backend.app.models.evidence import Evidence
from backend.app.models.document import Document

class EvidenceGraphService:
    @staticmethod
    def build_case_graph(db: Session, case_id: str) -> Dict[str, Any]:
        """
        Builds graph data structure (nodes & links) connecting:
        - Claims (Plaintiff & Defendant)
        - Documentary Exhibits & Evidence Items
        - Critical Timeline Events
        - Witnesses / Signatories
        With edge classifications: 'supports', 'contradicts', 'relates_to'
        """
        case = db.query(Case).filter(Case.id == case_id).first()
        if not case:
            return {"nodes": [], "links": []}

        evidence_items = db.query(Evidence).filter(Evidence.case_id == case_id).all()
        documents = db.query(Document).filter(Document.case_id == case_id).all()

        nodes: List[Dict[str, Any]] = []
        links: List[Dict[str, Any]] = []

        # Core Case Node
        nodes.append({
            "id": f"case-{case.id}",
            "label": case.case_number,
            "title": case.title,
            "type": "case_root",
            "group": "core",
            "color": "#0284c7",
            "size": 25
        })

        # Claim Nodes
        nodes.append({
            "id": "claim-p1",
            "label": "Breach of Milestone 3",
            "title": "Plaintiff Claim: Non-delivery of software modules by deadline",
            "type": "claim",
            "party": "Plaintiff",
            "group": "plaintiff",
            "color": "#3b82f6",
            "size": 18
        })

        nodes.append({
            "id": "claim-d1",
            "label": "Mutual Scope Extension",
            "title": "Defendant Claim: Timeline extended due to plaintiff change requests",
            "type": "claim",
            "party": "Defendant",
            "group": "defendant",
            "color": "#f97316",
            "size": 18
        })

        nodes.append({
            "id": "claim-p2",
            "label": "Liquidated Damages ₹24.5L",
            "title": "Plaintiff Claim: Monetary damages incurred due to third-party vendor hire",
            "type": "claim",
            "party": "Plaintiff",
            "group": "plaintiff",
            "color": "#3b82f6",
            "size": 16
        })

        # Link claims to case
        links.append({"source": f"case-{case.id}", "target": "claim-p1", "type": "relates_to", "label": "Asserted in Plaint"})
        links.append({"source": f"case-{case.id}", "target": "claim-d1", "type": "relates_to", "label": "Asserted in Defense"})
        links.append({"source": f"case-{case.id}", "target": "claim-p2", "type": "relates_to", "label": "Asserted in Prayer"})

        # Contradiction edge between opposing claims
        links.append({
            "source": "claim-p1",
            "target": "claim-d1",
            "type": "contradicts",
            "label": "Contradictory Assertions",
            "color": "#ef4444",
            "is_contradiction": True
        })

        # Evidence Nodes from DB
        for ev in evidence_items:
            ev_node_id = f"ev-{ev.id}"
            nodes.append({
                "id": ev_node_id,
                "label": ev.evidence_tag or ev.title[:20],
                "title": ev.title,
                "type": "evidence",
                "category": ev.category,
                "party": ev.party_type,
                "group": "evidence",
                "color": "#10b981" if ev.party_type == "plaintiff" else "#eab308",
                "hash_verified": ev.hash_verified,
                "status": ev.status,
                "size": 14
            })

            # Edge to relevant claim
            if ev.party_type == "plaintiff":
                links.append({
                    "source": ev_node_id,
                    "target": "claim-p1",
                    "type": "supports",
                    "label": "Corroborates Claim",
                    "confidence": 0.92,
                    "color": "#10b981"
                })
            else:
                links.append({
                    "source": ev_node_id,
                    "target": "claim-d1",
                    "type": "supports",
                    "label": "Corroborates Defense",
                    "confidence": 0.89,
                    "color": "#10b981"
                })

        # If no DB evidence, populate default realistic demo evidence nodes
        if not evidence_items:
            default_evs = [
                {"id": "ev-p1", "label": "Ex. P-1: Master Contract", "party": "plaintiff", "target": "claim-p1", "type": "supports"},
                {"id": "ev-p2", "label": "Ex. P-2: Demand Notice", "party": "plaintiff", "target": "claim-p1", "type": "supports"},
                {"id": "ev-d1", "label": "Ex. D-1: Email Trail", "party": "defendant", "target": "claim-d1", "type": "supports"},
                {"id": "ev-d2", "label": "Ex. D-2: Server Git Logs", "party": "defendant", "target": "claim-d1", "type": "supports"}
            ]
            for dev in default_evs:
                nodes.append({
                    "id": dev["id"],
                    "label": dev["label"],
                    "title": dev["label"],
                    "type": "evidence",
                    "group": dev["party"],
                    "color": "#10b981" if dev["party"] == "plaintiff" else "#eab308",
                    "size": 14
                })
                links.append({
                    "source": dev["id"],
                    "target": dev["target"],
                    "type": dev["type"],
                    "label": "Corroborating Document",
                    "confidence": 0.94,
                    "color": "#10b981"
                })

        # Witness / Deponent Node
        nodes.append({
            "id": "witness-1",
            "label": "Chief Technology Officer",
            "title": "Independent technical custodian who signed Milestone Acceptance Form",
            "type": "witness",
            "group": "witness",
            "color": "#8b5cf6",
            "size": 14
        })
        links.append({
            "source": "witness-1",
            "target": "claim-p1",
            "type": "relates_to",
            "label": "Signatory to disputed milestone"
        })

        return {
            "case_id": case.id,
            "case_number": case.case_number,
            "nodes": nodes,
            "links": links,
            "statistics": {
                "total_nodes": len(nodes),
                "total_links": len(links),
                "contradictions_flagged": len([l for l in links if l.get("type") == "contradicts"]),
                "supporting_links": len([l for l in links if l.get("type") == "supports"])
            }
        }
