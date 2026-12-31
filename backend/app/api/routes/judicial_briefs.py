from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import json
from backend.app.database import get_db
from backend.app.dependencies import get_current_user
from backend.app.models.user import User
from backend.app.ai.judicial_brief_generator import JudicialBriefGenerator
from backend.app.services.permission_service import PermissionService

router = APIRouter(prefix="/judicial-briefs", tags=["Judicial Briefs"])

@router.get("/{case_id}")
async def get_case_brief(
    case_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    PermissionService.verify_case_access(db, case_id, current_user, "read")
    report = await JudicialBriefGenerator.get_or_generate_brief(db, case_id, force_regenerate=False)
    
    # Parse json fields for clean client consumption
    def safe_json_load(val):
        if not val:
            return None
        try:
            return json.loads(val)
        except Exception:
            return val

    return {
        "id": report.id,
        "case_id": report.case_id,
        "report_title": report.report_title,
        "neutral_summary": report.neutral_summary,
        "determination_issues": safe_json_load(report.determination_issues),
        "plaintiff_claims": safe_json_load(report.plaintiff_claims),
        "defendant_claims": safe_json_load(report.defendant_claims),
        "evidence_matrix": safe_json_load(report.evidence_matrix),
        "timeline_events": safe_json_load(report.timeline_events),
        "missing_facts": safe_json_load(report.missing_facts),
        "citations": safe_json_load(report.citations),
        "counterarguments": safe_json_load(report.counterarguments),
        "procedural_issues": safe_json_load(report.procedural_issues),
        "judge_questions": safe_json_load(report.judge_questions),
        "confidence_caveats": safe_json_load(report.confidence_caveats),
        "status": report.status,
        "model_version": report.model_version,
        "created_at": report.created_at,
        "updated_at": report.updated_at
    }

@router.post("/{case_id}/regenerate")
async def regenerate_case_brief(
    case_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    PermissionService.verify_case_access(db, case_id, current_user, "write")
    report = await JudicialBriefGenerator.get_or_generate_brief(db, case_id, force_regenerate=True)
    return {"message": "Judicial advisory brief successfully updated", "report_id": report.id}
