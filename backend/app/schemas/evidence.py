from pydantic import BaseModel, ConfigDict
from typing import Literal, Optional
from datetime import datetime
from backend.app.schemas.document import DocumentResponse


class EvidenceCreate(BaseModel):
    case_id: str
    document_id: Optional[str] = None
    party_type: Literal["plaintiff", "defendant"]
    title: str
    description: Optional[str] = None
    category: Literal["Documentary", "Electronic", "Testimonial", "Physical"] = "Documentary"
    status: Literal["draft", "formally_submitted"] = "formally_submitted"
    evidence_tag: Optional[str] = None


class EvidenceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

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


class EvidenceVerifyRequest(BaseModel):
    evidence_id: str
    action: Literal["admit", "reject"]
    notes: Optional[str] = None
