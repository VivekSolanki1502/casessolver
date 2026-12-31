import os
import re
import zipfile
import xml.etree.ElementTree as ET
from typing import Dict, Any
from backend.app.ai.ocr_service import OCRService
from backend.app.utils.logging_config import logger

_WORD_NS = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
_MAX_XML_BYTES = 20 * 1024 * 1024  # 20 MB cap on word/document.xml


class DocumentExtractor:
    @staticmethod
    def _extract_docx_text(file_path: str) -> tuple[str, bool, int]:
        """Extracts paragraph text from DOCX using Python stdlib zipfile + ElementTree."""
        try:
            with zipfile.ZipFile(file_path, "r") as zf:
                if "word/document.xml" not in zf.namelist():
                    return "DOCX extraction failed: missing word/document.xml.", False, 1
                info = zf.getinfo("word/document.xml")
                if info.file_size > _MAX_XML_BYTES:
                    return "DOCX extraction aborted: document XML exceeds safe processing limit.", False, 1
                xml_bytes = zf.read("word/document.xml")

            root = ET.fromstring(xml_bytes)
            paragraphs: list[str] = []
            for p in root.iter(f"{_WORD_NS}p"):
                runs = [t.text for t in p.iter(f"{_WORD_NS}t") if t.text]
                line = "".join(runs).strip()
                if line:
                    paragraphs.append(line)

            text = "\n".join(paragraphs).strip()
            if not text:
                return "No extractable text found in DOCX document.", False, 1
            # Rough page estimate based on ~400 words/page
            est_pages = max(1, (len(text.split()) + 399) // 400)
            return text, False, est_pages
        except Exception as e:
            logger.warning(f"DOCX extraction error: {type(e).__name__}")
            return "DOCX extraction failed: malformed or unsupported document structure.", False, 1

    @staticmethod
    def _extract_pdf_text(file_path: str) -> tuple[str, bool, int]:
        """Uses pypdf if installed; otherwise performs conservative literal stream extraction."""
        try:
            import pypdf  # type: ignore

            reader = pypdf.PdfReader(file_path)
            pages_text = [(page.extract_text() or "").strip() for page in reader.pages]
            combined = "\n\n".join([p for p in pages_text if p]).strip()
            page_count = max(1, len(reader.pages))
            if combined:
                return combined, False, page_count
            return "No machine-readable text extracted from PDF (document may be scanned; OCR required).", False, page_count
        except ImportError:
            pass
        except Exception as e:
            logger.warning(f"pypdf extraction failed: {type(e).__name__}")

        # Conservative stdlib fallback: extract ONLY genuine PDF Tj string literals
        try:
            with open(file_path, "rb") as f:
                raw_data = f.read()
            pages = max(1, len(re.findall(rb"/Type\s*/Page\b", raw_data)))
            chunks = re.findall(rb"\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj", raw_data)
            decoded = []
            for c in chunks:
                text = c.decode("latin-1", errors="ignore").replace(r"\(", "(").replace(r"\)", ")").strip()
                if text:
                    decoded.append(text)
            if decoded:
                return "\n".join(decoded), False, pages
            return (
                "No extractable text stream found in PDF (compressed streams or scanned PDF require pypdf/OCR). "
                "Manual inspection of the original file is required.",
                False,
                pages,
            )
        except Exception as e:
            logger.warning(f"PDF extraction error: {type(e).__name__}")
            return "PDF extraction failed: unreadable document.", False, 1

    @staticmethod
    def extract_text(file_path: str, ext: str) -> tuple[str, bool, int]:
        """
        Extracts real text from supported documents without fabricating content.
        Returns (text, is_ocr, page_count).
        """
        if not os.path.exists(file_path):
            return "", False, 1

        ext = ext.lower()
        if ext == ".txt":
            try:
                with open(file_path, "r", encoding="utf-8", errors="replace") as f:
                    content = f.read().strip()
                return content, False, 1
            except Exception as e:
                logger.warning(f"TXT extraction failed: {type(e).__name__}")
                return "", False, 1
        if ext == ".pdf":
            return DocumentExtractor._extract_pdf_text(file_path)
        if ext == ".docx":
            return DocumentExtractor._extract_docx_text(file_path)
        if ext in {".jpg", ".jpeg", ".png"}:
            text, is_ocr = OCRService.extract_text_from_image(file_path)
            return text, is_ocr, 1

        return "", False, 1

    @staticmethod
    def chunk_text(text: str, chunk_size: int = 1200, overlap: int = 150) -> list[str]:
        """Splits extracted text into overlapping chunks for source-grounded analysis."""
        clean = (text or "").strip()
        if not clean:
            return []
        if len(clean) <= chunk_size:
            return [clean]
        chunks: list[str] = []
        start = 0
        while start < len(clean):
            end = min(len(clean), start + chunk_size)
            chunks.append(clean[start:end])
            if end == len(clean):
                break
            start = max(start + 1, end - overlap)
        return chunks

    @staticmethod
    def classify_document(filename: str, text: str) -> str:
        name_lower = (filename or "").lower()
        text_lower = (text or "").lower()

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
        if any(w in name_lower or w in text_lower for w in ["65b", "section 63", "electronic certificate"]):
            return "Electronic Evidence Certificate"

        return "General Documentary Evidence"

    @staticmethod
    def extract_metadata_and_entities(text: str) -> Dict[str, Any]:
        """Extracts dates, monetary figures, and word count from actual text."""
        content = text or ""
        date_pattern = r"\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}|\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4})\b"
        dates = sorted(set(re.findall(date_pattern, content, re.IGNORECASE)))

        amount_pattern = r"(?:Rs\.?|INR|₹|\$)\s*[\d,]+(?:\.\d{2})?"
        amounts = sorted(set(re.findall(amount_pattern, content, re.IGNORECASE)))

        return {
            "referenced_dates": dates[:10],
            "monetary_claims": amounts[:10],
            "word_count": len(content.split()),
        }
