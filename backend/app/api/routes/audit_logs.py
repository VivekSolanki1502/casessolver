from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models.audit_log import AuditLog
from backend.app.models.user import User
from backend.app.dependencies import require_role
from backend.app.services.case_service import CaseService
from backend.app.services.permission_service import PermissionService

router = APIRouter(prefix="/audit-logs", tags=["Audit Logs"])


@router.get("")
def get_audit_logs(
    case_id: Optional[str] = Query(None),
    action: Optional[str] = Query(None),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "court_staff", "judge"])),
):
    query = db.query(AuditLog)

    if case_id:
        PermissionService.verify_case_access(db, case_id, current_user, "read")
        query = query.filter(AuditLog.case_id == case_id)
    elif current_user.role != "admin":
        # Non-admin judges & court staff see logs ONLY for their authorized cases (and own actions)
        authorized_case_ids = [c.id for c in CaseService.get_cases_for_user(db, current_user)]
        if authorized_case_ids:
            query = query.filter(
                (AuditLog.case_id.in_(authorized_case_ids)) | (AuditLog.user_id == current_user.id)
            )
        else:
            query = query.filter(AuditLog.user_id == current_user.id)

    if action:
        query = query.filter(AuditLog.action == action)

    logs = query.order_by(AuditLog.timestamp.desc()).limit(limit).all()
    return [
        {
            "id": l.id,
            "user_id": l.user_id,
            "user_email": l.user_email,
            "role": l.role,
            "case_id": l.case_id,
            "action": l.action,
            "resource_type": l.resource_type,
            "resource_id": l.resource_id,
            "details_json": l.details_json,
            "ip_address": l.ip_address,
            "timestamp": l.timestamp,
        }
        for l in logs
    ]
