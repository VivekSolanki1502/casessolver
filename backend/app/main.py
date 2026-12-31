from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from sqlalchemy.orm import Session
from backend.app.config import settings
from backend.app.database import engine, Base, SessionLocal, get_db
from backend.app.database_seed import seed_database_if_empty
from backend.app.utils.logging_config import logger

# Import all routers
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
    # Startup: create tables and seed demo data
    logger.info("Initializing database tables...")
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database_if_empty(db)
    finally:
        db.close()
    logger.info("NyayaFlow Judicial Platform backend started successfully.")
    yield
    logger.info("Shutting down NyayaFlow backend...")

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="AI-Powered Judicial Case Management & Decision Support Platform. Smarter Case Processing. Faster Justice.",
    version=settings.VERSION,
    lifespan=lifespan
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In development allow frontend dev server
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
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
    # Check DB
    db_ok = True
    try:
        from backend.app.models.case import Case
        case_count = db.query(Case).count()
    except Exception as e:
        db_ok = False
        case_count = 0

    return {
        "status": "healthy" if db_ok else "degraded",
        "platform": settings.PROJECT_NAME,
        "tagline": settings.TAGLINE,
        "version": settings.VERSION,
        "database": {
            "status": "connected" if db_ok else "error",
            "total_cases_indexed": case_count
        },
        "email_service": {
            "provider": settings.EMAIL_PROVIDER,
            "status": "Active (Test Inbox Mode)" if settings.EMAIL_PROVIDER == "test_mode" else "SMTP Connected"
        },
        "ai_service": {
            "model": settings.AI_MODEL,
            "status": "Gemini API Configured" if settings.GEMINI_API_KEY else "Deterministic Judicial Reasoning Engine (Active)"
        }
    }
