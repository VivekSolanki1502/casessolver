from pydantic import BaseModel, model_validator
from typing import Literal, Optional, Any
from datetime import datetime

class AnalysisReportResponse(BaseModel):
    id: str
    case_id: str
    report_title: str
    neutral_summary: Optional[str] = None
    determination_issues: Optional[Any] = None
    plaintiff_claims: Optional[Any] = None
    defendant_claims: Optional[Any] = None
    evidence_matrix: Optional[Any] = None
    timeline_events: Optional[Any] = None
    missing_facts: Optional[Any] = None
    citations: Optional[Any] = None
    counterarguments: Optional[Any] = None
    procedural_issues: Optional[Any] = None
    judge_questions: Optional[Any] = None
    confidence_caveats: Optional[Any] = None
    status: str
    model_version: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class JudicialBriefReviewCreate(BaseModel):
    decision: Literal["accept", "modify", "reject"]
    notes: Optional[str] = None
    reviewed_case: bool
    reviewed_evidence: bool
    reviewed_both_arguments: bool
    reviewed_legal_sources: bool

    @model_validator(mode="after")
    def validate_judicial_review(self):
        if not all((
            self.reviewed_case,
            self.reviewed_evidence,
            self.reviewed_both_arguments,
            self.reviewed_legal_sources,
        )):
            raise ValueError("Review the case, evidence, both parties' arguments, and legal sources before recording a decision.")
        if self.decision in {"modify", "reject"} and not (self.notes or "").strip():
            raise ValueError("A reason is required when modifying or rejecting the advisory brief.")
        return self


class GenerateAnalysisRequest(BaseModel):
    case_id: str
    force_regenerate: bool = False

class JudicialOrderCreate(BaseModel):
    case_id: str
    order_type: str # 'interim', 'directions', 'final_judgment', 'adjournment'
    order_title: str
    order_body: str
    private_judge_notes: Optional[str] = None
    sign_and_record: bool = False

class JudicialOrderResponse(BaseModel):
    id: str
    case_id: str
    judge_id: str
    order_type: str
    order_title: str
    order_body: str
    private_judge_notes: Optional[str] = None
    status: str
    digital_signature_hash: Optional[str] = None
    recorded_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True
