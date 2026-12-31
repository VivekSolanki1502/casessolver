from backend.app.utils.logging_config import logger

def process_async_document_ocr(document_id: str):
    logger.info(f"Background task: Processing async OCR for document {document_id}")
