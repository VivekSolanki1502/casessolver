from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime

class NotificationResponse(BaseModel):
    id: str
    recipient_email: str
    recipient_id: Optional[str] = None
    case_id: Optional[str] = None
    event_type: str
    subject: str
    body_html: str
    delivery_status: str
    retry_count: int
    error_message: Optional[str] = None
    sent_at: datetime
    created_at: datetime

    class Config:
        from_attributes = True

class EmailSettingsResponse(BaseModel):
    provider: str
    smtp_host: Optional[str] = None
    smtp_port: int
    smtp_user_masked: Optional[str] = None
    is_password_set: bool
    from_email: str
    from_name: str
    status: str # 'Active', 'Development Test Mode', 'Misconfigured'

class EmailSettingsUpdate(BaseModel):
    provider: str # 'smtp', 'resend', 'sendgrid', 'test_mode'
    smtp_host: Optional[str] = None
    smtp_port: Optional[int] = 587
    smtp_user: Optional[str] = None
    smtp_password: Optional[str] = None
    from_email: Optional[str] = None
    from_name: Optional[str] = None

class SendTestEmailRequest(BaseModel):
    recipient_email: EmailStr
    subject: Optional[str] = "NyayaFlow Test Notification"
