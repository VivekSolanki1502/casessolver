from typing import List, Dict, Any


class EvidenceAnalyzer:
    @staticmethod
    def analyze_contradictions(
        plaintiff_claims: List[str],
        defendant_claims: List[str],
        evidence_items: List[Dict[str, Any]],
    ) -> List[Dict[str, Any]]:
        """
        Reports evidentiary balance and potential gaps strictly from submitted records.
        Does NOT fabricate factual contradictions or judicial recommendations.
        """
        findings: List[Dict[str, Any]] = []
        p_ev = [e for e in (evidence_items or []) if e.get("party_type") == "plaintiff"]
        d_ev = [e for e in (evidence_items or []) if e.get("party_type") == "defendant"]

        if p_ev and not d_ev:
            findings.append({
                "issue": "One-Sided Evidentiary Record",
                "plaintiff_assertion": f"{len(p_ev)} plaintiff evidence item(s) recorded.",
                "plaintiff_proof": ", ".join([e.get("evidence_tag") or e.get("title", "Item") for e in p_ev[:5]]),
                "defendant_assertion": "Insufficient verified information available.",
                "defendant_proof": "No defendant evidence submitted on record.",
                "status": "Pending Opposing Submission",
                "recommendation_for_judge": "Await defendant response/evidence before weighing disputed facts.",
            })
        elif d_ev and not p_ev:
            findings.append({
                "issue": "Missing Plaintiff Documentary Proof",
                "plaintiff_assertion": "Insufficient verified information available.",
                "plaintiff_proof": "No plaintiff evidence submitted on record.",
                "defendant_assertion": f"{len(d_ev)} defendant evidence item(s) recorded.",
                "defendant_proof": ", ".join([e.get("evidence_tag") or e.get("title", "Item") for e in d_ev[:5]]),
                "status": "Pending Plaintiff Submission",
                "recommendation_for_judge": "Verify whether plaintiff intends to file supporting documentary evidence.",
            })

        unverified_hash = [e for e in (evidence_items or []) if not e.get("hash_verified")]
        if unverified_hash:
            findings.append({
                "issue": "Evidence Integrity Check Incomplete",
                "plaintiff_assertion": f"{len(unverified_hash)} exhibit(s) lack verified SHA-256 document linkage.",
                "plaintiff_proof": ", ".join([e.get("evidence_tag") or e.get("title", "Item") for e in unverified_hash[:5]]),
                "defendant_assertion": "N/A",
                "defendant_proof": "N/A",
                "status": "Integrity Verification Required",
                "recommendation_for_judge": "Direct registry scrutiny of original document files and checksums.",
            })

        return findings
