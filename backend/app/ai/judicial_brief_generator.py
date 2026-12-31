from sqlalchemy.orm import Session
from backend.app.models.case import Case
from backend.app.models.party import Party
from backend.app.models.evidence import Evidence
from backend.app.models.document import Document
from backend.app.models.analysis_report import AnalysisReport
from backend.app.ai.balanced_analysis import BalancedAnalysisEngine
from backend.app.utils.logging_config import logger
import json

class JudicialBriefGenerator:
    @staticmethod
    async def get_or_generate_brief(db: Session, case_id: str, force_regenerate: bool = False) -> AnalysisReport:
        existing = db.query(AnalysisReport).filter(AnalysisReport.case_id == case_id).first()
        if existing and not force_regenerate:
            return existing

        case = db.query(Case).filter(Case.id == case_id).first()
        if not case:
            raise ValueError(f"Case {case_id} not found")

        parties = db.query(Party).filter(Party.case_id == case_id).all()
        evidence_items = db.query(Evidence).filter(Evidence.case_id == case_id).all()
        documents = db.query(Document).filter(Document.case_id == case_id).all()

        brief_data = await BalancedAnalysisEngine.generate_judicial_brief(
            case=case,
            parties=parties,
            evidence_items=evidence_items,
            documents=documents
        )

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
                status="generated"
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
            report = existing

        db.commit()
        db.refresh(report)
        logger.info(f"Judicial advisory brief successfully generated for case {case.case_number}")
        return report
