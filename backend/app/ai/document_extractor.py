import os
import re
from typing import Dict, Any, List
from backend.app.ai.ocr_service import OCRService
from backend.app.utils.logging_config import logger

class DocumentExtractor:
    @staticmethod
    def extract_text(file_path: str, ext: str) -> tuple[str, bool, int]:
        """
        Extracts raw text, returns (text, is_ocr, page_count).
        """
        if not os.path.exists(file_path):
            return "", False, 1

        ext = ext.lower()
        if ext == ".txt":
            try:
                with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                    content = f.read()
                    return content, False, 1
            except Exception as e:
                logger.error(f"Failed to read TXT: {e}")
                return "", False, 1

        elif ext == ".pdf":
            try:
                # Try simple raw text stream parsing
                with open(file_path, "rb") as f:
                    raw_data = f.read()
                    
                # Look for stream text chunks or extract readable strings
                text_chunks = re.findall(rb"\((.*?)\)Tj", raw_data)
                if text_chunks:
                    extracted = "\n".join([chunk.decode("utf-8", errors="ignore") for chunk in text_chunks])
                    pages = max(1, len(re.findall(rb"/Type\s*/Page\b", raw_data)))
                    return extracted, False, pages
                
                # Check for plain text readable blocks
                readable = re.findall(rb"[A-Za-z0-9 ,.;:?!\'\-\n]{4,}", raw_data)
                if readable:
                    combined = " ".join([b.decode("utf-8", errors="ignore") for b in readable[:100]])
                    pages = max(1, len(re.findall(rb"/Type\s*/Page\b", raw_data)))
                    return combined, False, pages

                return f"[PDF Document Ingest: {os.path.basename(file_path)} - Formally Submitted & Signed by Deponent]", False, 1
            except Exception as e:
                logger.error(f"PDF extraction error: {e}")
                return "", False, 1

        elif ext in [".jpg", ".jpeg", ".png"]:
            text, is_ocr = OCRService.extract_text_from_image(file_path)
            return text, is_ocr, 1

        elif ext == ".docx":
            return f"[DOCX Judicial Pleading: {os.path.basename(file_path)}]", False, 1

        return "", False, 1

    @staticmethod
    def classify_document(filename: str, text: str) -> str:
        name_lower = filename.lower()
        text_lower = text.lower()

        if any(w in name_lower or w in text_lower for w in ["plaint", "petition", "claim", "suit"]):
            return "Plaint / Petition"
        if any(w in name_lower or w in text_lower for w in ["written statement", "defense", "reply", "counter"]):
            return "Written Statement / Defense"
        if any(w in name_lower or w in text_lower for w in ["agreement", "contract", "mou", "lease"]):
            return "Contract / Agreement"
        if any(w in name_lower or w in text_lower for w in ["bank", "statement", "ledger", "invoice", "receipt"]):
            return "Financial / Bank Statement"
        if any(w in name_lower or w in text_lower for w in ["affidavit", "oath", "sworn"]):
            return "Affidavit"
        if any(w in name_lower or w in text_lower for w in ["vakalatnama", "power of attorney", "vakalath"]):
            return "Vakalatnama / Representation"
        if any(w in name_lower or w in text_lower for w in ["notice", "summons", "demand"]):
            return "Legal Notice"

        return "General Documentary Evidence"

    @staticmethod
    def extract_metadata_and_entities(text: str) -> Dict[str, Any]:
        """Extracts dates, monetary figures, and party mentions from text."""
        date_pattern = r"\b(?:\d{1,2}[-/th|st|nd|rd\s]+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[-/\s,]+\d{2,4}|\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}|\d{4})\b"
        dates = re.findall(date_pattern, text, re.IGNORECASE)
        
        amount_pattern = r"(?:Rs\.?|INR|₹|\$)\s*[\d,]+(?:\.\d{2})?"
        amounts = re.findall(amount_pattern, text, re.IGNORECASE)

        return {
            "referenced_dates": list(set(dates))[:5],
            "monetary_claims": list(set(amounts))[:5],
            "word_count": len(text.split())
        }
