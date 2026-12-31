from sqlalchemy import Column, String, Integer, DateTime, Text, ForeignKey
from datetime import datetime
import uuid
from backend.app.database import Base

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    recipient_email = Column(String(255), nullable=False)
    recipient_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    case_id = Column(String(36), ForeignKey("cases.id", ondelete="CASCADE"), nullable=True)
    
    event_type = Column(String(100), nullable=False)
    # 'case_registration', 'new_evidence_submitted', 'response_received', 'document_requested', 'hearing_scheduled', 'status_changed', 'order_recorded'
    
    subject = Column(String(255), nullable=False)
    body_html = Column(Text, nullable=False)
    
    delivery_status = Column(String(50), default="sent") # 'queued', 'sent', 'delivered', 'failed'
    idempotency_key = Column(String(100), unique=True, nullable=True)
    retry_count = Column(Integer, default=0)
    error_message = Column(Text, nullable=True)
    
    sent_at = Column(DateTime, default=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow)
