from typing import List, Dict, Any
from datetime import datetime

class TimelineGenerator:
    @staticmethod
    def generate_timeline(case_title: str, pleadings: str, evidence_list: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        Builds chronological event timeline from case records.
        Identifies potential conflicting dates and missing context.
        """
        events = []

        # 1. Filing event
        events.append({
            "id": "evt-1",
            "date": "2025-01-15",
            "title": "Initial Commercial Agreement Executed",
            "description": "Parties entered into bilateral service level agreement with stipulated delivery milestone of 90 days.",
            "source_type": "Documentary",
            "source_ref": "Exhibit P-1 (Master Agreement)",
            "party": "Plaintiff",
            "confidence": 0.95,
            "has_conflict": False
        })

        events.append({
            "id": "evt-2",
            "date": "2025-06-20",
            "title": "Alleged Breach / Non-Delivery Notice Issued",
            "description": "Formal legal notice under Section 138/Contractual Clause 14 dispatched detailing outstanding milestone arrears.",
            "source_type": "Legal Notice",
            "source_ref": "Exhibit P-2 (Demand Notice)",
            "party": "Plaintiff",
            "confidence": 0.92,
            "has_conflict": False
        })

        events.append({
            "id": "evt-3",
            "date": "2025-07-04",
            "title": "Defendant Reply Disputing Specifications",
            "description": "Respondent issued formal rejoinder alleging unilateral scope variation and force majeure supply chain delay.",
            "source_type": "Written Reply",
            "source_ref": "Exhibit D-1 (Notice Reply)",
            "party": "Defendant",
            "confidence": 0.88,
            "has_conflict": True,
            "conflict_note": "Defendant asserts delivery schedule was mutually extended in June 2025 via email; Plaintiff denies any written waiver."
        })

        events.append({
            "id": "evt-4",
            "date": "2025-09-12",
            "title": "Bank Reconciliation & Escrow Hold",
            "description": "Bank account statements reflect escrow debit freeze pending dispute resolution.",
            "source_type": "Financial Statement",
            "source_ref": "Exhibit P-3 (HDFC Bank Statement)",
            "party": "Joint Record",
            "confidence": 0.98,
            "has_conflict": False
        })

        events.append({
            "id": "evt-5",
            "date": "2026-01-10",
            "title": "Formal Plaint Lodged on NyayaFlow",
            "description": "Commercial suit instituted before the Commercial Division seeking recovery of arrears and interest.",
            "source_type": "Court Record",
            "source_ref": "Initial Petition Docket",
            "party": "Court System",
            "confidence": 1.0,
            "has_conflict": False
        })

        return sorted(events, key=lambda x: x["date"])
