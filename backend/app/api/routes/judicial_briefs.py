import json
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError
from backend.app.database import get_db
from backend.app.dependencies import get_current_user, require_role
from backend.app.models.user import User
from backend.app.models.analysis_report import AnalysisReport
from backend.app.models.analysis_review import JudicialBriefReview
from backend.app.schemas.analysis import JudicialBriefReviewCreate
from backend.app.ai.judicial_brief_generator import JudicialBriefGenerator
from backend.app.services.permission_service import PermissionService
from backend.app.services.audit_service import AuditService
from backend.app.utils.logging_config import logger

router = APIRouter(prefix="/judicial-briefs", tags=["Judicial Briefs"])


def _safe_json_load(val):
    if not val:
        return None
    try:
        return json.loads(val)
    except Exception:
        return val


@router.get("/{case_id}")
async def get_case_brief(
    case_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role not in {"judge", "court_staff", "admin"}:
        raise HTTPException(status_code=403, detail="Judicial advisory briefs are restricted to authorized court personnel.")
    PermissionService.verify_case_access(db, case_id, current_user, "read")
    report = await JudicialBriefGenerator.get_or_generate_brief(db, case_id, force_regenerate=False)
    latest_review = None
    if report.status in {"judge_accepted", "judge_edited", "judge_rejected"}:
        latest_review = db.query(JudicialBriefReview).filter(
            JudicialBriefReview.report_id == report.id
        ).order_by(JudicialBriefReview.created_at.desc()).first()

    return {
        "id": report.id,
        "case_id": report.case_id,
        "report_title": report.report_title,
        "neutral_summary": report.neutral_summary,
        "determination_issues": _safe_json_load(report.determination_issues),
        "plaintiff_claims": _safe_json_load(report.plaintiff_claims),
        "defendant_claims": _safe_json_load(report.defendant_claims),
        "evidence_matrix": _safe_json_load(report.evidence_matrix),
        "timeline_events": _safe_json_load(report.timeline_events),
        "missing_facts": _safe_json_load(report.missing_facts),
        "citations": _safe_json_load(report.citations),
        "counterarguments": _safe_json_load(report.counterarguments),
        "procedural_issues": _safe_json_load(report.procedural_issues),
        "judge_questions": _safe_json_load(report.judge_questions),
        "confidence_caveats": _safe_json_load(report.confidence_caveats),
        "status": report.status,
        "model_version": report.model_version,
        "judicial_review": (
            {
                "decision": latest_review.decision,
                "reviewed_case": latest_review.reviewed_case,
                "reviewed_evidence": latest_review.reviewed_evidence,
                "reviewed_both_arguments": latest_review.reviewed_both_arguments,
                "reviewed_legal_sources": latest_review.reviewed_legal_sources,
                "notes": latest_review.notes if current_user.role == "judge" else None,
                "reviewer_id": latest_review.judge_id,
                "created_at": latest_review.created_at,
            }
            if latest_review
            else None
        ),
        "created_at": report.created_at,
        "updated_at": report.updated_at,
    }


@router.post("/{case_id}/review")
def review_case_brief(
    case_id: str,
    review_in: JudicialBriefReviewCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["judge"], allow_admin=False)),
):
    case = PermissionService.verify_case_access(db, case_id, current_user, "write")
    report = db.query(AnalysisReport).filter(AnalysisReport.case_id == case_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Generate and examine the advisory brief before recording judicial review.")
    if report.status == "stale":
        raise HTTPException(
            status_code=409,
            detail="The advisory brief is stale because case material changed. Regenerate and review the updated brief.",
        )

    status_by_decision = {
        "accept": "judge_accepted",
        "modify": "judge_edited",
        "reject": "judge_rejected",
    }
    now = datetime.now(timezone.utc)
    review = JudicialBriefReview(
        report_id=report.id,
        case_id=case.id,
        judge_id=current_user.id,
        decision=review_in.decision,
        notes=review_in.notes.strip() if review_in.notes else None,
        reviewed_case=review_in.reviewed_case,
        reviewed_evidence=review_in.reviewed_evidence,
        reviewed_both_arguments=review_in.reviewed_both_arguments,
        reviewed_legal_sources=review_in.reviewed_legal_sources,
        created_at=now,
    )
    report.status = status_by_decision[review_in.decision]
    report.updated_at = now
    try:
        db.add(review)
        db.commit()
        db.refresh(review)
    except SQLAlchemyError:
        db.rollback()
        logger.exception("Failed to persist judicial brief review.")
        raise HTTPException(status_code=500, detail="Failed to record judicial brief review.")

    AuditService.log_action(
        db=db,
        action="REVIEW_JUDICIAL_BRIEF",
        resource_type="analysis_report",
        resource_id=report.id,
        user=current_user,
        case_id=case.id,
        details={"decision": review.decision, "review_id": review.id},
    )
    return {
        "id": review.id,
        "report_id": review.report_id,
        "case_id": review.case_id,
        "decision": review.decision,
        "created_at": review.created_at,
    }


@router.post("/{case_id}/regenerate")
async def regenerate_case_brief(
    case_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["judge", "court_staff", "admin"])),
):
    PermissionService.verify_case_access(db, case_id, current_user, "write")
    report = await JudicialBriefGenerator.get_or_generate_brief(db, case_id, force_regenerate=True)

    AuditService.log_action(
        db=db,
        action="REGENERATE_JUDICIAL_BRIEF",
        resource_type="analysis_report",
        resource_id=report.id,
        user=current_user,
        case_id=case_id,
        details={"model_version": report.model_version},
    )
    return {
        "message": "Judicial advisory brief updated (AI-assisted draft pending human review)",
        "report_id": report.id,
        "model_version": report.model_version,
    }
