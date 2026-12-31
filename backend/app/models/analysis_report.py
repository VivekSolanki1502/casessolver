from sqlalchemy import Column, String, DateTime, Text, ForeignKey
from datetime import datetime
import uuid
from backend.app.database import Base

class AnalysisReport(Base):
    __tablename__ = "analysis_reports"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    case_id = Column(String(36), ForeignKey("cases.id", ondelete="CASCADE"), nullable=False)
    
    report_title = Column(String(255), default="Structured Judicial Advisory Brief")
    
    # 12 Balanced Analysis Sections (stored as JSON string or structured Text)
    neutral_summary = Column(Text, nullable=True) # 1. Neutral case summary
    determination_issues = Column(Text, nullable=True) # 2. Parties and issues requiring determination
    plaintiff_claims = Column(Text, nullable=True) # 3. Plaintiff's claims & supporting material
    defendant_claims = Column(Text, nullable=True) # 4. Defendant's response & supporting material
    evidence_matrix = Column(Text, nullable=True) # 5. Evidence supporting or contradicting claims
    timeline_events = Column(Text, nullable=True) # 6. Timeline of relevant events
    missing_facts = Column(Text, nullable=True) # 7. Missing information & unresolved questions
    citations = Column(Text, nullable=True) # 8. Relevant legal sources with citations
    counterarguments = Column(Text, nullable=True) # 9. Plausible counterarguments & interpretations
    procedural_issues = Column(Text, nullable=True) # 10. Potential procedural issues
    judge_questions = Column(Text, nullable=True) # 11. Questions requiring judicial clarification
    confidence_caveats = Column(Text, nullable=True) # 12. Limitations & confidence caveats
    
    status = Column(String(50), default="generated") # 'generated', 'stale', 'judge_accepted', 'judge_edited', 'judge_rejected'
    model_version = Column(String(50), default="gemini-1.5-pro-judicial-v1")
    generated_by = Column(String(36), ForeignKey("users.id"), nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
