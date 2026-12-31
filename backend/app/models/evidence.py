from sqlalchemy import Column, String, Boolean, DateTime, Text, ForeignKey
from datetime import datetime
import uuid
from backend.app.database import Base

class Evidence(Base):
    __tablename__ = "evidence"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    case_id = Column(String(36), ForeignKey("cases.id", ondelete="CASCADE"), nullable=False)
    document_id = Column(String(36), ForeignKey("documents.id", ondelete="SET NULL"), nullable=True)
    uploader_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    
    party_type = Column(String(20), nullable=False) # 'plaintiff' or 'defendant'
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    category = Column(String(50), default="Documentary") # 'Documentary', 'Electronic', 'Testimonial', 'Physical'
    
    # Drafts vs formally submitted
    status = Column(String(30), default="formally_submitted") # 'draft', 'formally_submitted', 'admitted', 'rejected'
    hash_verified = Column(Boolean, default=False)
    evidence_tag = Column(String(50), nullable=True) # e.g. "Exhibit P-1", "Exhibit D-2"
    
    submitted_at = Column(DateTime, default=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow)
