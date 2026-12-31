from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from backend.app.database import get_db
from backend.app.schemas.evidence import EvidenceCreate, EvidenceResponse, EvidenceVerifyRequest
from backend.app.models.evidence import Evidence
from backend.app.models.document import Document
from backend.app.models.user import User
from backend.app.dependencies import get_current_user, require_role
from backend.app.services.evidence_service import EvidenceService
from backend.app.services.permission_service import PermissionService
from backend.app.services.audit_service import AuditService

router = APIRouter(prefix="/evidence", tags=["Evidence"])

@router.post("", response_model=EvidenceResponse)
def submit_evidence(
    evidence_in: EvidenceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    evidence = EvidenceService.submit_evidence(db, evidence_in, current_user)
    doc = db.query(Document).filter(Document.id == evidence.document_id).first() if evidence.document_id else None
    
    return {
        "id": evidence.id,
        "case_id": evidence.case_id,
        "document_id": evidence.document_id,
        "uploader_id": evidence.uploader_id,
        "party_type": evidence.party_type,
        "title": evidence.title,
        "description": evidence.description,
        "category": evidence.category,
        "status": evidence.status,
        "hash_verified": evidence.hash_verified,
        "evidence_tag": evidence.evidence_tag,
        "submitted_at": evidence.submitted_at,
        "created_at": evidence.created_at,
        "document": doc
    }

@router.get("/case/{case_id}", response_model=List[EvidenceResponse])
def get_case_evidence(
    case_id: str,
    party_type: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    PermissionService.verify_case_access(db, case_id, current_user, "read")
    
    query = db.query(Evidence).filter(Evidence.case_id == case_id)
    if party_type:
        query = query.filter(Evidence.party_type == party_type)
        
    items = query.all()
    results = []
    for ev in items:
        doc = db.query(Document).filter(Document.id == ev.document_id).first() if ev.document_id else None
        results.append({
            "id": ev.id,
            "case_id": ev.case_id,
            "document_id": ev.document_id,
            "uploader_id": ev.uploader_id,
            "party_type": ev.party_type,
            "title": ev.title,
            "description": ev.description,
            "category": ev.category,
            "status": ev.status,
            "hash_verified": ev.hash_verified,
            "evidence_tag": ev.evidence_tag,
            "submitted_at": ev.submitted_at,
            "created_at": ev.created_at,
            "document": doc
        })
    return results

@router.post("/verify")
def verify_evidence_exhibit(
    req: EvidenceVerifyRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["judge", "court_staff", "admin"]))
):
    ev = db.query(Evidence).filter(Evidence.id == req.evidence_id).first()
    if not ev:
        raise HTTPException(status_code=404, detail="Evidence item not found")

    ev.status = "admitted" if req.action == "admit" else "rejected"
    db.commit()

    AuditService.log_action(
        db=db,
        action="EXHIBIT_ADJUDICATION",
        resource_type="evidence",
        resource_id=ev.id,
        user=current_user,
        case_id=ev.case_id,
        details={"action": req.action, "notes": req.notes}
    )

    return {"message": f"Evidence exhibit status updated to '{ev.status}'", "evidence_id": ev.id, "status": ev.status}
