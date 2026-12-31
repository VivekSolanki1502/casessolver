from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserResponse"

class TokenData(BaseModel):
    user_id: Optional[str] = None
    role: Optional[str] = None

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    role: str # 'plaintiff', 'defendant', 'plaintiff_lawyer', 'defendant_lawyer', 'judge', 'court_staff', 'admin'
    phone: Optional[str] = None
    bar_registration_number: Optional[str] = None
    court_division: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    full_name: str
    role: str
    phone: Optional[str] = None
    bar_registration_number: Optional[str] = None
    court_division: Optional[str] = None
    is_verified: bool
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True

class LawyerVerificationRequest(BaseModel):
    lawyer_id: str
    status: str # 'verified' or 'rejected'
    notes: Optional[str] = None

Token.model_rebuild()
