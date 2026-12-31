import os
import uuid
from sqlalchemy.orm import Session
from fastapi import UploadFile, HTTPException
from backend.app.config import settings
from backend.app.models.document import Document
from backend.app.models.user import User
from backend.app.utils.file_validation import (
    validate_uploaded_file,
    calculate_sha256,
    resolve_safe_storage_path,
)
from backend.app.ai.document_extractor import DocumentExtractor
from backend.app.services.audit_service import AuditService
from backend.app.services.analysis_service import AnalysisService
from backend.app.utils.logging_config import logger


class DocumentService:
    @staticmethod
    async def _read_with_limit(file: UploadFile, max_bytes: int) -> bytes:
        """Reads an upload in chunks so oversized payloads cannot exhaust memory."""
        chunks: list[bytes] = []
        total = 0
        chunk_size = 1024 * 1024  # 1 MB
        while True:
            chunk = await file.read(chunk_size)
            if not chunk:
                break
            total += len(chunk)
            if total > max_bytes:
                raise HTTPException(
                    status_code=413,
                    detail=f"File exceeds maximum allowed size of {settings.MAX_UPLOAD_SIZE_MB}MB",
                )
            chunks.append(chunk)
        return b"".join(chunks)

    @staticmethod
    async def upload_document(
        db: Session,
        file: UploadFile,
        case_id: str,
        user: User,
        custom_title: str | None = None,
        is_confidential: bool = False,
    ) -> Document:
        max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
        content = await DocumentService._read_with_limit(file, max_bytes)

        clean_filename, ext, canonical_mime = validate_uploaded_file(file, content)
        file_hash = calculate_sha256(content)

        # Ensure upload directory exists and store under a pure UUID filename (never client filename).
        os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
        stored_filename = f"{uuid.uuid4().hex}{ext}"
        file_path = resolve_safe_storage_path(os.path.join(settings.UPLOAD_DIR, stored_filename))

        try:
            with open(file_path, "wb") as f:
                f.write(content)
        except Exception as e:
            logger.error(f"Failed to persist uploaded document: {type(e).__name__}")
            raise HTTPException(status_code=500, detail="Failed to write document to secure storage")

        # Safe text extraction & classification (never fabricates contents)
        try:
            extracted_text, is_ocr, page_count = DocumentExtractor.extract_text(file_path, ext)
            classification = DocumentExtractor.classify_document(clean_filename, extracted_text)
        except Exception as e:
            logger.warning(f"Document extraction failed for ext={ext}: {type(e).__name__}")
            extracted_text, is_ocr, page_count = "", False, 1
            classification = DocumentExtractor.classify_document(clean_filename, "")

        doc = Document(
            case_id=case_id,
            uploader_id=user.id,
            title=(custom_title or clean_filename).strip()[:255],
            file_name=clean_filename,
            file_path=file_path,
            file_size=len(content),
            file_type=canonical_mime,
            file_hash=file_hash,
            classification=classification,
            extracted_text=extracted_text,
            is_ocr=is_ocr,
            page_count=page_count,
            is_confidential=is_confidential,
        )
        try:
            db.add(doc)
            db.flush()
            AnalysisService.mark_case_brief_stale(
                db,
                case_id=case_id,
                source_type="document",
                source_id=doc.id,
            )
            db.commit()
            db.refresh(doc)
        except Exception:
            db.rollback()
            # Clean up orphaned file if DB transaction failed
            try:
                if os.path.exists(file_path):
                    os.remove(file_path)
            except OSError:
                pass
            raise HTTPException(status_code=500, detail="Failed to save document metadata.")

        AuditService.log_action(
            db=db,
            action="UPLOAD_DOCUMENT",
            resource_type="document",
            resource_id=doc.id,
            user=user,
            case_id=case_id,
            details={
                "file_hash": file_hash,
                "file_size": len(content),
                "classification": classification,
                "is_confidential": is_confidential,
            },
        )
        return doc
