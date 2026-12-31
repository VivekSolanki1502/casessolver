from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import List, Optional
from backend.app.database import get_db
from backend.app.schemas.case import CaseCreate, CaseResponse, CaseDetailResponse
from backend.app.models.case import Case
from backend.app.models.party import Party
from backend.app.models.evidence import Evidence
from backend.app.models.document import Document
from backend.app.models.user import User
from backend.app.dependencies import get_current_user, require_role
from backend.app.services.case_service import CaseService
from backend.app.services.permission_service import PermissionService
from backend.app.services.notification_service import NotificationService
from backend.app.services.audit_service import AuditService
from backend.app.features.readiness_checker import CaseReadinessChecker

router = APIRouter(prefix="/cases", tags=["Cases"])

VALID_STATUSES = [
    "Draft", "Submitted", "Awaiting Review", "Awaiting Response",
    "Evidence Submission", "Under Judicial Review", "Order Recorded", "Closed",
]


class CaseAssignRequest(BaseModel):
    assigned_judge_id: Optional[str] = None
    assigned_staff_id: Optional[str] = None


@router.get("", response_model=List[CaseResponse])
def list_cases(
    search: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return CaseService.get_cases_for_user(db, current_user, search, category, status)


@router.post("", response_model=CaseResponse)
def create_case(
    case_in: CaseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    PermissionService.verify_role(current_user, ["plaintiff", "plaintiff_lawyer", "court_staff", "admin"])
    return CaseService.create_case(db, case_in, current_user)


@router.get("/{case_id}", response_model=CaseDetailResponse)
def get_case(
    case_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    case = PermissionService.verify_case_access(db, case_id, current_user, "read")

    parties = db.query(Party).filter(Party.case_id == case_id).all()
    evidence_items = db.query(Evidence).filter(Evidence.case_id == case_id).all()
    all_docs = db.query(Document).filter(Document.case_id == case_id).all()
    visible_docs = [d for d in all_docs if PermissionService.can_view_document(db, d, current_user)]

    readiness_eval = CaseReadinessChecker.evaluate_case_readiness(db, case_id)

    AuditService.log_action(
        db=db,
        action="VIEW_CASE",
        resource_type="case",
        resource_id=case_id,
        user=current_user,
        case_id=case_id,
    )

    return {
        "id": case.id,
        "case_number": case.case_number,
        "title": case.title,
        "category": case.category,
        "description": case.description,
        "filing_date": case.filing_date,
        "procedural_status": case.procedural_status,
        "is_demo": case.is_demo,
        "court_name": case.court_name,
        "jurisdiction": case.jurisdiction,
        "relief_sought": case.relief_sought,
        "initial_allegations": case.initial_allegations,
        "assigned_judge_id": case.assigned_judge_id,
        "assigned_staff_id": case.assigned_staff_id,
        "created_by_user_id": case.created_by_user_id,
        "created_at": case.created_at,
        "updated_at": case.updated_at,
        "parties": parties,
        "evidence_items": evidence_items,
        "documents": visible_docs,
        "readiness_score": readiness_eval.get("readiness_score", 0),
    }


@router.patch("/{case_id}/status", response_model=CaseResponse)
def update_case_status(
    case_id: str,
    new_status: str = Query(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["judge", "court_staff", "admin"])),
):
    case = PermissionService.verify_case_access(db, case_id, current_user, "write")
    if new_status not in VALID_STATUSES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid procedural status. Permitted: {', '.join(VALID_STATUSES)}",
        )

    old_status = case.procedural_status
    case.procedural_status = new_status
    db.commit()
    db.refresh(case)

    if old_status != new_status:
        NotificationService.notify_status_change(db, case, old_status, new_status)

    AuditService.log_action(
        db=db,
        action="UPDATE_CASE_STATUS",
        resource_type="case",
        resource_id=case_id,
        user=current_user,
        case_id=case_id,
        details={"old_status": old_status, "new_status": new_status},
    )
    return case


@router.post("/{case_id}/assign", response_model=CaseResponse)
def assign_case_officers(
    case_id: str,
    req: CaseAssignRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["court_staff", "admin"])),
):
    case = PermissionService.verify_case_access(db, case_id, current_user, "write")

    if req.assigned_judge_id is not None:
        judge = db.query(User).filter(User.id == req.assigned_judge_id, User.role == "judge", User.is_active.is_(True)).first()
        if not judge:
            raise HTTPException(status_code=404, detail="Active judge account not found.")
        case.assigned_judge_id = judge.id

    if req.assigned_staff_id is not None:
        staff = db.query(User).filter(User.id == req.assigned_staff_id, User.role == "court_staff", User.is_active.is_(True)).first()
        if not staff:
            raise HTTPException(status_code=404, detail="Active court staff account not found.")
        case.assigned_staff_id = staff.id

    db.commit()
    db.refresh(case)

    AuditService.log_action(
        db=db,
        action="ASSIGN_CASE_OFFICERS",
        resource_type="case",
        resource_id=case_id,
        user=current_user,
        case_id=case_id,
        details={
            "assigned_judge_id": case.assigned_judge_id,
            "assigned_staff_id": case.assigned_staff_id,
        },
    )
    return case
