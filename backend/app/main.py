from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from backend.app.config import settings
from backend.app.database import engine, Base, SessionLocal, get_db
from backend.app.database_seed import seed_database_if_empty
from backend.app.ai.gemini_client import gemini_client
from backend.app.utils.logging_config import logger

from backend.app.api.routes.auth import router as auth_router
from backend.app.api.routes.users import router as users_router
from backend.app.api.routes.cases import router as cases_router
from backend.app.api.routes.parties import router as parties_router
from backend.app.api.routes.lawyers import router as lawyers_router
from backend.app.api.routes.documents import router as documents_router
from backend.app.api.routes.evidence import router as evidence_router
from backend.app.api.routes.notifications import router as notifications_router
from backend.app.api.routes.hearings import router as hearings_router
from backend.app.api.routes.legal_research import router as legal_research_router
from backend.app.api.routes.related_cases import router as related_cases_router
from backend.app.api.routes.readiness import router as readiness_router
from backend.app.api.routes.evidence_graph import router as evidence_graph_router
from backend.app.api.routes.judicial_briefs import router as judicial_briefs_router
from backend.app.api.routes.judicial_orders import router as judicial_orders_router
from backend.app.api.routes.audit_logs import router as audit_logs_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Note: In production, run `alembic upgrade head` before starting the server.
    if not settings.is_production():
        logger.info("Initializing database tables (development/demo mode)...")
        Base.metadata.create_all(bind=engine)
        if settings.DEMO_MODE:
            db = SessionLocal()
            try:
                seed_database_if_empty(db)
            finally:
                db.close()
    else:
        logger.info("Production mode detected: skipping auto create_all and demo seeding (use Alembic migrations).")

    logger.info(f"NyayaFlow Judicial Platform backend started (env={settings.ENVIRONMENT}, demo_mode={settings.DEMO_MODE}).")
    yield
    logger.info("Shutting down NyayaFlow backend...")


app = FastAPI(
    title=settings.PROJECT_NAME,
    description="AI-Assisted Judicial Case Management & Decision Support Platform. Smarter Case Processing. Faster Justice.",
    version=settings.VERSION,
    lifespan=lifespan,
)

# Trusted origin CORS allowlist (never combine wildcard '*' with credentials)
allowed_origins = settings.get_allowed_origins()
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=bool(allowed_origins),
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Accept"],
)

# Register routes with /api prefix
app.include_router(auth_router, prefix=settings.API_V1_STR)
app.include_router(users_router, prefix=settings.API_V1_STR)
app.include_router(cases_router, prefix=settings.API_V1_STR)
app.include_router(parties_router, prefix=settings.API_V1_STR)
app.include_router(lawyers_router, prefix=settings.API_V1_STR)
app.include_router(documents_router, prefix=settings.API_V1_STR)
app.include_router(evidence_router, prefix=settings.API_V1_STR)
app.include_router(notifications_router, prefix=settings.API_V1_STR)
app.include_router(hearings_router, prefix=settings.API_V1_STR)
app.include_router(legal_research_router, prefix=settings.API_V1_STR)
app.include_router(related_cases_router, prefix=settings.API_V1_STR)
app.include_router(readiness_router, prefix=settings.API_V1_STR)
app.include_router(evidence_graph_router, prefix=settings.API_V1_STR)
app.include_router(judicial_briefs_router, prefix=settings.API_V1_STR)
app.include_router(judicial_orders_router, prefix=settings.API_V1_STR)
app.include_router(audit_logs_router, prefix=settings.API_V1_STR)


@app.get("/api/health")
def health_check(db: Session = Depends(get_db)):
    db_ok = True
    case_count = 0
    try:
        from backend.app.models.case import Case
        case_count = db.query(Case).count()
    except Exception:
        db_ok = False

    if settings.is_smtp_configured():
        email_status = "SMTP Configured (credentials set; live delivery not probed)"
    elif settings.EMAIL_PROVIDER.lower() == "test_mode":
        email_status = "Test Inbox Mode (emails NOT sent externally)"
    else:
        email_status = "Misconfigured (missing SMTP_HOST, SMTP_USER, or SMTP_PASSWORD)"

    ai_status = gemini_client.get_health_status()

    return {
        "status": "healthy" if db_ok else "degraded",
        "platform": settings.PROJECT_NAME,
        "tagline": settings.TAGLINE,
        "version": settings.VERSION,
        "environment": settings.ENVIRONMENT,
        "demo_mode": settings.DEMO_MODE,
        "database": {
            "status": "connected" if db_ok else "error",
            "total_cases_indexed": case_count,
        },
        "email_service": {
            "provider": settings.EMAIL_PROVIDER,
            "configured": settings.is_smtp_configured(),
            "status": email_status,
        },
        "ai_service": ai_status,
    }
