import re
from typing import Dict, Any, List
from sqlalchemy.orm import Session
from backend.app.models.legal_source import LegalSource


class LegalSourceVerifier:
    # Curated local reference index of Indian Statutes & landmark Supreme Court precedents.
    # NOTE: Live verification against India Code / SCI / eCourts is NOT performed offline;
    # exact local-index matches are explicitly reported as "Partially verified" (local reference only)
    # until confirmed against an authoritative live reporter.
    AUTHORITATIVE_DB: List[Dict[str, Any]] = [
        {
            "title": "Patil Automation Pvt. Ltd. v. Rakheja Engineers Pvt. Ltd.",
            "citation": "(2022) 10 SCC 1",
            "court": "Supreme Court of India",
            "jurisdiction": "India",
            "year": 2022,
            "authority_type": "binding",
            "relevant_passage": (
                "Pre-institution mediation under Section 12A of the Commercial Courts Act, 2015 is mandatory. "
                "Any suit instituted without complying with Section 12A, in the absence of urgent interim relief prayer, "
                "is liable to be rejected under Order VII Rule 11 CPC."
            ),
            "source_url": "https://main.sci.gov.in/supremecourt/2021/30424/30424_2021_3_1501_37561_Judgement_17-Aug-2022.pdf",
            "verification_status": "Partially verified",
        },
        {
            "title": "Arjun Panditrao Khotkar v. Kailash Kushanrao Gorantyal",
            "citation": "(2020) 7 SCC 1",
            "court": "Supreme Court of India",
            "jurisdiction": "India",
            "year": 2020,
            "authority_type": "binding",
            "relevant_passage": (
                "The certificate required under Section 65B(4) is a condition precedent to the admissibility "
                "of evidence by way of electronic record."
            ),
            "source_url": "https://main.sci.gov.in/supremecourt/2019/33580/33580_2019_1_1501_22784_Judgement_14-Jul-2020.pdf",
            "verification_status": "Partially verified",
        },
        {
            "title": "ONGC Ltd. v. Saw Pipes Ltd.",
            "citation": "(2003) 5 SCC 705",
            "court": "Supreme Court of India",
            "jurisdiction": "India",
            "year": 2003,
            "authority_type": "binding",
            "relevant_passage": (
                "Terms of the contract are required to be taken into consideration before granting "
                "liquidated damages under Section 74 of the Indian Contract Act."
            ),
            "source_url": "https://indiankanoon.org/doc/171398/",
            "verification_status": "Partially verified",
        },
        {
            "title": "Indian Contract Act, 1872 - Section 73",
            "citation": "Act No. 9 of 1872",
            "court": "Parliament of India (Statute)",
            "jurisdiction": "India",
            "year": 1872,
            "authority_type": "binding",
            "relevant_passage": (
                "Compensation for loss or damage caused by breach of contract arising naturally "
                "in the usual course of things from such breach."
            ),
            "source_url": "https://www.indiacode.nic.in/handle/123456789/2187",
            "verification_status": "Partially verified",
        },
        {
            "title": "Commercial Courts Act, 2015 - Section 12A",
            "citation": "Act No. 4 of 2016",
            "court": "Parliament of India (Statute)",
            "jurisdiction": "India",
            "year": 2015,
            "authority_type": "binding",
            "relevant_passage": (
                "Pre-Institution Mediation and Settlement: A suit not contemplating urgent interim relief "
                "shall not be instituted unless the plaintiff exhausts pre-institution mediation."
            ),
            "source_url": "https://www.indiacode.nic.in/handle/123456789/2156",
            "verification_status": "Partially verified",
        },
        {
            "title": "Bharatiya Sakshya Adhiniyam, 2023 - Section 63",
            "citation": "Act No. 47 of 2023",
            "court": "Parliament of India (Statute)",
            "jurisdiction": "India",
            "year": 2023,
            "authority_type": "binding",
            "relevant_passage": (
                "Admissibility of electronic records and certificates under the Bharatiya Sakshya Adhiniyam, 2023 "
                "(replacing Section 65B of the former Indian Evidence Act, 1872)."
            ),
            "source_url": "https://www.indiacode.nic.in/handle/123456789/20005",
            "verification_status": "Partially verified",
        },
    ]

    @staticmethod
    def _normalize(text: str) -> str:
        return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9()]+", " ", (text or "").lower())).strip()

    @classmethod
    def verify_citation(cls, query: str) -> Dict[str, Any]:
        """
        Checks citations strictly against the local reference index without false-positive
        single-word matching. Explicitly discloses that live external verification against
        India Code / Supreme Court / eCourts is unavailable in offline mode.
        Statuses: 'Verified', 'Partially verified', 'Unverified', 'Contradicted', 'Source unavailable'.
        """
        raw_query = (query or "").strip()
        if len(raw_query) < 3:
            return {
                "is_verified": False,
                "verification_status": "Unverified",
                "match_type": "Query too short for reliable citation lookup",
                "warning": "Provide a complete reporter citation or full statute/case title.",
                "source": {
                    "title": raw_query,
                    "citation": "UNVERIFIED",
                    "authority_type": "unverified",
                    "verification_status": "Unverified",
                },
            }

        q_norm = cls._normalize(raw_query)

        # 1. Exact reporter citation match (strict)
        for src in cls.AUTHORITATIVE_DB:
            cit_norm = cls._normalize(src["citation"])
            if cit_norm and (q_norm == cit_norm or cit_norm in q_norm):
                return {
                    "is_verified": False,
                    "verification_status": "Partially verified",
                    "match_type": "Partially verified (Exact Local Reference Index Match; Live Source Unavailable)",
                    "warning": (
                        "Matched against local reference index only. Live retrieval from India Code / SCI / eCourts "
                        "is not configured; confirm current validity and full judgment text before citing in court."
                    ),
                    "source": src,
                }

        # 2. Strict full-title match (require full normalized title containment)
        for src in cls.AUTHORITATIVE_DB:
            title_norm = cls._normalize(src["title"])
            if title_norm and (q_norm == title_norm or (len(q_norm) >= 12 and q_norm in title_norm)):
                return {
                    "is_verified": False,
                    "verification_status": "Partially verified",
                    "match_type": "Partially verified (Title Match in Local Reference Index; Live Source Unavailable)",
                    "warning": (
                        "Matched against local reference index only. Live retrieval from India Code / SCI / eCourts "
                        "is not configured; confirm reporter citation and amended status manually."
                    ),
                    "source": src,
                }

        return {
            "is_verified": False,
            "verification_status": "Unverified",
            "match_type": "Unverified / Not Found in Local Reference Index (Live Retrieval Unavailable)",
            "warning": (
                "Citation could not be verified against the local reference index, and live official lookup "
                "(India Code / Supreme Court / eCourts) is not configured. Do not rely upon it without primary reporter verification."
            ),
            "source": {
                "title": raw_query,
                "citation": "UNVERIFIED",
                "authority_type": "unverified",
                "verification_status": "Unverified",
            },
        }

    @classmethod
    def get_reference_index(cls) -> Dict[str, Any]:
        return {
            "verification_scope": "Local reference index only; live official-source retrieval is not configured.",
            "sources": [
                {
                    **source,
                    "is_verified": False,
                    "verification_method": "Local reference index match; confirm against the linked primary source.",
                }
                for source in cls.AUTHORITATIVE_DB
            ],
        }

    @classmethod
    def get_sources_for_case(cls, db: Session, case_id: str) -> List[Dict[str, Any]]:
        """Returns ONLY legal sources actually linked to the specified case docket."""
        db_sources = db.query(LegalSource).filter(LegalSource.case_id == case_id).all()
        return [
            {
                "id": s.id,
                "title": s.title,
                "citation": s.citation,
                "court": s.court,
                "jurisdiction": s.jurisdiction,
                "year": s.year,
                "authority_type": s.authority_type,
                "relevant_passage": s.relevant_passage,
                "source_url": s.source_url,
                "verification_status": s.verification_status,
            }
            for s in db_sources
        ]
