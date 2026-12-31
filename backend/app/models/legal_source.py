from sqlalchemy import Column, String, Integer, DateTime, Text, ForeignKey
from datetime import datetime
import uuid
from backend.app.database import Base

class LegalSource(Base):
    __tablename__ = "legal_sources"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    case_id = Column(String(36), ForeignKey("cases.id", ondelete="CASCADE"), nullable=False)
    
    title = Column(String(255), nullable=False) # e.g. "Indian Contract Act, 1872 - Section 73" or "Tata Cellular v. Union of India"
    citation = Column(String(100), nullable=False) # e.g. "(1994) 6 SCC 651"
    court = Column(String(100), default="Supreme Court of India")
    jurisdiction = Column(String(50), default="India")
    year = Column(Integer, default=1994)
    
    # Authority classification
    # 'binding', 'persuasive', 'commentary', 'unverified', 'overruled'
    authority_type = Column(String(50), default="binding")
    
    relevant_passage = Column(Text, nullable=True)
    claim_supported = Column(String(255), nullable=True)
    source_url = Column(String(500), nullable=True) # e.g. IndianKanoon or Supreme Court e-SCR link
    verification_status = Column(String(50), default="verified") # 'verified', 'flagged_unverified', 'overruled', 'missing_context'
    verification_notes = Column(Text, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
