from sqlalchemy import Column, String, DateTime, Text, ForeignKey
from datetime import datetime
import uuid
from backend.app.database import Base

class Hearing(Base):
    __tablename__ = "hearings"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    case_id = Column(String(36), ForeignKey("cases.id", ondelete="CASCADE"), nullable=False)
    judge_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    
    hearing_date = Column(DateTime, nullable=False)
    purpose = Column(String(255), nullable=False) # e.g. "Admission Hearing", "Cross Examination", "Framing of Issues", "Final Arguments"
    courtroom = Column(String(100), default="Courtroom 4B")
    status = Column(String(50), default="scheduled") # 'scheduled', 'completed', 'adjourned', 'cancelled'
    adjournment_reason = Column(String(255), nullable=True)
    summary_of_proceedings = Column(Text, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
