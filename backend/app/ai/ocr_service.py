import importlib.util
from backend.app.utils.logging_config import logger


class OCRService:
    @staticmethod
    def is_available() -> bool:
        return bool(importlib.util.find_spec("pytesseract") and importlib.util.find_spec("PIL"))

    @staticmethod
    def extract_text_from_image(file_path: str) -> tuple[str, bool]:
        """
        Attempts real OCR using pytesseract + Pillow when installed.
        Never fabricates scan text, seals, or signatures when OCR is unavailable.
        Returns (extracted_text, is_ocr_succeeded).
        """
        if not OCRService.is_available():
            logger.info("OCR skipped: pytesseract/Pillow not installed in this environment.")
            return (
                "OCR unavailable: Optical character recognition engine (Tesseract/pytesseract) is not installed on this server. "
                "Manual review of the original image is required.",
                False,
            )

        try:
            import pytesseract
            from PIL import Image

            with Image.open(file_path) as img:
                text = (pytesseract.image_to_string(img) or "").strip()
            if not text:
                return "OCR completed, but no legible text was detected in the uploaded image.", True
            return text, True
        except Exception as e:
            logger.warning(f"OCR extraction failed: {type(e).__name__}")
            return "OCR failed: unable to process the uploaded image. Manual review is required.", False
