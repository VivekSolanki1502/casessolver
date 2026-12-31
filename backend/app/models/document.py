from sqlalchemy import Column, String, Integer, Boolean, DateTime, Text, ForeignKey
from datetime import datetime
import uuid
from backend.app.database import Base

class Document(Base):
    __tablename__ = "documents"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    case_id = Column(String(36), ForeignKey("cases.id", ondelete="CASCADE"), nullable=False)
    uploader_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    
    title = Column(String(255), nullable=False)
    file_name = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)
    file_size = Column(Integer, nullable=False) # bytes
    file_type = Column(String(50), nullable=False) # 'application/pdf', 'image/png', etc.
    file_hash = Column(String(64), nullable=False) # SHA-256 cryptographic digest
    
    classification = Column(String(100), default="General Document") 
    # 'Plaint / Petition', 'Written Statement / Defense', 'Contract / Agreement', 'Bank Statement', 'Affidavit', 'Expert Report', 'Vakalatnama', 'Notice'
    
    extracted_text = Column(Text, nullable=True)
    is_ocr = Column(Boolean, default=False)
    page_count = Column(Integer, default=1)
    is_confidential = Column(Boolean, default=False)
    
    created_at = Column(DateTime, default=datetime.utcnow)
