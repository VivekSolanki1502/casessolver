from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.dependencies import get_current_user
from backend.app.models.user import User
from backend.app.features.readiness_checker import CaseReadinessChecker
from backend.app.services.permission_service import PermissionService

router = APIRouter(prefix="/readiness", tags=["Case Readiness"])

@router.get("/{case_id}")
def check_readiness(
    case_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    PermissionService.verify_case_access(db, case_id, current_user, "read")
    return CaseReadinessChecker.evaluate_case_readiness(db, case_id)
