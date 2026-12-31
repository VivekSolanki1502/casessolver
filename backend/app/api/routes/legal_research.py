from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.dependencies import get_current_user
from backend.app.models.user import User
from backend.app.features.legal_source_verifier import LegalSourceVerifier
from backend.app.ai.multilingual_service import MultilingualService
from backend.app.services.permission_service import PermissionService

router = APIRouter(prefix="/legal-research", tags=["Legal Research"])


@router.get("/verify")
def verify_legal_source(
    query: str = Query(..., min_length=1, max_length=300, description="Citation or statute title to verify"),
):
    return LegalSourceVerifier.verify_citation(query)


@router.get("/index")
def get_legal_reference_index():
    return LegalSourceVerifier.get_reference_index()


@router.get("/sources/{case_id}")
def get_sources_for_case(
    case_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    PermissionService.verify_case_access(db, case_id, current_user, "read")
    return LegalSourceVerifier.get_sources_for_case(db, case_id)


@router.get("/glossary")
def get_multilingual_glossary(
    lang: str = Query("en", description="Language code: en, hi, or gu"),
):
    terms = MultilingualService.get_terms(lang)
    aid_resources = MultilingualService.get_legal_aid_info()
    return {
        "language": lang if lang in {"en", "hi", "gu"} else "en",
        "glossary": terms,
        "legal_aid_resources": aid_resources,
        "disclaimer": "Informational reference only. Does not replace statutory texts or certified judicial translations.",
    }
