from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.dependencies import get_current_user
from backend.app.models.user import User
from backend.app.features.evidence_graph import EvidenceGraphService
from backend.app.services.permission_service import PermissionService

router = APIRouter(prefix="/evidence-graph", tags=["Evidence Graph"])

@router.get("/{case_id}")
def get_evidence_graph(
    case_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    PermissionService.verify_case_access(db, case_id, current_user, "read")
    return EvidenceGraphService.build_case_graph(db, case_id, current_user)
