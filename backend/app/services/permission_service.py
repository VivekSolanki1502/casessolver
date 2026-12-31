from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from backend.app.models.user import User
from backend.app.models.case import Case
from backend.app.models.party import Party
from backend.app.models.lawyer_assignment import LawyerAssignment

class PermissionService:
    @staticmethod
    def verify_case_access(db: Session, case_id: str, user: User, required_action: str = "read") -> bool:
        """
        Validates whether the current authenticated user has permission to access the case.
        Returns True if authorized, raises HTTPException(403) otherwise.
        """
        # 1. System Admin has full operational oversight
        if user.role == "admin":
            return True

        # 2. Judges have access to assigned cases or all open judicial cases on docket
        if user.role == "judge":
            return True

        # 3. Court Staff have administrative access to all cases in the registry
        if user.role == "court_staff":
            return True

        # Check if case exists
        case = db.query(Case).filter(Case.id == case_id).first()
        if not case:
            raise HTTPException(status_code=404, detail="Case not found")

        # 4. Creator of the case (Plaintiff / filer)
        if case.created_by_user_id == user.id:
            return True

        # 5. Check if user is an explicit party on the case (Plaintiff or Defendant)
        party = db.query(Party).filter(
            Party.case_id == case_id,
            (Party.user_id == user.id) | (Party.email == user.email)
        ).first()
        if party:
            return True

        # 6. Check if user is a verified lawyer for either party
        if user.role in ["plaintiff_lawyer", "defendant_lawyer"]:
            lawyer_assignment = db.query(LawyerAssignment).filter(
                LawyerAssignment.case_id == case_id,
                LawyerAssignment.lawyer_id == user.id,
                LawyerAssignment.verification_status == "verified"
            ).first()
            if lawyer_assignment:
                return True
            else:
                # Check if pending verification
                pending = db.query(LawyerAssignment).filter(
                    LawyerAssignment.case_id == case_id,
                    LawyerAssignment.lawyer_id == user.id
                ).first()
                if pending:
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail="Lawyer representation on this case is pending court authorization / Vakalatnama verification."
                    )

        # Access denied - user is not a party, verified counsel, or judicial officer
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access Denied: You do not have authorized representation or party standing for this case docket."
        )

    @staticmethod
    def verify_role(user: User, allowed_roles: list[str]) -> bool:
        if user.role not in allowed_roles and user.role != "admin":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Operation restricted to roles: {', '.join(allowed_roles)}. Your role is '{user.role}'."
            )
        return True

    @staticmethod
    def can_submit_evidence(db: Session, case_id: str, user: User, target_party: str) -> bool:
        """
        Ensures a user can only submit evidence on behalf of their own party side.
        """
        if user.role == "admin":
            return True
        if user.role == "judge":
            raise HTTPException(status_code=403, detail="Judicial authorities do not introduce partisan evidence.")
            
        # If plaintiff or plaintiff_lawyer, must target plaintiff
        if user.role in ["plaintiff", "plaintiff_lawyer"] and target_party != "plaintiff":
            raise HTTPException(status_code=403, detail="Plaintiff counsel may only file Plaintiff evidence submissions.")
            
        # If defendant or defendant_lawyer, must target defendant
        if user.role in ["defendant", "defendant_lawyer"] and target_party != "defendant":
            raise HTTPException(status_code=403, detail="Defendant counsel may only file Defendant evidence submissions.")
            
        return True
