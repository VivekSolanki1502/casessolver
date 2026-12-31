from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime
from pydantic import BaseModel
from typing import List, Optional
from backend.app.database import get_db
from backend.app.models.hearing import Hearing
from backend.app.models.case import Case
from backend.app.models.user import User
from backend.app.dependencies import get_current_user, require_role
from backend.app.services.permission_service import PermissionService
from backend.app.services.audit_service import AuditService

router = APIRouter(prefix="/hearings", tags=["Hearings"])

class HearingCreate(BaseModel):
    case_id: str
    hearing_date: datetime
    purpose: str
    courtroom: Optional[str] = "Courtroom 4B"

@router.get("/case/{case_id}")
def get_case_hearings(case_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    PermissionService.verify_case_access(db, case_id, current_user, "read")
    return db.query(Hearing).filter(Hearing.case_id == case_id).order_by(Hearing.hearing_date.asc()).all()

@router.post("")
def schedule_hearing(
    hearing_in: HearingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["judge", "court_staff", "admin"]))
):
    case = db.query(Case).filter(Case.id == hearing_in.case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    hearing = Hearing(
        case_id=hearing_in.case_id,
        judge_id=current_user.id if current_user.role == "judge" else case.assigned_judge_id,
        hearing_date=hearing_in.hearing_date,
        purpose=hearing_in.purpose,
        courtroom=hearing_in.courtroom or "Courtroom 4B",
        status="scheduled"
    )
    db.add(hearing)
    db.commit()
    db.refresh(hearing)

    AuditService.log_action(
        db=db,
        action="SCHEDULE_HEARING",
        resource_type="hearing",
        resource_id=hearing.id,
        user=current_user,
        case_id=case.id,
        details={"hearing_date": str(hearing.hearing_date), "purpose": hearing.purpose}
    )

    return hearing
