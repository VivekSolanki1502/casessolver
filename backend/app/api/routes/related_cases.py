from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.dependencies import get_current_user
from backend.app.models.user import User
from backend.app.features.case_connection import CaseConnectionIntelligence
from backend.app.services.permission_service import PermissionService

router = APIRouter(prefix="/related-cases", tags=["Related Cases"])

@router.get("/{case_id}")
def get_related_cases(
    case_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    PermissionService.verify_case_access(db, case_id, current_user, "read")
    return CaseConnectionIntelligence.find_connected_cases(db, case_id, current_user)
