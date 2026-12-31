from sqlalchemy import Column, String, Boolean, DateTime
from datetime import datetime
import uuid
from backend.app.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    role = Column(String(50), nullable=False, default="plaintiff") 
    # Roles: 'plaintiff', 'defendant', 'plaintiff_lawyer', 'defendant_lawyer', 'judge', 'court_staff', 'admin'
    
    phone = Column(String(50), nullable=True)
    bar_registration_number = Column(String(100), nullable=True) # for lawyers
    court_division = Column(String(100), nullable=True) # for judges / court staff
    is_verified = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
