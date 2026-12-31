from sqlalchemy import Column, String, DateTime, ForeignKey
from datetime import datetime
import uuid
from backend.app.database import Base

class LawyerAssignment(Base):
    __tablename__ = "lawyer_assignments"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    case_id = Column(String(36), ForeignKey("cases.id", ondelete="CASCADE"), nullable=False)
    lawyer_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    party_type = Column(String(20), nullable=False) # 'plaintiff' or 'defendant'
    bar_council_id = Column(String(100), nullable=False)
    verification_status = Column(String(50), default="pending") # 'pending', 'verified', 'rejected', 'revoked'
    power_of_attorney_doc_id = Column(String(36), nullable=True) # Vakalatnama doc id
    assigned_at = Column(DateTime, default=datetime.utcnow)
    verified_at = Column(DateTime, nullable=True)
    verified_by = Column(String(36), ForeignKey("users.id"), nullable=True) # Staff/Judge who verified
