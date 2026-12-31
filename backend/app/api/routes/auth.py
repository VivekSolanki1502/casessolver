from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from backend.app.config import settings
from backend.app.database import get_db
from backend.app.schemas.auth import UserCreate, UserLogin, UserResponse, Token
from backend.app.services.auth_service import AuthService
from backend.app.models.user import User
from backend.app.dependencies import get_current_user
from backend.app.utils.security import create_access_token

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=UserResponse)
def register(user_in: UserCreate, db: Session = Depends(get_db)):
    return AuthService.register_user(db, user_in)


@router.post("/login", response_model=Token)
def login(login_data: UserLogin, db: Session = Depends(get_db)):
    user, token = AuthService.authenticate_user(db, login_data)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user,
    }


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.post("/demo-login/{role_name}", response_model=Token)
def demo_login(role_name: str, db: Session = Depends(get_db)):
    """Demo persona switcher — strictly disabled outside local DEMO_MODE."""
    if not settings.DEMO_MODE or settings.is_production():
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Demo login is disabled in this environment.",
        )

    valid_roles = [
        "plaintiff",
        "defendant",
        "plaintiff_lawyer",
        "defendant_lawyer",
        "judge",
        "court_staff",
        "admin",
    ]
    if role_name not in valid_roles:
        raise HTTPException(status_code=400, detail=f"Invalid demo role. Options: {', '.join(valid_roles)}")

    user = db.query(User).filter(User.role == role_name, User.is_active.is_(True)).first()
    if not user:
        raise HTTPException(
            status_code=404,
            detail=f"Demo user for role '{role_name}' not found. Please run seed script.",
        )

    token = create_access_token({"sub": user.id, "email": user.email, "role": user.role, "demo": True})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user,
    }
