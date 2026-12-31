from typing import Dict, Any, List
from backend.app.ai.agent_orchestrator import SevenAgentOrchestrator
from backend.app.ai.document_extractor import DocumentExtractor
from backend.app.ai.timeline_generator import TimelineGenerator
from backend.app.ai.evidence_analyzer import EvidenceAnalyzer
from backend.app.models.case import Case
from backend.app.models.evidence import Evidence
from backend.app.models.document import Document
from backend.app.models.party import Party
from backend.app.utils.logging_config import logger

INSUFFICIENT_INFO = "Insufficient verified information available."

def _build_source_chunks(documents: List[Document], evidence_items: List[Evidence]) -> List[Dict[str, Any]]:
    """Indexes real document excerpts into traceable source chunks for retrieval."""
    chunks: List[Dict[str, Any]] = []
    for doc in documents:
        txt = (doc.extracted_text or "").strip()
        if not txt or txt.startswith(("OCR unavailable:", "OCR failed:", "No extractable text", "No machine-readable text")):
            continue
        for idx, part in enumerate(DocumentExtractor.chunk_text(txt, chunk_size=1000, overlap=100), start=1):
            chunks.append({
                "source_id": doc.id,
                "source_name": doc.title or doc.file_name,
                "chunk_index": idx,
                "classification": doc.classification,
                "sha256_prefix": (doc.file_hash or "")[:12],
                "excerpt": part,
            })
            if len(chunks) >= 24:
                return chunks
    return chunks


