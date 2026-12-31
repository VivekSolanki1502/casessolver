from typing import Dict, Any, List
from sqlalchemy.orm import Session
from backend.app.models.case import Case
from backend.app.models.party import Party
from backend.app.models.document import Document
from backend.app.models.evidence import Evidence
from backend.app.models.lawyer_assignment import LawyerAssignment

class CaseReadinessChecker:
    @staticmethod
    def evaluate_case_readiness(db: Session, case_id: str) -> Dict[str, Any]:
        """
        Performs automated procedural scrutiny of case docket.
        Calculates readiness score (0-100%) and itemizes checklist status.
        """
        case = db.query(Case).filter(Case.id == case_id).first()
        if not case:
            return {"readiness_score": 0, "checklist": []}

        parties = db.query(Party).filter(Party.case_id == case_id).all()
        plaintiff = next((p for p in parties if p.party_type == "plaintiff"), None)
        defendant = next((p for p in parties if p.party_type == "defendant"), None)
        
        evidence_items = db.query(Evidence).filter(Evidence.case_id == case_id).all()
        documents = db.query(Document).filter(Document.case_id == case_id).all()
        lawyers = db.query(LawyerAssignment).filter(LawyerAssignment.case_id == case_id).all()

        checklist: List[Dict[str, Any]] = []

        # 1. Statement of Claim / Plaint
        has_plaint = bool(case.initial_allegations and len(case.initial_allegations) > 20) or any(
            "plaint" in d.classification.lower() for d in documents
        )
        checklist.append({
            "id": "CHK-01",
            "title": "Substantive Plaint & Statement of Claim",
            "category": "Pleading",
            "status": "passed" if has_plaint else "failed",
            "importance": "Mandatory",
            "reason": "Foundational pleading stating cause of action and territorial/pecuniary jurisdiction.",
            "action_required": None if has_plaint else "Plaintiff must submit signed Plaint document."
        })

        # 2. Opposing Party Identification & Service
        has_defendant_contact = bool(defendant and defendant.email and (defendant.phone or defendant.address))
        checklist.append({
            "id": "CHK-02",
            "title": "Defendant Service Particulars",
            "category": "Service of Process",
            "status": "passed" if has_defendant_contact else "warning",
            "importance": "Mandatory",
            "reason": "Accurate email, postal address, or telephone required for valid service of judicial notice.",
            "action_required": None if has_defendant_contact else "Provide verified postal address for bailiff service."
        })

        # 3. Verified Vakalatnama / Representation
        has_verified_lawyer = any(l.verification_status == "verified" for l in lawyers)
        checklist.append({
            "id": "CHK-03",
            "title": "Vakalatnama & Bar Council Verification",
            "category": "Representation",
            "status": "passed" if has_verified_lawyer else "warning",
            "importance": "Procedural",
            "reason": "Counsel must possess verified Bar Council enrollment before appearing at substantive hearings.",
            "action_required": None if has_verified_lawyer else "Court staff must verify Vakalatnama stamp."
        })

        # 4. Mandatory Pre-Institution Mediation Certificate
        has_mediation_record = "12a" in (case.description or "").lower() or "commercial" not in case.category.lower()
        checklist.append({
            "id": "CHK-04",
            "title": "Pre-Institution Mediation Compliance (Sec 12A)",
            "category": "Statutory Prerequisite",
            "status": "passed" if has_mediation_record else "warning",
            "importance": "Conditional",
            "reason": "Under Commercial Courts Act, 2015, mediation is compulsory unless urgent interim relief is prayed.",
            "action_required": None if has_mediation_record else "Submit DLSA Non-Starter Report or file urgent interim application."
        })

        # 5. Section 65B / Electronic Evidence Certificate
        has_electronic_ev = any(e.category.lower() == "electronic" for e in evidence_items)
        has_cert = any("65b" in (d.title + d.classification).lower() for d in documents)
        checklist.append({
            "id": "CHK-05",
            "title": "Electronic Evidence Integrity (Sec 65B Certificate)",
            "category": "Evidentiary Admissibility",
            "status": "passed" if (not has_electronic_ev or has_cert) else "warning",
            "importance": "Mandatory for Digital Records",
            "reason": "Section 65B(4) IEA / Sec 63 BSA certificate required to admit computer output, logs, or emails.",
            "action_required": None if (not has_electronic_ev or has_cert) else "File affidavit of person in lawful control of computer device."
        })

        # 6. Cryptographic Document Integrity Check
        hash_verified_all = all(e.hash_verified for e in evidence_items) if evidence_items else True
        checklist.append({
            "id": "CHK-06",
            "title": "Cryptographic Hash (SHA-256) Verification",
            "category": "Data Integrity",
            "status": "passed" if hash_verified_all else "failed",
            "importance": "Platform Security",
            "reason": "Validates that uploaded evidence items have not been tampered with or modified post-filing.",
            "action_required": None if hash_verified_all else "Re-upload corrupted evidence files."
        })

        passed_count = sum(1 for item in checklist if item["status"] == "passed")
        total_items = len(checklist)
        score = int((passed_count / total_items) * 100) if total_items > 0 else 0

        return {
            "case_id": case.id,
            "case_number": case.case_number,
            "readiness_score": score,
            "procedural_status": case.procedural_status,
            "total_checks": total_items,
            "passed_checks": passed_count,
            "disclaimer": "This readiness assessment is an automated administrative audit, not a judicial ruling or binding guarantee of admissibility.",
            "checklist": checklist
        }
