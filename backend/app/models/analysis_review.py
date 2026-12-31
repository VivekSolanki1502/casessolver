from datetime import datetime, timezone
import uuid

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, String, Text

from backend.app.database import Base


class JudicialBriefReview(Base):
    __tablename__ = "judicial_brief_reviews"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    report_id = Column(String(36), ForeignKey("analysis_reports.id", ondelete="CASCADE"), nullable=False)
    case_id = Column(String(36), ForeignKey("cases.id", ondelete="CASCADE"), nullable=False)
    judge_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    decision = Column(String(20), nullable=False)
    notes = Column(Text, nullable=True)
    reviewed_case = Column(Boolean, nullable=False, default=False)
    reviewed_evidence = Column(Boolean, nullable=False, default=False)
    reviewed_both_arguments = Column(Boolean, nullable=False, default=False)
    reviewed_legal_sources = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))
