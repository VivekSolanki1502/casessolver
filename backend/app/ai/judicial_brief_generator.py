import json
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from backend.app.models.case import Case
from backend.app.models.party import Party
from backend.app.models.evidence import Evidence
from backend.app.models.document import Document
from backend.app.models.analysis_report import AnalysisReport
from backend.app.ai.balanced_analysis import BalancedAnalysisEngine
from backend.app.utils.logging_config import logger


class JudicialBriefGenerator:
    @staticmethod
    async def get_or_generate_brief(db: Session, case_id: str, force_regenerate: bool = False) -> AnalysisReport:
        existing = db.query(AnalysisReport).filter(AnalysisReport.case_id == case_id).first()
        if existing and not force_regenerate and existing.status != "stale":
            return existing

        case = db.query(Case).filter(Case.id == case_id).first()
        if not case:
            raise ValueError(f"Case {case_id} not found")
        previous_caveats = {}
        if existing and existing.status == "stale":
            try:
                decoded_caveats = json.loads(existing.confidence_caveats or "{}")
                if isinstance(decoded_caveats, dict):
                    previous_caveats = decoded_caveats
            except json.JSONDecodeError:
                previous_caveats = {}

        parties = db.query(Party).filter(Party.case_id == case_id).all()
        evidence_items = db.query(Evidence).filter(Evidence.case_id == case_id).all()
        documents = db.query(Document).filter(Document.case_id == case_id).all()

        brief_data = await BalancedAnalysisEngine.generate_judicial_brief(
            case=case,
            parties=parties,
            evidence_items=evidence_items,
            documents=documents,
        )
        meta = brief_data.pop("_meta", {})
        model_version = meta.get("model_version", "source-grounded-fallback")
        if previous_caveats.get("source_changes"):
            confidence_caveats = brief_data.get("confidence_caveats")
            if isinstance(confidence_caveats, dict):
                confidence_caveats["reassessment_history"] = [
                    {**change, "status": "reassessed"}
                    for change in previous_caveats["source_changes"]
                    if isinstance(change, dict)
                ]

        if not existing:
            report = AnalysisReport(
                case_id=case_id,
                report_title=f"Judicial Advisory Brief - {case.case_number}",
                neutral_summary=brief_data["neutral_summary"],
                determination_issues=json.dumps(brief_data["determination_issues"]),
                plaintiff_claims=json.dumps(brief_data["plaintiff_claims"]),
                defendant_claims=json.dumps(brief_data["defendant_claims"]),
                evidence_matrix=json.dumps(brief_data["evidence_matrix"]),
                timeline_events=json.dumps(brief_data["timeline_events"]),
                missing_facts=json.dumps(brief_data["missing_facts"]),
                citations=json.dumps(brief_data["citations"]),
                counterarguments=json.dumps(brief_data["counterarguments"]),
                procedural_issues=json.dumps(brief_data["procedural_issues"]),
                judge_questions=json.dumps(brief_data["judge_questions"]),
                confidence_caveats=json.dumps(brief_data["confidence_caveats"]),
                status="generated",
                model_version=model_version,
                updated_at=datetime.now(timezone.utc),
            )
            db.add(report)
        else:
            existing.neutral_summary = brief_data["neutral_summary"]
            existing.determination_issues = json.dumps(brief_data["determination_issues"])
            existing.plaintiff_claims = json.dumps(brief_data["plaintiff_claims"])
            existing.defendant_claims = json.dumps(brief_data["defendant_claims"])
            existing.evidence_matrix = json.dumps(brief_data["evidence_matrix"])
            existing.timeline_events = json.dumps(brief_data["timeline_events"])
            existing.missing_facts = json.dumps(brief_data["missing_facts"])
            existing.citations = json.dumps(brief_data["citations"])
            existing.counterarguments = json.dumps(brief_data["counterarguments"])
            existing.procedural_issues = json.dumps(brief_data["procedural_issues"])
            existing.judge_questions = json.dumps(brief_data["judge_questions"])
            existing.confidence_caveats = json.dumps(brief_data["confidence_caveats"])
            existing.status = "generated"
            existing.model_version = model_version
            existing.updated_at = datetime.now(timezone.utc)
            report = existing

        db.commit()
        db.refresh(report)
        logger.info(f"Judicial advisory brief generated for case {case.case_number} (model={model_version})")
        return report
