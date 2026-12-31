from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime

class PartyCreate(BaseModel):
    party_type: str # 'plaintiff' or 'defendant'
    full_name: str
    email: EmailStr
    phone: Optional[str] = None
    address: Optional[str] = None

class PartyResponse(BaseModel):
    id: str
    case_id: str
    user_id: Optional[str] = None
    party_type: str
    full_name: str
    email: str
    phone: Optional[str] = None
    address: Optional[str] = None
    is_verified: bool
    service_status: str
    created_at: datetime

    class Config:
        from_attributes = True
