from sqlalchemy.orm import Session
from fastapi import HTTPException
from datetime import datetime
from backend.app.models.evidence import Evidence
from backend.app.models.case import Case
from backend.app.models.user import User
from backend.app.schemas.evidence import EvidenceCreate
from backend.app.services.permission_service import PermissionService
from backend.app.services.notification_service import NotificationService
from backend.app.services.audit_service import AuditService

class EvidenceService:
    @staticmethod
    def submit_evidence(db: Session, evidence_in: EvidenceCreate, current_user: User) -> Evidence:
        # Check permissions
        PermissionService.verify_case_access(db, evidence_in.case_id, current_user, "write")
        PermissionService.can_submit_evidence(db, evidence_in.case_id, current_user, evidence_in.party_type)

        case = db.query(Case).filter(Case.id == evidence_in.case_id).first()
        if not case:
            raise HTTPException(status_code=404, detail="Case not found")

        # Compute Exhibit Tag (e.g., Exhibit P-1, Exhibit D-1)
        existing_count = db.query(Evidence).filter(
            Evidence.case_id == evidence_in.case_id,
            Evidence.party_type == evidence_in.party_type
        ).count()
        prefix = "P" if evidence_in.party_type == "plaintiff" else "D"
        tag = evidence_in.evidence_tag or f"Exhibit {prefix}-{existing_count + 1}"

        evidence = Evidence(
            case_id=evidence_in.case_id,
            document_id=evidence_in.document_id,
            uploader_id=current_user.id,
            party_type=evidence_in.party_type,
            title=evidence_in.title,
            description=evidence_in.description,
            category=evidence_in.category,
            status=evidence_in.status,
            evidence_tag=tag,
            hash_verified=True,
            submitted_at=datetime.utcnow()
        )
        db.add(evidence)
        db.commit()
        db.refresh(evidence)

        # Notify opposing party and counsel if formally submitted
        if evidence.status == "formally_submitted":
            NotificationService.notify_evidence_submission(
                db=db,
                case=case,
                submitter_name=current_user.full_name,
                party_type=evidence.party_type,
                evidence_title=evidence.title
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
                "title": evidence.title,
                "status": evidence.status,
                "party": evidence.party_type
            }
        )

        return evidence
