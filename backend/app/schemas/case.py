from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime
from backend.app.schemas.party import PartyResponse
from backend.app.schemas.evidence import EvidenceResponse
from backend.app.schemas.document import DocumentResponse

class CaseCreate(BaseModel):
    title: str
    category: str
    description: Optional[str] = None
    relief_sought: Optional[str] = None
    initial_allegations: Optional[str] = None
    court_name: Optional[str] = "High Court of Delhi - Commercial Division"
    jurisdiction: Optional[str] = "Civil Appellate"
    
    # Opposing party details
    defendant_name: str
    defendant_email: EmailStr
    defendant_phone: Optional[str] = None
    defendant_address: Optional[str] = None
    
    # Optional lawyer detail
    lawyer_email: Optional[EmailStr] = None
    lawyer_bar_id: Optional[str] = None

class CaseUpdate(BaseModel):
    title: Optional[str] = None
    category: Optional[str] = None
    description: Optional[str] = None
    procedural_status: Optional[str] = None
    relief_sought: Optional[str] = None
    assigned_judge_id: Optional[str] = None
    assigned_staff_id: Optional[str] = None

class CaseResponse(BaseModel):
    id: str
    case_number: str
    title: str
    category: str
    description: Optional[str] = None
    filing_date: datetime
    procedural_status: str
    is_demo: bool
    court_name: str
    jurisdiction: str
    relief_sought: Optional[str] = None
    initial_allegations: Optional[str] = None
    assigned_judge_id: Optional[str] = None
    assigned_staff_id: Optional[str] = None
    created_by_user_id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class CaseDetailResponse(CaseResponse):
    parties: List[PartyResponse] = []
    evidence_items: List[EvidenceResponse] = []
    documents: List[DocumentResponse] = []
    lawyer_representation: Optional[dict] = None
    readiness_score: Optional[int] = 0
