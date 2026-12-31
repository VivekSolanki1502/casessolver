from sqlalchemy import Column, String, DateTime, Text, ForeignKey
from datetime import datetime
import uuid
from backend.app.database import Base

class JudicialOrder(Base):
    __tablename__ = "judicial_orders"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    case_id = Column(String(36), ForeignKey("cases.id", ondelete="CASCADE"), nullable=False)
    judge_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    
    order_type = Column(String(50), nullable=False) # 'interim', 'directions', 'final_judgment', 'adjournment'
    order_title = Column(String(255), nullable=False)
    order_body = Column(Text, nullable=False)
    
    # Private judge notes (strictly visible ONLY to the presiding Judge)
    private_judge_notes = Column(Text, nullable=True)
    
    status = Column(String(50), default="draft") # 'draft', 'signed', 'recorded'
    digital_signature_hash = Column(String(64), nullable=True)
    recorded_at = Column(DateTime, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
