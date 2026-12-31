from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
from backend.app.database import get_db
from backend.app.config import settings
from backend.app.schemas.notification import (
    NotificationResponse, EmailSettingsResponse, EmailSettingsUpdate, SendTestEmailRequest
)
from backend.app.models.notification import Notification
from backend.app.models.user import User
from backend.app.dependencies import get_current_user, require_role
from backend.app.services.email_service import EmailService
from backend.app.services.audit_service import AuditService

router = APIRouter(prefix="/notifications", tags=["Notifications"])

@router.get("", response_model=List[NotificationResponse])
def get_notifications(
    case_id: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Admins & Court Staff can see all email logs
    if current_user.role in ["admin", "court_staff"]:
        query = db.query(Notification)
        if case_id:
            query = query.filter(Notification.case_id == case_id)
        return query.order_by(Notification.created_at.desc()).limit(100).all()

    # Individual users see notifications addressed to their email or recipient_id
    query = db.query(Notification).filter(
        (Notification.recipient_email == current_user.email) |
        (Notification.recipient_id == current_user.id)
    )
    if case_id:
        query = query.filter(Notification.case_id == case_id)
    return query.order_by(Notification.created_at.desc()).limit(50).all()

@router.get("/settings", response_model=EmailSettingsResponse)
def get_email_settings(current_user: User = Depends(require_role(["admin", "court_staff"]))):
    # Masks passwords and secrets
    is_password_set = bool(settings.SMTP_PASSWORD and len(settings.SMTP_PASSWORD) > 0)
    user_masked = None
    if settings.SMTP_USER:
        if len(settings.SMTP_USER) > 4:
            user_masked = settings.SMTP_USER[:2] + "****" + settings.SMTP_USER[-2:]
        else:
            user_masked = "****"

    status_str = "Active" if (settings.EMAIL_PROVIDER == "smtp" and is_password_set) else "Development Test Mode"

    return {
        "provider": settings.EMAIL_PROVIDER,
        "smtp_host": settings.SMTP_HOST,
        "smtp_port": settings.SMTP_PORT,
        "smtp_user_masked": user_masked,
        "is_password_set": is_password_set,
        "from_email": settings.SMTP_FROM_EMAIL,
        "from_name": settings.SMTP_FROM_NAME,
        "status": status_str
    }

@router.post("/send-test")
def send_test_email(
    req: SendTestEmailRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "court_staff"]))
):
    notif = EmailService.send_notification(
        db=db,
        recipient_email=req.recipient_email,
        subject=req.subject or "NyayaFlow Test Transmission",
        body_text=f"This is a verified test transmission from NyayaFlow Judicial Platform initiated by {current_user.full_name} ({current_user.role}). Delivery configuration is operating properly.",
        event_type="test_email",
        idempotency_key=f"test_{datetime.utcnow().timestamp()}"
    )

    AuditService.log_action(
        db=db,
        action="SEND_TEST_EMAIL",
        resource_type="notification",
        resource_id=notif.id,
        user=current_user,
        details={"recipient": req.recipient_email, "delivery_status": notif.delivery_status}
    )

    return {
        "message": "Test notification processed",
        "notification_id": notif.id,
        "delivery_status": notif.delivery_status,
        "recipient": notif.recipient_email,
        "error_message": notif.error_message
    }
