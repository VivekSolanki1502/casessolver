from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from backend.app.models.user import User
from backend.app.schemas.auth import UserCreate, UserLogin
from backend.app.utils.security import verify_password, get_password_hash, create_access_token
from backend.app.services.audit_service import AuditService

class AuthService:
    @staticmethod
    def register_user(db: Session, user_in: UserCreate) -> User:
        existing = db.query(User).filter(User.email == user_in.email).first()
        if existing:
            raise HTTPException(status_code=400, detail="An account with this email address already exists")

        # Automatically verify non-lawyer or admin roles; lawyer requires Bar Council verification
        is_verified = user_in.role in ["plaintiff", "defendant", "admin"]
        
        user = User(
            email=user_in.email,
            hashed_password=get_password_hash(user_in.password),
            full_name=user_in.full_name,
            role=user_in.role,
            phone=user_in.phone,
            bar_registration_number=user_in.bar_registration_number,
            court_division=user_in.court_division,
            is_verified=is_verified,
            is_active=True
        )
        db.add(user)
        db.commit()
        db.refresh(user)

        AuditService.log_action(
            db=db,
            action="USER_REGISTER",
            resource_type="user",
            resource_id=user.id,
            user=user,
            details={"email": user.email, "role": user.role}
        )
        return user

    @staticmethod
    def authenticate_user(db: Session, login_data: UserLogin) -> tuple[User, str]:
        user = db.query(User).filter(User.email == login_data.email).first()
        if not user or not verify_password(login_data.password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect email or judicial credential"
            )

        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Account is suspended or deactivated by Court Registry"
            )

        token = create_access_token({"sub": user.id, "email": user.email, "role": user.role})
        
        AuditService.log_action(
            db=db,
            action="USER_LOGIN",
            resource_type="user",
            resource_id=user.id,
            user=user
        )
        return user, token
