import re
from datetime import datetime
from typing import List, Dict, Any, Optional


class TimelineGenerator:
    _DATE_RE = re.compile(
        r"\b(\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]\d{4}|\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4})\b",
        re.IGNORECASE,
    )

    @staticmethod
    def _normalize_date(raw: str) -> Optional[str]:
        raw = raw.strip()
        for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y", "%d %b %Y", "%d %B %Y"):
            try:
                return datetime.strptime(raw, fmt).strftime("%Y-%m-%d")
            except ValueError:
                continue
        return None

    @classmethod
    def generate_timeline(
        cls,
        case_title: str,
        pleadings: str,
        evidence_list: List[Dict[str, Any]],
        filing_date: Optional[datetime] = None,
        case_number: str = "",
        documents: Optional[List[Dict[str, Any]]] = None,
    ) -> List[Dict[str, Any]]:
        """
        Constructs a strictly source-grounded chronological timeline from actual case records,
        submitted evidence, and explicit dates extracted from uploaded documents.
        Never fabricates events, exhibits, or dates.
        """
        events: List[Dict[str, Any]] = []

        if filing_date:
            events.append({
                "id": "evt-filing",
                "date": filing_date.strftime("%Y-%m-%d"),
                "title": f"Case Filed on NyayaFlow ({case_number})" if case_number else "Case Filed on NyayaFlow",
                "description": f"Matter '{case_title}' registered in the docket.",
                "source_type": "Court Record",
                "source_ref": case_number or "Case Docket",
                "party": "Court System",
                "confidence": 1.0,
                "has_conflict": False,
            })

        # Events from actual evidence records
        for idx, ev in enumerate(evidence_list or [], start=1):
            ev_date = ev.get("submitted_at")
            if isinstance(ev_date, datetime):
                date_str = ev_date.strftime("%Y-%m-%d")
            elif isinstance(ev_date, str) and len(ev_date) >= 10:
                date_str = ev_date[:10]
            else:
                continue
            tag = ev.get("evidence_tag") or ev.get("title") or f"Evidence-{idx}"
            party = str(ev.get("party_type", "unknown")).capitalize()
            events.append({
                "id": f"evt-ev-{idx}",
                "date": date_str,
                "title": f"Evidence Recorded: {tag}",
                "description": ev.get("title") or "Submitted evidence record.",
                "source_type": ev.get("category") or "Evidence Record",
                "source_ref": tag,
                "party": party,
                "confidence": 1.0,
                "has_conflict": False,
            })

        # Dates genuinely mentioned in pleadings or extracted document text
        sources: List[tuple[str, str, str]] = []
        if pleadings:
            sources.append(("Initial Pleadings", "Case Allegations", pleadings))
        for doc in (documents or []):
            txt = doc.get("extracted_text") or ""
            if txt and not txt.startswith(("OCR unavailable:", "No extractable text", "No machine-readable text")):
                sources.append((doc.get("title") or doc.get("file_name") or "Document", "Document Excerpt", txt))

        seen_pairs: set[tuple[str, str]] = set()
        for src_label, src_type, text in sources:
            for match in cls._DATE_RE.finditer(text):
                norm = cls._normalize_date(match.group(1))
                if not norm:
                    continue
                pair = (norm, src_label)
                if pair in seen_pairs:
                    continue
                seen_pairs.add(pair)
                start = max(0, match.start() - 60)
                end = min(len(text), match.end() + 100)
                excerpt = text[start:end].replace("\n", " ").strip()
                events.append({
                    "id": f"evt-txt-{len(events) + 1}",
                    "date": norm,
                    "title": f"Date Referenced in {src_label}",
                    "description": f"Excerpt (unverified date mention): \"{excerpt}\"",
                    "source_type": src_type,
                    "source_ref": src_label,
                    "party": "Extracted Text (Review Required)",
                    "confidence": 0.5,
                    "has_conflict": False,
                })
                if len(events) >= 25:
                    break

        return sorted(events, key=lambda x: x["date"])
