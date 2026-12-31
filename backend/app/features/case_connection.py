from typing import Dict, Any, List
from sqlalchemy.orm import Session
from backend.app.models.case import Case
from backend.app.models.party import Party
from backend.app.models.user import User
from backend.app.services.permission_service import PermissionService


class CaseConnectionIntelligence:
    @staticmethod
    def find_connected_cases(db: Session, case_id: str, current_user: User) -> Dict[str, Any]:
        """
        Discovers potentially related cases while strictly enforcing cross-case privacy:
        - NEVER leaks case numbers, statuses, titles, or emails from unauthorized cases.
        - Never automatically merges cases.
        """
        target_case = db.query(Case).filter(Case.id == case_id).first()
        if not target_case:
            return {
                "target_case_id": case_id,
                "target_case_number": "",
                "total_connected_cases": 0,
                "duplicate_filings_flagged": 0,
                "disclaimer": "Case not found.",
                "connected_cases": [],
            }

        target_parties = db.query(Party).filter(Party.case_id == case_id).all()
        target_emails = {p.email.lower() for p in target_parties if p.email}
        target_names = {p.full_name.lower() for p in target_parties if p.full_name}

        other_cases = db.query(Case).filter(Case.id != case_id).all()
        related_results: List[Dict[str, Any]] = []

        for other in other_cases:
            can_view_other = PermissionService.is_user_authorized_for_case(db, other, current_user, "read")
            # For non-admin/non-authorized users, do NOT expose unauthorized cases' metadata or emails!
            if not can_view_other:
                continue

            other_parties = db.query(Party).filter(Party.case_id == other.id).all()
            matched_parties: List[str] = []

            for op in other_parties:
                if op.email and op.email.lower() in target_emails:
                    matched_parties.append(f"Matching party record ({op.party_type})")
                elif op.full_name and any(
                    tn in op.full_name.lower() or op.full_name.lower() in tn for tn in target_names
                ):
                    matched_parties.append(f"Similar party name: {op.full_name}")

            connection_reasons: List[str] = []
            is_possible_duplicate = False

            if matched_parties:
                connection_reasons.append(f"Shared party involvement: {', '.join(dict.fromkeys(matched_parties))}")

            if target_case.category == other.category:
                connection_reasons.append(f"Same case category: {target_case.category}")

            if matched_parties and target_case.category == other.category and (
                (target_case.title and other.title and target_case.title.lower() == other.title.lower())
                or (
                    target_case.description
                    and other.description
                    and target_case.description[:50].lower() == other.description[:50].lower()
                )
            ):
                is_possible_duplicate = True
                connection_reasons.append("Possible duplicate filing based on matching title/description and party records.")

            if connection_reasons:
                related_results.append({
                    "related_case_id": other.id,
                    "case_number": other.case_number,
                    "title": other.title,
                    "category": other.category,
                    "status": other.procedural_status,
                    "connection_reasons": connection_reasons,
                    "is_possible_duplicate": is_possible_duplicate,
                    "similarity_score": 0.88 if is_possible_duplicate else (0.75 if matched_parties else 0.45),
                    "access_restricted": False,
                    "action_advisory": "FLAGGED FOR HUMAN REGISTRY SCRUTINY. Automatic case merging is prohibited.",
                })

        return {
            "target_case_id": case_id,
            "target_case_number": target_case.case_number,
            "total_connected_cases": len(related_results),
            "duplicate_filings_flagged": len([r for r in related_results if r["is_possible_duplicate"]]),
            "disclaimer": (
                "Related case suggestions are restricted strictly to cases you are authorized to access. "
                "The platform never automatically merges cases or assumes identical outcomes."
            ),
            "connected_cases": related_results,
        }
