import os
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.schemas.document import DocumentResponse
from backend.app.models.document import Document
from backend.app.models.user import User
from backend.app.dependencies import get_current_user
from backend.app.services.document_service import DocumentService
from backend.app.services.permission_service import PermissionService
from backend.app.services.audit_service import AuditService
from backend.app.utils.file_validation import resolve_safe_storage_path, sanitize_display_filename

router = APIRouter(prefix="/documents", tags=["Documents"])


@router.post("/upload", response_model=DocumentResponse)
async def upload_document(
    case_id: str = Form(...),
    title: Optional[str] = Form(None),
    is_confidential: bool = Form(False),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    PermissionService.verify_case_access(db, case_id, current_user, "write")
    return await DocumentService.upload_document(
        db=db,
        file=file,
        case_id=case_id,
        user=current_user,
        custom_title=title,
        is_confidential=is_confidential,
    )


@router.get("/case/{case_id}", response_model=List[DocumentResponse])
def get_case_documents(
    case_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    PermissionService.verify_case_access(db, case_id, current_user, "read")
    docs = db.query(Document).filter(Document.case_id == case_id).all()
    return [d for d in docs if PermissionService.can_view_document(db, d, current_user)]


@router.get("/{document_id}/download")
def download_document(
    document_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document record not found")

    PermissionService.verify_case_access(db, doc.case_id, current_user, "read")
    if not PermissionService.can_view_document(db, doc, current_user):
        raise HTTPException(status_code=403, detail="Access denied: confidential document.")

    safe_path = resolve_safe_storage_path(doc.file_path)
    if not os.path.exists(safe_path):
        raise HTTPException(status_code=404, detail="Document file is unavailable in storage.")

    safe_name = sanitize_display_filename(doc.file_name)
    AuditService.log_action(
        db=db,
        action="DOWNLOAD_DOCUMENT",
        resource_type="document",
        resource_id=doc.id,
        user=current_user,
        case_id=doc.case_id,
        details={"file_hash": doc.file_hash},
    )

    return FileResponse(
        path=safe_path,
        filename=safe_name,
        media_type=doc.file_type or "application/octet-stream",
        headers={
            "X-Content-Type-Options": "nosniff",
            "Content-Disposition": f'attachment; filename="{safe_name}"',
            "Cache-Control": "no-store",
        },
    )
