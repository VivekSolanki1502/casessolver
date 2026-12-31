from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey
from datetime import datetime
import uuid
from backend.app.database import Base

class Party(Base):
    __tablename__ = "parties"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    case_id = Column(String(36), ForeignKey("cases.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=True) # Linked authenticated user if registered
    party_type = Column(String(20), nullable=False) # 'plaintiff' or 'defendant'
    full_name = Column(String(255), nullable=False)
    email = Column(String(255), nullable=False)
    phone = Column(String(50), nullable=True)
    address = Column(String(255), nullable=True)
    is_verified = Column(Boolean, default=False)
    service_status = Column(String(50), default="Notice Dispatched") # 'Notice Dispatched', 'Service Acknowledged', 'Refused', 'Formal Service Complete'
    
    created_at = Column(DateTime, default=datetime.utcnow)
