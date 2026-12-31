import hashlib
import os
from fastapi import UploadFile, HTTPException
from backend.app.config import settings

def calculate_sha256(file_bytes: bytes) -> str:
    hasher = hashlib.sha256()
    hasher.update(file_bytes)
    return hasher.hexdigest()

def validate_uploaded_file(file: UploadFile, content: bytes) -> tuple[str, str]:
    """
    Validates uploaded file against size limit and allowed extensions.
    Returns (cleaned_filename, file_extension).
    """
    # Check size
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=400,
            detail=f"File exceeds maximum allowed size of {settings.MAX_UPLOAD_SIZE_MB}MB"
        )
    
    # Check filename & extension
    filename = os.path.basename(file.filename or "uploaded_file")
    ext = os.path.splitext(filename)[1].lower()
    
    if ext not in settings.ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file format '{ext}'. Permitted formats: {', '.join(settings.ALLOWED_EXTENSIONS)}"
        )
    
    # Check magic bytes for security
    if ext == ".pdf" and not content.startswith(b"%PDF"):
        raise HTTPException(status_code=400, detail="Corrupted or invalid PDF header")
    elif ext in [".png"] and not content.startswith(b"\x89PNG\r\n\x1a\n"):
        raise HTTPException(status_code=400, detail="Corrupted or invalid PNG header")
    elif ext in [".jpg", ".jpeg"] and not (content.startswith(b"\xff\xd8\xff")):
        raise HTTPException(status_code=400, detail="Corrupted or invalid JPEG header")
        
    return filename, ext