class BalancedAnalysisEngine:
    @staticmethod
    def _build_grounded_fallback(
        case: Case,
        parties: List[Party],
        evidence_items: List[Evidence],
        documents: List[Document],
        ai_status: str,
        ai_error: str | None = None,
        agent_workflow: Dict[str, Any] | None = None,
    ) -> Dict[str, Any]:
        """
        Builds a strictly source-grounded 12-section advisory brief using ONLY persisted
        database records and extracted document text. NEVER invents allegations, evidence,
        exhibit tags, damages, dates, judicial conclusions, or citations.
        """
        plaintiff_names = [p.full_name for p in parties if p.party_type == "plaintiff"]
        defendant_names = [p.full_name for p in parties if p.party_type == "defendant"]
        plaintiff_label = ", ".join(plaintiff_names) if plaintiff_names else INSUFFICIENT_INFO
        defendant_label = ", ".join(defendant_names) if defendant_names else INSUFFICIENT_INFO

        category_lower = (case.category or "matter").lower()
        matter_label = category_lower if "dispute" in category_lower or "matter" in category_lower else f"{category_lower} matter"

        p_evidence = [e for e in evidence_items if e.party_type == "plaintiff"]
        d_evidence = [e for e in evidence_items if e.party_type == "defendant"]
        doc_map = {d.id: d for d in documents}

        summary_parts = [
            f"Docket {case.case_number} is registered as a {matter_label} titled '{case.title}' "
            f"(status: {case.procedural_status})."
        ]
        if plaintiff_names or defendant_names:
            summary_parts.append(f"Recorded plaintiff side: {plaintiff_label}. Recorded defendant side: {defendant_label}.")
        if case.description:
            summary_parts.append(f"Case filing description (party-supplied allegation, not established fact): {case.description}")
        else:
            summary_parts.append(f"Case filing description: {INSUFFICIENT_INFO}")
        summary_parts.append(
            f"On-record counts: {len(documents)} uploaded document(s), {len(p_evidence)} plaintiff evidence record(s), "
            f"and {len(d_evidence)} defendant evidence record(s)."
        )

        # Issues for determination — strictly derived from missing/recorded facts, never invented disputes
        issues: List[Dict[str, str]] = []
        if case.relief_sought:
            issues.append({
                "issue_id": "ISSUE-1",
                "title": "Relief Requested by Filing Party",
                "description": f"Determine admissibility and merits of requested relief: {case.relief_sought} (Source: Case Docket {case.case_number}).",
            })
        else:
            issues.append({
                "issue_id": "ISSUE-1",
                "title": "Determination of Requested Relief",
                "description": INSUFFICIENT_INFO,
            })

        if any((e.category or "").lower() == "electronic" for e in evidence_items):
            issues.append({
                "issue_id": "ISSUE-2",
                "title": "Admissibility of Electronic Evidence",
                "description": "Electronic evidence record(s) are listed on docket; presiding judge must verify applicable electronic-evidence certification requirements.",
            })

        # Plaintiff claims — strictly from initial_allegations / relief_sought / plaintiff evidence
        plaintiff_claims: List[Dict[str, str]] = []
        if case.initial_allegations:
            plaintiff_claims.append({
                "claim": f"[Allegation — unverified] {case.initial_allegations}",
                "supporting_evidence": ", ".join(
                    [e.evidence_tag or e.title for e in p_evidence]
                ) if p_evidence else "No linked plaintiff evidence submitted.",
                "legal_ground": INSUFFICIENT_INFO,
            })
        else:
            plaintiff_claims.append({
                "claim": INSUFFICIENT_INFO,
                "supporting_evidence": ", ".join(
                    [e.evidence_tag or e.title for e in p_evidence]
                ) if p_evidence else "No linked plaintiff evidence submitted.",
                "legal_ground": INSUFFICIENT_INFO,
            })

        # Defendant claims — strictly from defendant evidence or defense documents
        defendant_docs = [
            d for d in documents if "defense" in (d.classification or "").lower() or "written statement" in (d.classification or "").lower()
        ]
        defendant_claims: List[Dict[str, str]] = []
        if d_evidence or defendant_docs:
            refs = [e.evidence_tag or e.title for e in d_evidence] + [d.title for d in defendant_docs]
            defendant_claims.append({
                "claim": "Defendant-side filings exist on record; human review of uploaded documents is required to summarize substantive defenses.",
                "supporting_evidence": ", ".join(dict.fromkeys(refs)),
                "legal_ground": INSUFFICIENT_INFO,
            })
        else:
            defendant_claims.append({
                "claim": INSUFFICIENT_INFO,
                "supporting_evidence": "No defendant evidence or written statement recorded yet.",
                "legal_ground": INSUFFICIENT_INFO,
            })

        # Evidence matrix — strictly from real Evidence records
        evidence_matrix: List[Dict[str, Any]] = []
        for ev in evidence_items:
            linked_doc = doc_map.get(ev.document_id) if ev.document_id else None
            hash_note = (
                f"SHA-256 verified ({linked_doc.file_hash[:12]}...)."
                if (ev.hash_verified and linked_doc)
                else "No verified file digest linked."
            )
            evidence_matrix.append({
                "item": f"{ev.evidence_tag or 'Exhibit'}: {ev.title}",
                "source": f"{ev.category} (status: {ev.status}, doc_id: {ev.document_id or 'none'})",
                "supports_plaintiff": ev.party_type == "plaintiff",
                "supports_defendant": ev.party_type == "defendant",
                "notes": f"{ev.description or 'No description provided.'} {hash_note} (AI does not determine evidentiary weight.)",
            })

        # Timeline — strictly grounded in filing date, evidence timestamps, and extracted dates
        ev_dicts = [
            {
                "submitted_at": e.submitted_at,
                "evidence_tag": e.evidence_tag,
                "title": e.title,
                "category": e.category,
                "party_type": e.party_type,
            }
            for e in evidence_items
        ]
        doc_dicts = [
            {"title": d.title, "file_name": d.file_name, "extracted_text": d.extracted_text}
            for d in documents
        ]
        timeline = TimelineGenerator.generate_timeline(
            case_title=case.title,
            pleadings=case.initial_allegations or "",
            evidence_list=ev_dicts,
            filing_date=case.filing_date,
            case_number=case.case_number,
            documents=doc_dicts,
        )

        # Missing facts — derived strictly from actual gaps in the record
        missing_facts: List[str] = []
        if not case.initial_allegations:
            missing_facts.append("Initial allegations / statement of claim text is not populated on the docket.")
        if not case.relief_sought:
            missing_facts.append("Requested relief / prayer is not specified on the docket.")
        if not p_evidence:
            missing_facts.append("No plaintiff evidence records have been submitted.")
        if not d_evidence and not defendant_docs:
            missing_facts.append("No defendant response, written statement, or supporting evidence is on record.")
        unverified_ev = [e for e in evidence_items if not e.hash_verified]
        if unverified_ev:
            missing_facts.append(f"{len(unverified_ev)} evidence record(s) lack a verified document SHA-256 hash.")
        if not documents:
            missing_facts.append("No source documents have been uploaded for text extraction.")
        if not missing_facts:
            missing_facts.append("No structural record gaps detected by automated checks; substantive factual sufficiency requires judicial review.")

        # Citations — NEVER invent legal citations in fallback mode
        citations: List[Dict[str, str]] = []

        # Counterarguments / gaps from EvidenceAnalyzer
        analyzer_notes = EvidenceAnalyzer.analyze_contradictions([], [], ev_dicts)
        counterarguments = [
            {"perspective": n["status"], "argument": f"{n['issue']}: {n['recommendation_for_judge']}"}
            for n in analyzer_notes
        ] or [
            {
                "perspective": "Advisory Notice",
                "argument": "Insufficient verified information available to generate evidence-grounded counterarguments without LLM synthesis and full party pleadings.",
            }
        ]

        procedural_issues: List[str] = []
        if not case.assigned_judge_id:
            procedural_issues.append("No presiding judge is currently assigned to this case docket.")
        if not case.assigned_staff_id:
            procedural_issues.append("No court registry officer is currently assigned to this case docket.")
        if case.is_demo:
            procedural_issues.append("This record is flagged as a DEMO case and does not represent an official court registration.")
        if not procedural_issues:
            procedural_issues.append("No automated procedural assignment gaps identified; registry scrutiny remains mandatory.")

        judge_questions = [
            "Are all pleaded allegations supported by admissible documentary or oral evidence produced in accordance with procedural rules?",
            "Have both parties had an opportunity to inspect and respond to opposing submissions?",
        ]

        caveats = [
            "AI-assisted draft — unverified until reviewed by an authorized judicial officer.",
            "AI assists; judges decide. This brief does not determine guilt, innocence, liability, or final outcome.",
            "No legal citations were fabricated by the non-LLM fallback engine; verify all statutory/case authorities independently.",
        ]
        if ai_status == "not_configured":
            caveats.insert(0, "AI service not configured (GEMINI_API_KEY missing). Output reflects deterministic source-grounded record summary only.")
        elif ai_status != "success":
            caveats.insert(0, f"AI synthesis status: {ai_status} ({ai_error or 'external request did not succeed'}). Output reflects deterministic source-grounded record summary only.")

        confidence_caveats: Dict[str, Any] = {
            "overall_confidence": f"Low-to-Moderate (Source-Grounded Non-LLM Fallback; ai_status={ai_status})",
            "ai_status": ai_status,
            "source_document_count": len(documents),
            "evidence_count": len(evidence_items),
            "caveats": caveats,
        }
        if agent_workflow:
            confidence_caveats["agent_workflow"] = agent_workflow

        return {
            "neutral_summary": " ".join(summary_parts),
            "determination_issues": issues,
            "plaintiff_claims": plaintiff_claims,
            "defendant_claims": defendant_claims,
            "evidence_matrix": evidence_matrix,
            "timeline_events": timeline,
            "missing_facts": missing_facts,
            "citations": citations,
            "counterarguments": counterarguments,
            "procedural_issues": procedural_issues,
            "judge_questions": judge_questions,
            "confidence_caveats": confidence_caveats,
            "_meta": {
                "ai_status": ai_status,
                "model_version": f"source-grounded-fallback ({ai_status})",
                "error": ai_error,
            },
        }

    @classmethod
    async def generate_judicial_brief(
        cls,
        case: Case,
        parties: List[Party],
        evidence_items: List[Evidence],
        documents: List[Document],
    ) -> Dict[str, Any]:
        """
        Generates a 12-section balanced judicial advisory brief.
        Uses Gemini API when configured and returns validated source-grounded JSON;
        otherwise uses strictly factual DB-grounded fallback without fabricated content.
        """
        chunks = _build_source_chunks(documents, evidence_items)
        case_record = {
            "case_id": case.id,
            "case_number": case.case_number,
            "title": case.title,
            "category": case.category,
            "procedural_status": case.procedural_status,
            "filing_date": case.filing_date,
            "description": case.description,
            "initial_allegations": case.initial_allegations,
            "relief_sought": case.relief_sought,
            "parties": [
                {"id": party.id, "name": party.full_name, "side": party.party_type}
                for party in parties
            ],
            "evidence": [
                {
                    "id": evidence.id,
                    "tag": evidence.evidence_tag,
                    "title": evidence.title,
                    "description": evidence.description,
                    "party_type": evidence.party_type,
                    "category": evidence.category,
                    "status": evidence.status,
                    "document_id": evidence.document_id,
                    "hash_verified": evidence.hash_verified,
                    "submitted_at": evidence.submitted_at,
                }
                for evidence in evidence_items
            ],
            "document_source_ids": [document.id for document in documents],
        }
        from backend.app.features.legal_source_verifier import LegalSourceVerifier

        result = await SevenAgentOrchestrator().analyze_case(
            case_record=case_record,
            source_chunks=chunks,
            legal_sources=LegalSourceVerifier.AUTHORITATIVE_DB,
        )
        if result["brief"]:
            data = result["brief"]
            data["_meta"] = {
                "ai_status": result["workflow"]["status"],
                "model_version": f"seven-agent:gemini:{result['model']}",
                "error": None,
            }
            return data

        ai_status = result["workflow"]["status"]
        logger.warning(f"Seven-agent synthesis did not complete (status={ai_status}); returning source-grounded fallback.")
        return cls._build_grounded_fallback(
            case=case,
            parties=parties,
            evidence_items=evidence_items,
            documents=documents,
            ai_status=ai_status,
            agent_workflow=result["workflow"],
        )
