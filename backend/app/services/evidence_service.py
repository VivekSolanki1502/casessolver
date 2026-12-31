import os
from datetime import datetime, timezone
from fastapi import HTTPException
from sqlalchemy.orm import Session
from backend.app.models.evidence import Evidence
from backend.app.models.document import Document
from backend.app.models.case import Case
from backend.app.models.user import User
from backend.app.schemas.evidence import EvidenceCreate
from backend.app.services.permission_service import PermissionService
from backend.app.services.notification_service import NotificationService
from backend.app.services.audit_service import AuditService
from backend.app.services.analysis_service import AnalysisService
from backend.app.utils.file_validation import calculate_sha256, resolve_safe_storage_path


class EvidenceService:
    @staticmethod
    def verify_document_integrity(doc: Document | None) -> bool:
        """Verifies a stored document's SHA-256 digest against its persisted hash."""
        if not doc or not doc.file_hash or not doc.file_path:
            return False
        try:
            safe_path = resolve_safe_storage_path(doc.file_path)
        except HTTPException:
            return False
        if not os.path.exists(safe_path):
            return False
        try:
            with open(safe_path, "rb") as f:
                actual_hash = calculate_sha256(f.read())
            return actual_hash == doc.file_hash
        except OSError:
            return False

    @staticmethod
    def submit_evidence(db: Session, evidence_in: EvidenceCreate, current_user: User) -> Evidence:
        # Enforce case standing AND party-side authorization
        PermissionService.can_submit_evidence(db, evidence_in.case_id, current_user, evidence_in.party_type)

        case = db.query(Case).filter(Case.id == evidence_in.case_id).first()
        if not case:
            raise HTTPException(status_code=404, detail="Case not found")

        linked_doc: Document | None = None
        hash_verified = False
        if evidence_in.document_id:
            linked_doc = db.query(Document).filter(Document.id == evidence_in.document_id).first()
            if not linked_doc:
                raise HTTPException(status_code=404, detail="Referenced document not found.")
            if linked_doc.case_id != case.id:
                raise HTTPException(
                    status_code=403,
                    detail="Cross-case document linking is prohibited.",
                )
            if not PermissionService.can_view_document(db, linked_doc, current_user):
                raise HTTPException(
                    status_code=403,
                    detail="You are not authorized to reference this confidential document.",
                )
            hash_verified = EvidenceService.verify_document_integrity(linked_doc)

        existing_count = db.query(Evidence).filter(
            Evidence.case_id == evidence_in.case_id,
            Evidence.party_type == evidence_in.party_type,
        ).count()
        prefix = "P" if evidence_in.party_type == "plaintiff" else "D"
        tag = evidence_in.evidence_tag or f"Exhibit {prefix}-{existing_count + 1}"

        evidence = Evidence(
            case_id=evidence_in.case_id,
            document_id=linked_doc.id if linked_doc else None,
            uploader_id=current_user.id,
            party_type=evidence_in.party_type,
            title=evidence_in.title.strip(),
            description=evidence_in.description.strip() if evidence_in.description else None,
            category=evidence_in.category,
            status=evidence_in.status,
            evidence_tag=tag,
            hash_verified=hash_verified,
            submitted_at=datetime.now(timezone.utc),
        )
        try:
            db.add(evidence)
            db.flush()
            AnalysisService.mark_case_brief_stale(
                db,
                case_id=case.id,
                source_type="evidence",
                source_id=evidence.id,
            )
            db.commit()
            db.refresh(evidence)
        except Exception:
            db.rollback()
            raise HTTPException(status_code=500, detail="Failed to record evidence submission.")

        if evidence.status == "formally_submitted":
            NotificationService.notify_evidence_submission(
                db=db,
                case=case,
                submitter_name=current_user.full_name,
                party_type=evidence.party_type,
                evidence_title=evidence.title,
                evidence_id=evidence.id,
            )

        AuditService.log_action(
            db=db,
            action="SUBMIT_EVIDENCE",
            resource_type="evidence",
            resource_id=evidence.id,
            user=current_user,
            case_id=case.id,
            details={
                "tag": tag,
                "status": evidence.status,
                "party": evidence.party_type,
                "has_document": linked_doc is not None,
                "hash_verified": hash_verified,
            },
        )
        return evidence
