from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from typing import List, Optional
import os
from backend.app.database import get_db
from backend.app.schemas.document import DocumentResponse
from backend.app.models.document import Document
from backend.app.models.user import User
from backend.app.dependencies import get_current_user
from backend.app.services.document_service import DocumentService
from backend.app.services.permission_service import PermissionService

router = APIRouter(prefix="/documents", tags=["Documents"])

@router.post("/upload", response_model=DocumentResponse)
async def upload_document(
    case_id: str = Form(...),
    title: Optional[str] = Form(None),
    is_confidential: bool = Form(False),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    PermissionService.verify_case_access(db, case_id, current_user, "write")
    doc = await DocumentService.upload_document(
        db=db,
        file=file,
        case_id=case_id,
        user=current_user,
        custom_title=title,
        is_confidential=is_confidential
    )
    return doc

@router.get("/case/{case_id}", response_model=List[DocumentResponse])
def get_case_documents(case_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    PermissionService.verify_case_access(db, case_id, current_user, "read")
    return db.query(Document).filter(Document.case_id == case_id).all()

@router.get("/{document_id}/download")
def download_document(document_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document record not found")

    PermissionService.verify_case_access(db, doc.case_id, current_user, "read")
    if not os.path.exists(doc.file_path):
        raise HTTPException(status_code=404, detail="Physical document file missing from storage repository")

    return FileResponse(
        path=doc.file_path,
        filename=doc.file_name,
        media_type=doc.file_type
    )
