import json
from datetime import datetime, timezone
from sqlalchemy.orm import Session

from backend.app.models.analysis_report import AnalysisReport


class AnalysisService:
    @staticmethod
    def mark_case_brief_stale(
        db: Session,
        case_id: str,
        source_type: str,
        source_id: str,
    ) -> None:
        report = db.query(AnalysisReport).filter(AnalysisReport.case_id == case_id).first()
        if not report:
            return

        try:
            caveats = json.loads(report.confidence_caveats or "{}")
        except json.JSONDecodeError:
            caveats = {"previous_caveats": report.confidence_caveats}
        if not isinstance(caveats, dict):
            caveats = {"previous_caveats": caveats}

        source_changes = caveats.get("source_changes")
        if not isinstance(source_changes, list):
            source_changes = []
        source_changes.append({
            "source_type": source_type,
            "source_id": source_id,
            "changed_at": datetime.now(timezone.utc).isoformat(),
            "potentially_affected_sections": [
                "neutral_summary",
                "plaintiff_claims",
                "defendant_claims",
                "evidence_matrix",
                "timeline_events",
                "missing_facts",
                "citations",
                "counterarguments",
            ],
            "status": "reassessment_required",
        })
        caveats["source_changes"] = source_changes[-20:]
        report.confidence_caveats = json.dumps(caveats, ensure_ascii=False)
        report.status = "stale"
        report.updated_at = datetime.now(timezone.utc)
