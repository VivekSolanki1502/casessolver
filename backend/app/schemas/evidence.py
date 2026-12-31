from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from backend.app.schemas.document import DocumentResponse

class EvidenceCreate(BaseModel):
    case_id: str
    document_id: Optional[str] = None
    party_type: str # 'plaintiff' or 'defendant'
    title: str
    description: Optional[str] = None
    category: str = "Documentary" # 'Documentary', 'Electronic', 'Testimonial', 'Physical'
    status: str = "formally_submitted" # 'draft' or 'formally_submitted'
    evidence_tag: Optional[str] = None

class EvidenceResponse(BaseModel):
    id: str
    case_id: str
    document_id: Optional[str] = None
    uploader_id: str
    party_type: str
    title: str
    description: Optional[str] = None
    category: str
    status: str
    hash_verified: bool
    evidence_tag: Optional[str] = None
    submitted_at: datetime
    created_at: datetime
    document: Optional[DocumentResponse] = None

    class Config:
        from_attributes = True

class EvidenceVerifyRequest(BaseModel):
    evidence_id: str
    action: str # 'admit' or 'reject'
    notes: Optional[str] = None
