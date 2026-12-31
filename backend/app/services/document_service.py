import os
import uuid
from sqlalchemy.orm import Session
from fastapi import UploadFile, HTTPException
from backend.app.config import settings
from backend.app.models.document import Document
from backend.app.models.user import User
from backend.app.utils.file_validation import validate_uploaded_file, calculate_sha256
from backend.app.ai.document_extractor import DocumentExtractor
from backend.app.services.audit_service import AuditService
from backend.app.utils.logging_config import logger

class DocumentService:
    @staticmethod
    async def upload_document(
        db: Session,
        file: UploadFile,
        case_id: str,
        user: User,
        custom_title: str = None,
        is_confidential: bool = False
    ) -> Document:
        # Read content
        content = await file.read()
        
        # Validate file
        clean_filename, ext = validate_uploaded_file(file, content)
        
        # Calculate SHA-256 hash
        file_hash = calculate_sha256(content)
        
        # Save to disk with secure uuid filename
        stored_filename = f"{uuid.uuid4()}_{clean_filename}"
        file_path = os.path.join(settings.UPLOAD_DIR, stored_filename)
        
        try:
            with open(file_path, "wb") as f:
                f.write(content)
        except Exception as e:
            logger.error(f"Failed to write file to disk: {e}")
            raise HTTPException(status_code=500, detail="Failed to write document to secure storage")

        # Extract text & classify
        extracted_text, is_ocr, page_count = DocumentExtractor.extract_text(file_path, ext)
        classification = DocumentExtractor.classify_document(clean_filename, extracted_text)

        doc = Document(
            case_id=case_id,
            uploader_id=user.id,
            title=custom_title or clean_filename,
            file_name=clean_filename,
            file_path=file_path,
            file_size=len(content),
            file_type=file.content_type or "application/octet-stream",
            file_hash=file_hash,
            classification=classification,
            extracted_text=extracted_text,
            is_ocr=is_ocr,
            page_count=page_count,
            is_confidential=is_confidential
        )
        db.add(doc)
        db.commit()
        db.refresh(doc)

        AuditService.log_action(
            db=db,
            action="UPLOAD_DOCUMENT",
            resource_type="document",
            resource_id=doc.id,
            user=user,
            case_id=case_id,
            details={
                "file_name": clean_filename,
                "file_hash": file_hash,
                "file_size": len(content),
                "classification": classification
            }
        )

        return doc
