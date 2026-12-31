from sqlalchemy import Column, String, Boolean, DateTime, Text, ForeignKey
from datetime import datetime
import uuid
from backend.app.database import Base

class Case(Base):
    __tablename__ = "cases"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    case_number = Column(String(50), unique=True, index=True, nullable=False) # e.g. NF-2026-0814
    title = Column(String(255), nullable=False)
    category = Column(String(100), nullable=False) # 'Commercial Dispute', 'Civil Property', 'Criminal Revision', 'Constitutional / Writ', 'Family & Succession'
    description = Column(Text, nullable=True)
    filing_date = Column(DateTime, default=datetime.utcnow)
    
    # Procedural status
    # 'Draft', 'Submitted', 'Awaiting Review', 'Awaiting Response', 'Evidence Submission', 'Under Judicial Review', 'Order Recorded', 'Closed'
    procedural_status = Column(String(50), default="Submitted", nullable=False)
    
    is_demo = Column(Boolean, default=False)
    court_name = Column(String(255), default="High Court of Delhi - Commercial Division")
    jurisdiction = Column(String(100), default="Civil Appellate")
    relief_sought = Column(Text, nullable=True)
    initial_allegations = Column(Text, nullable=True)
    
    assigned_judge_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    assigned_staff_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    created_by_user_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
