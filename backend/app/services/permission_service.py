from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session
from backend.app.models.user import User
from backend.app.models.case import Case
from backend.app.models.party import Party
from backend.app.models.document import Document
from backend.app.models.lawyer_assignment import LawyerAssignment


class PermissionService:
    @staticmethod
    def _get_case_or_404(db: Session, case_id: str) -> Case:
        case = db.query(Case).filter(Case.id == case_id).first()
        if not case:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found")
        return case

    @staticmethod
    def is_user_authorized_for_case(db: Session, case: Case, user: User, required_action: str = "read") -> bool:
        """Non-raising helper returning True if user has standing on the given Case."""
        if user.role == "admin":
            # Administrators oversee system configuration & registry assignment;
            # they are explicitly barred from judicial decision actions via route checks.
            return required_action != "judicial_order"

        if user.role == "judge":
            # Judges may access ONLY cases assigned to them.
            return bool(case.assigned_judge_id and case.assigned_judge_id == user.id)

        if user.role == "court_staff":
            # Court staff may access cases assigned to them or unassigned intake cases awaiting scrutiny.
            if required_action == "judicial_order":
                return False
            return case.assigned_staff_id is None or case.assigned_staff_id == user.id

        if required_action == "judicial_order":
            return False

        # Litigant: creator of the case
        if case.created_by_user_id == user.id:
            return True

        # Litigant: registered party on the case (by user_id or case-insensitive email match)
        user_email = (user.email or "").strip().lower()
        party = db.query(Party).filter(
            Party.case_id == case.id,
            (Party.user_id == user.id) | (func.lower(Party.email) == user_email),
        ).first()
        if party:
            return True

        # Lawyers: ONLY verified representation assignments AND verified user accounts
        if user.role in {"plaintiff_lawyer", "defendant_lawyer"}:
            assignment = db.query(LawyerAssignment).filter(
                LawyerAssignment.case_id == case.id,
                LawyerAssignment.lawyer_id == user.id,
                LawyerAssignment.verification_status == "verified",
            ).first()
            if assignment and user.is_verified:
                return True

        return False

    @staticmethod
    def verify_case_access(db: Session, case_id: str, user: User, required_action: str = "read") -> Case:
        """
        Validates whether the current authenticated user is authorized for the case.
        Returns the Case object if authorized; raises 404/403 otherwise.
        """
        case = PermissionService._get_case_or_404(db, case_id)

        if PermissionService.is_user_authorized_for_case(db, case, user, required_action):
            return case

        if user.role == "judge" and case.assigned_judge_id != user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access Denied: You are not the assigned presiding judge for this case docket.",
            )

        if user.role == "court_staff" and case.assigned_staff_id not in {None, user.id}:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access Denied: This case docket is assigned to another court registry officer.",
            )

        if user.role in {"plaintiff_lawyer", "defendant_lawyer"}:
            pending = db.query(LawyerAssignment).filter(
                LawyerAssignment.case_id == case_id,
                LawyerAssignment.lawyer_id == user.id,
            ).first()
            if pending and pending.verification_status != "verified":
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Lawyer representation on this case is pending court authorization / Vakalatnama verification.",
                )
            if pending and not user.is_verified:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Your Bar Council enrollment is pending registry verification.",
                )

        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access Denied: You do not have authorized representation or party standing for this case docket.",
        )

    @staticmethod
    def verify_role(user: User, allowed_roles: list[str], allow_admin: bool = True) -> bool:
        if user.role in allowed_roles:
            return True
        if allow_admin and user.role == "admin":
            return True
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Operation restricted to roles: {', '.join(allowed_roles)}. Your role is '{user.role}'.",
        )

    @staticmethod
    def can_view_document(db: Session, doc: Document, user: User) -> bool:
        """Determines whether a user authorized on the case may inspect a specific document."""
        if not doc.is_confidential:
            return True
        if doc.uploader_id == user.id:
            return True
        if user.role in {"judge", "court_staff", "admin"}:
            return True
        return False

    @staticmethod
    def can_submit_evidence(db: Session, case_id: str, user: User, target_party: str) -> bool:
        """Ensures a user can only submit evidence on behalf of their own authorized side."""
        PermissionService.verify_case_access(db, case_id, user, "write")

        if target_party not in {"plaintiff", "defendant"}:
            raise HTTPException(status_code=400, detail="party_type must be 'plaintiff' or 'defendant'.")

        if user.role == "judge":
            raise HTTPException(status_code=403, detail="Judicial authorities do not introduce partisan evidence.")
        if user.role == "admin":
            raise HTTPException(status_code=403, detail="System administrators do not submit case evidence.")
        if user.role in {"plaintiff", "plaintiff_lawyer"} and target_party != "plaintiff":
            raise HTTPException(status_code=403, detail="Plaintiff side may only file Plaintiff evidence submissions.")
        if user.role in {"defendant", "defendant_lawyer"} and target_party != "defendant":
            raise HTTPException(status_code=403, detail="Defendant side may only file Defendant evidence submissions.")

        # Verify lawyer assignment matches target_party
        if user.role in {"plaintiff_lawyer", "defendant_lawyer"}:
            assignment = db.query(LawyerAssignment).filter(
                LawyerAssignment.case_id == case_id,
                LawyerAssignment.lawyer_id == user.id,
                LawyerAssignment.verification_status == "verified",
                LawyerAssignment.party_type == target_party,
            ).first()
            if not assignment:
                raise HTTPException(
                    status_code=403,
                    detail="Counsel is not authorized to submit evidence for the requested party side.",
                )

        # Verify litigant party membership matches target_party (unless creator filing as plaintiff)
        if user.role in {"plaintiff", "defendant"}:
            case = PermissionService._get_case_or_404(db, case_id)
            user_email = (user.email or "").strip().lower()
            party = db.query(Party).filter(
                Party.case_id == case_id,
                Party.party_type == target_party,
                (Party.user_id == user.id) | (func.lower(Party.email) == user_email),
            ).first()
            if not party and not (case.created_by_user_id == user.id and target_party == "plaintiff"):
                raise HTTPException(
                    status_code=403,
                    detail="You may only submit evidence for your registered party side on this case.",
                )

        return True
