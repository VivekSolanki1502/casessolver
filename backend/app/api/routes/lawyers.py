from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime
from backend.app.database import get_db
from backend.app.models.lawyer_assignment import LawyerAssignment
from backend.app.models.user import User
from backend.app.dependencies import get_current_user, require_role
from backend.app.services.permission_service import PermissionService
from backend.app.services.audit_service import AuditService

router = APIRouter(prefix="/lawyers", tags=["Lawyers"])

@router.get("/case/{case_id}")
def get_case_lawyers(case_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    PermissionService.verify_case_access(db, case_id, current_user, "read")
    assignments = db.query(LawyerAssignment).filter(LawyerAssignment.case_id == case_id).all()
    results = []
    for la in assignments:
        lawyer = db.query(User).filter(User.id == la.lawyer_id).first()
        results.append({
            "id": la.id,
            "case_id": la.case_id,
            "lawyer_id": la.lawyer_id,
            "lawyer_name": lawyer.full_name if lawyer else "Unknown Counsel",
            "lawyer_email": lawyer.email if lawyer else "",
            "party_type": la.party_type,
            "bar_council_id": la.bar_council_id,
            "verification_status": la.verification_status,
            "assigned_at": la.assigned_at,
            "verified_at": la.verified_at
        })
    return results

@router.post("/assign")
def request_lawyer_representation(
    case_id: str,
    party_type: str,
    bar_council_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    PermissionService.verify_case_access(db, case_id, current_user, "write")

    assignment = LawyerAssignment(
        case_id=case_id,
        lawyer_id=current_user.id,
        party_type=party_type,
        bar_council_id=bar_council_id,
        verification_status="verified" if current_user.is_verified else "pending"
    )
    db.add(assignment)
    db.commit()
    db.refresh(assignment)

    AuditService.log_action(
        db=db,
        action="REQUEST_REPRESENTATION",
        resource_type="lawyer_assignment",
        resource_id=assignment.id,
        user=current_user,
        case_id=case_id,
        details={"bar_council_id": bar_council_id, "party_type": party_type}
    )

    return {"message": "Representation filing recorded. Verification status: " + assignment.verification_status, "assignment_id": assignment.id}

@router.post("/{assignment_id}/verify")
def verify_lawyer_assignment(
    assignment_id: str,
    status_decision: str, # 'verified' or 'rejected'
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["court_staff", "admin", "judge"]))
):
    assignment = db.query(LawyerAssignment).filter(LawyerAssignment.id == assignment_id).first()
    if not assignment:
        raise HTTPException(status_code=404, detail="Representation assignment record not found")

    assignment.verification_status = status_decision
    if status_decision == "verified":
        assignment.verified_at = datetime.utcnow()
        assignment.verified_by = current_user.id
    db.commit()

    AuditService.log_action(
        db=db,
        action="AUTHORIZE_LAWYER_REPRESENTATION",
        resource_type="lawyer_assignment",
        resource_id=assignment.id,
        user=current_user,
        case_id=assignment.case_id,
        details={"status_decision": status_decision}
    )

    return {"message": f"Counsel representation status set to '{status_decision}'", "assignment_id": assignment.id}
