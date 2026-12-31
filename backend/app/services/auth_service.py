from sqlalchemy.orm import Session
from sqlalchemy import func
from fastapi import HTTPException, status
from backend.app.models.user import User
from backend.app.schemas.auth import UserCreate, UserLogin
from backend.app.utils.security import verify_password, get_password_hash, create_access_token
from backend.app.services.audit_service import AuditService

SELF_REGISTRABLE_ROLES = {"plaintiff", "defendant", "plaintiff_lawyer", "defendant_lawyer"}


class AuthService:
    @staticmethod
    def register_user(db: Session, user_in: UserCreate) -> User:
        normalized_email = str(user_in.email).strip().lower()
        role = (user_in.role or "").strip().lower()

        # Prevent vertical privilege escalation via public registration
        if role not in SELF_REGISTRABLE_ROLES:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=(
                    f"Self-registration is not permitted for role '{user_in.role}'. "
                    "Privileged judicial, registry, and administrator accounts must be provisioned by an authorized administrator."
                ),
            )

        if role in {"plaintiff_lawyer", "defendant_lawyer"} and not (user_in.bar_registration_number or "").strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Bar Council registration number is required for lawyer registration.",
            )

        existing = db.query(User).filter(func.lower(User.email) == normalized_email).first()
        if existing:
            raise HTTPException(status_code=400, detail="An account with this email address already exists")

        # Litigants are registered as active participants; lawyers MUST await Bar Council verification.
        is_verified = role in {"plaintiff", "defendant"}

        user = User(
            email=normalized_email,
            hashed_password=get_password_hash(user_in.password),
            full_name=user_in.full_name.strip(),
            role=role,
            phone=user_in.phone.strip() if user_in.phone else None,
            bar_registration_number=user_in.bar_registration_number.strip() if user_in.bar_registration_number else None,
            court_division=user_in.court_division.strip() if user_in.court_division else None,
            is_verified=is_verified,
            is_active=True,
        )
        try:
            db.add(user)
            db.commit()
            db.refresh(user)
        except Exception:
            db.rollback()
            raise HTTPException(status_code=500, detail="Failed to register account.")

        AuditService.log_action(
            db=db,
            action="USER_REGISTER",
            resource_type="user",
            resource_id=user.id,
            user=user,
            details={"role": user.role, "is_verified": user.is_verified},
        )
        return user

    @staticmethod
    def authenticate_user(db: Session, login_data: UserLogin) -> tuple[User, str]:
        normalized_email = str(login_data.email).strip().lower()
        user = db.query(User).filter(func.lower(User.email) == normalized_email).first()
        if not user or not verify_password(login_data.password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect email or password",
                headers={"WWW-Authenticate": "Bearer"},
            )

        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Account is suspended or deactivated by Court Registry",
            )

        token = create_access_token({"sub": user.id, "email": user.email, "role": user.role})

        AuditService.log_action(
            db=db,
            action="USER_LOGIN",
            resource_type="user",
            resource_id=user.id,
            user=user,
        )
        return user, token
