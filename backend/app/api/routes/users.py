from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from backend.app.database import get_db
from backend.app.schemas.auth import UserResponse, LawyerVerificationRequest
from backend.app.models.user import User
from backend.app.dependencies import get_current_user, require_role
from backend.app.services.audit_service import AuditService

router = APIRouter(prefix="/users", tags=["Users"])

@router.get("", response_model=List[UserResponse])
def get_users(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # Admin & Court Staff can view all users, others only view lawyers
    if current_user.role in ["admin", "court_staff", "judge"]:
        return db.query(User).all()
    return db.query(User).filter(User.role.in_(["plaintiff_lawyer", "defendant_lawyer"])).all()

@router.post("/verify-lawyer")
def verify_lawyer(
    req: LawyerVerificationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["court_staff", "admin", "judge"]))
):
    lawyer = db.query(User).filter(User.id == req.lawyer_id).first()
    if not lawyer or lawyer.role not in ["plaintiff_lawyer", "defendant_lawyer"]:
        raise HTTPException(status_code=404, detail="Lawyer account not found")

    lawyer.is_verified = (req.status == "verified")
    db.commit()

    AuditService.log_action(
        db=db,
        action="VERIFY_LAWYER_BAR",
        resource_type="user",
        resource_id=lawyer.id,
        user=current_user,
        details={"status": req.status, "lawyer_email": lawyer.email, "notes": req.notes}
    )

    return {"message": f"Lawyer verification status updated to '{req.status}'", "lawyer_id": lawyer.id, "is_verified": lawyer.is_verified}
