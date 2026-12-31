from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class DocumentResponse(BaseModel):
    id: str
    case_id: str
    uploader_id: str
    title: str
    file_name: str
    file_size: int
    file_type: str
    file_hash: str
    classification: str
    is_ocr: bool
    page_count: int
    is_confidential: bool
    created_at: datetime
    extracted_text_preview: Optional[str] = None

    class Config:
        from_attributes = True

class DocumentExtractResponse(BaseModel):
    document_id: str
    file_hash: str
    extracted_text: str
    classification: str
    key_facts: list[str] = []
    referenced_dates: list[str] = []
    named_entities: list[str] = []
