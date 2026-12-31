from sqlalchemy.orm import Session
from backend.app.models.audit_log import AuditLog
from backend.app.models.user import User
import json
from typing import Optional, Any
from backend.app.utils.logging_config import logger

class AuditService:
    @staticmethod
    def log_action(
        db: Session,
        action: str,
        resource_type: str,
        resource_id: Optional[str] = None,
        user: Optional[User] = None,
        case_id: Optional[str] = None,
        details: Optional[dict[str, Any]] = None,
        ip_address: str = "127.0.0.1"
    ) -> AuditLog:
        try:
            details_json = json.dumps(details) if details else None
            log_entry = AuditLog(
                user_id=user.id if user else None,
                user_email=user.email if user else "system",
                role=user.role if user else "system",
                case_id=case_id,
                action=action,
                resource_type=resource_type,
                resource_id=resource_id,
                details_json=details_json,
                ip_address=ip_address
            )
            db.add(log_entry)
            db.commit()
            db.refresh(log_entry)
            logger.info(f"[AUDIT] {action} on {resource_type}:{resource_id} by {user.email if user else 'system'}")
            return log_entry
        except Exception as e:
            logger.error(f"Failed to record audit log: {e}")
            db.rollback()
            return None
