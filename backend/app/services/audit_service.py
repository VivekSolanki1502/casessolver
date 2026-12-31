import json
from datetime import datetime, timezone
from typing import Optional, Any
from sqlalchemy.orm import Session
from backend.app.models.audit_log import AuditLog
from backend.app.models.user import User
from backend.app.utils.logging_config import logger

_SENSITIVE_KEYS = {
    "password", "hashed_password", "token", "access_token",
    "secret", "secret_key", "api_key", "gemini_api_key", "smtp_password",
    "extracted_text", "order_body", "private_judge_notes",
}


def _sanitize_details(details: Optional[dict[str, Any]]) -> Optional[dict[str, Any]]:
    if not details:
        return None
    cleaned: dict[str, Any] = {}
    for k, v in details.items():
        if k.lower() in _SENSITIVE_KEYS:
            cleaned[k] = "[REDACTED]"
        elif isinstance(v, str) and len(v) > 300:
            cleaned[k] = v[:300] + "..."
        else:
            cleaned[k] = v
    return cleaned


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
        ip_address: str = "127.0.0.1",
    ) -> Optional[AuditLog]:
        try:
            safe_details = _sanitize_details(details)
            details_json = json.dumps(safe_details) if safe_details else None
            log_entry = AuditLog(
                user_id=user.id if user else None,
                user_email=user.email if user else "system",
                role=user.role if user else "system",
                case_id=case_id,
                action=action,
                resource_type=resource_type,
                resource_id=resource_id,
                details_json=details_json,
                ip_address=ip_address,
                timestamp=datetime.now(timezone.utc),
            )
            db.add(log_entry)
            db.commit()
            db.refresh(log_entry)
            logger.info(f"[AUDIT] {action} on {resource_type}:{resource_id} by role={user.role if user else 'system'}")
            return log_entry
        except Exception as e:
            logger.error(f"Failed to record audit log: {type(e).__name__}")
            db.rollback()
            return None
