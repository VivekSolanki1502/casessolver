import os
import secrets
from pathlib import Path
from typing import Optional
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BACKEND_DIR.parent
DEFAULT_ENV_FILE = BACKEND_DIR / ".env"

_INSECURE_SECRET_PLACEHOLDERS = {
    "",
    "replace-with-a-long-random-secret",
    "change-me",
    "secret",
    "nyayaflow_super_secure_jwt_secret_key_2026_judicial_platform",
}


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(DEFAULT_ENV_FILE) if DEFAULT_ENV_FILE.exists() else ".env",
        env_file_encoding="utf-8",
        extra="allow",
    )

    PROJECT_NAME: str = "NyayaFlow"
    TAGLINE: str = "Smarter Case Processing. Faster Justice."
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api"

    # Environment & Demo flags
    ENVIRONMENT: str = "development"  # 'development', 'staging', 'production', 'test'
    DEMO_MODE: bool = True  # Must be explicitly false in production

    # Security / JWT
    SECRET_KEY: str = ""
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 12  # 12 hours
    JWT_ISSUER: str = "nyayaflow-api"

    # CORS allowlist (comma-separated origins)
    ALLOWED_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Database
    DATABASE_URL: str = f"sqlite:///{(PROJECT_ROOT / 'nyayaflow.db').as_posix()}"

    # Uploads
    UPLOAD_DIR: str = str(BACKEND_DIR / "uploads")
    MAX_UPLOAD_SIZE_MB: int = 25
    ALLOWED_EXTENSIONS: list[str] = [".pdf", ".docx", ".jpg", ".jpeg", ".png", ".txt"]

    # Email provider settings
    EMAIL_PROVIDER: str = "test_mode"  # 'smtp', 'test_mode'
    SMTP_HOST: Optional[str] = ""
    SMTP_PORT: int = 587
    SMTP_USER: Optional[str] = ""
    SMTP_PASSWORD: Optional[str] = ""
    SMTP_FROM_EMAIL: str = "notifications@nyayaflow.local"
    SMTP_FROM_NAME: str = "NyayaFlow Judicial Portal"

    # AI / LLM
    GEMINI_API_KEY: Optional[str] = ""
    AI_MODEL: str = "gemini-2.5-flash"
    AI_TIMEOUT_SECONDS: float = 30.0
    AI_MAX_RETRIES: int = 2

    # Frontend URL
    FRONTEND_URL: str = "http://localhost:5173"

    # Optional court staff email for intake notifications
    COURT_REGISTRY_EMAIL: Optional[str] = ""

    @field_validator("ENVIRONMENT")
    @classmethod
    def normalize_env(cls, v: str) -> str:
        return (v or "development").strip().lower()

    def is_production(self) -> bool:
        return self.ENVIRONMENT in {"production", "prod", "staging"}

    def get_allowed_origins(self) -> list[str]:
        origins = [o.strip().rstrip("/") for o in (self.ALLOWED_ORIGINS or "").split(",") if o.strip()]
        if "*" in origins:
            if self.is_production():
                raise ValueError("Wildcard CORS origin '*' is prohibited when ENVIRONMENT is production/staging.")
            return []
        return origins

    def is_smtp_configured(self) -> bool:
        return (
            self.EMAIL_PROVIDER.lower() == "smtp"
            and bool(self.SMTP_HOST and self.SMTP_HOST.strip())
            and bool(self.SMTP_USER and self.SMTP_USER.strip())
            and bool(self.SMTP_PASSWORD and self.SMTP_PASSWORD.strip())
        )

    def resolve_secret_key(self) -> str:
        key = (self.SECRET_KEY or "").strip()
        if self.is_production():
            if key in _INSECURE_SECRET_PLACEHOLDERS or len(key) < 32:
                raise RuntimeError(
                    "FATAL SECURITY ERROR: A strong SECRET_KEY (>= 32 random chars) is required in staging/production."
                )
            return key
        if key in _INSECURE_SECRET_PLACEHOLDERS or len(key) < 32:
            # Generate an ephemeral CSPRNG key for isolated local dev/demo/test sessions
            # rather than shipping a hardcoded predictable secret in source code.
            ephemeral = secrets.token_urlsafe(48)
            object.__setattr__(self, "SECRET_KEY", ephemeral)
            return ephemeral
        return key


settings = Settings()
settings.resolve_secret_key()
