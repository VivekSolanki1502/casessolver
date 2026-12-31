from sqlalchemy import Column, String, DateTime, Text, ForeignKey
from datetime import datetime
import uuid
from backend.app.database import Base

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    user_email = Column(String(255), nullable=True)
    role = Column(String(50), nullable=True)
    case_id = Column(String(36), ForeignKey("cases.id", ondelete="SET NULL"), nullable=True)
    
    action = Column(String(100), nullable=False) # e.g. "VIEW_CASE", "UPLOAD_EVIDENCE", "SUBMIT_RESPONSE", "RECORD_ORDER", "VERIFY_LAWYER"
    resource_type = Column(String(50), nullable=False) # "case", "document", "evidence", "order", "user"
    resource_id = Column(String(100), nullable=True)
    details_json = Column(Text, nullable=True)
    ip_address = Column(String(50), default="127.0.0.1")
    
    timestamp = Column(DateTime, default=datetime.utcnow)
