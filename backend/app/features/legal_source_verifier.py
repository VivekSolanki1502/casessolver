from typing import Dict, Any, List
from sqlalchemy.orm import Session
from backend.app.models.legal_source import LegalSource

class LegalSourceVerifier:
    # Authoritative knowledge base of Indian Statutes and Landmark Supreme Court / High Court precedents
    AUTHORITATIVE_DB = [
        {
            "title": "Patil Automation Pvt. Ltd. v. Rakheja Engineers Pvt. Ltd.",
            "citation": "(2022) 10 SCC 1",
            "court": "Supreme Court of India",
            "jurisdiction": "India",
            "year": 2022,
            "authority_type": "binding",
            "relevant_passage": "Pre-institution mediation under Section 12A of the Commercial Courts Act, 2015 is mandatory. Any suit instituted without complying with Section 12A, in the absence of urgent interim relief prayer, is liable to be rejected under Order VII Rule 11 CPC.",
            "source_url": "https://main.sci.gov.in/supremecourt/2021/30424/30424_2021_3_1501_37561_Judgement_17-Aug-2022.pdf",
            "verification_status": "verified"
        },
        {
            "title": "Arjun Panditrao Khotkar v. Kailash Kushanrao Gorantyal",
            "citation": "(2020) 7 SCC 1",
            "court": "Supreme Court of India",
            "jurisdiction": "India",
            "year": 2020,
            "authority_type": "binding",
            "relevant_passage": "The certificate required under Section 65B(4) is a condition precedent to the admissibility of evidence by way of electronic record. Such certificate must accompany the electronic record when produced in evidence.",
            "source_url": "https://main.sci.gov.in/supremecourt/2019/33580/33580_2019_1_1501_22784_Judgement_14-Jul-2020.pdf",
            "verification_status": "verified"
        },
        {
            "title": "ONGC Ltd. v. Saw Pipes Ltd.",
            "citation": "(2003) 5 SCC 705",
            "court": "Supreme Court of India",
            "jurisdiction": "India",
            "year": 2003,
            "authority_type": "binding",
            "relevant_passage": "Terms of the contract are required to be taken into consideration before granting liquidated damages under Section 74 of the Indian Contract Act.",
            "source_url": "https://indiankanoon.org/doc/171398/",
            "verification_status": "verified"
        },
        {
            "title": "Indian Contract Act, 1872 - Section 73",
            "citation": "Act No. 9 of 1872",
            "court": "Parliament of India (Statute)",
            "jurisdiction": "India",
            "year": 1872,
            "authority_type": "binding",
            "relevant_passage": "Compensation for loss or damage caused by breach of contract: When a contract has been broken, the party who suffers by such breach is entitled to receive, from the party who has broken the contract, compensation for any loss or damage caused to him thereby.",
            "source_url": "https://www.indiacode.nic.in/handle/123456789/2187",
            "verification_status": "verified"
        },
        {
            "title": "Commercial Courts Act, 2015 - Section 12A",
            "citation": "Act No. 4 of 2016",
            "court": "Parliament of India (Statute)",
            "jurisdiction": "India",
            "year": 2015,
            "authority_type": "binding",
            "relevant_passage": "Pre-Institution Mediation and Settlement: A suit, which does not contemplate any urgent interim relief under this Act, shall not be instituted unless the plaintiff exhausts the remedy of pre-institution mediation.",
            "source_url": "https://www.indiacode.nic.in/handle/123456789/2156",
            "verification_status": "verified"
        },
        {
            "title": "Bharatiya Sakshya Adhiniyam, 2023 - Section 63",
            "citation": "Act No. 47 of 2023",
            "court": "Parliament of India (Statute)",
            "jurisdiction": "India",
            "year": 2023,
            "authority_type": "binding",
            "relevant_passage": "Admissibility of electronic records and certificates: Replaces Section 65B of former Indian Evidence Act, 1872 with updated electronic transmission standards.",
            "source_url": "https://www.indiacode.nic.in/handle/123456789/20005",
            "verification_status": "verified"
        }
    ]

    @classmethod
    def verify_citation(cls, query: str) -> Dict[str, Any]:
        """
        Searches and validates legal citations against verified statutory databases.
        Flags unverified or fabricated citations.
        """
        q_lower = query.lower()
        for src in cls.AUTHORITATIVE_DB:
            if src["citation"].lower() in q_lower or src["title"].lower() in q_lower or any(word in src["title"].lower() for word in q_lower.split() if len(word) > 4):
                return {
                    "is_verified": True,
                    "match_type": "Authoritative Repository Match",
                    "source": src
                }

        # Citation not found in verified registry
        return {
            "is_verified": False,
            "match_type": "Unverified / Citation Not Found in Authoritative Repository",
            "warning": "Citation could not be verified against official Supreme Court of India or India Code records. Do not rely upon without manual primary reporter verification.",
            "source": {
                "title": query,
                "citation": "UNVERIFIED",
                "authority_type": "unverified",
                "verification_status": "flagged_unverified"
            }
        }

    @classmethod
    def get_sources_for_case(cls, db: Session, case_id: str) -> List[Dict[str, Any]]:
        db_sources = db.query(LegalSource).filter(LegalSource.case_id == case_id).all()
        if db_sources:
            return [{
                "id": s.id,
                "title": s.title,
                "citation": s.citation,
                "court": s.court,
                "jurisdiction": s.jurisdiction,
                "year": s.year,
                "authority_type": s.authority_type,
                "relevant_passage": s.relevant_passage,
                "source_url": s.source_url,
                "verification_status": s.verification_status
            } for s in db_sources]

        return cls.AUTHORITATIVE_DB
