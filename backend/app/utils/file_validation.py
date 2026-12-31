import hashlib
import io
import os
import re
import zipfile
from fastapi import UploadFile, HTTPException
from backend.app.config import settings

ALLOWED_MIME_TYPES: dict[str, set[str]] = {
    ".pdf": {"application/pdf", "application/x-pdf"},
    ".docx": {
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/octet-stream",
        "application/zip",
    },
    ".jpg": {"image/jpeg", "image/jpg"},
    ".jpeg": {"image/jpeg", "image/jpg"},
    ".png": {"image/png"},
    ".txt": {"text/plain", "application/octet-stream"},
}

MAX_DOCX_UNCOMPRESSED_BYTES = 50 * 1024 * 1024  # 50 MB zip-bomb cap


def calculate_sha256(file_bytes: bytes) -> str:
    hasher = hashlib.sha256()
    hasher.update(file_bytes)
    return hasher.hexdigest()


def sanitize_display_filename(raw_filename: str | None) -> str:
    """Produces a safe display filename without path separators or control chars."""
    base = os.path.basename((raw_filename or "uploaded_file").replace("\\", "/"))
    base = re.sub(r"[\x00-\x1f\x7f<>:\"/\\|?*]", "_", base).strip()
    if not base or base in {".", ".."}:
        base = "uploaded_file"
    if len(base) > 180:
        stem, ext = os.path.splitext(base)
        base = stem[:170] + ext[:10]
    return base


def resolve_safe_storage_path(file_path: str) -> str:
    """Ensures a resolved file path resides strictly inside settings.UPLOAD_DIR."""
    base_dir = os.path.realpath(settings.UPLOAD_DIR)
    candidate = os.path.realpath(file_path)
    if os.path.commonpath([base_dir, candidate]) != base_dir or candidate == base_dir:
        raise HTTPException(status_code=403, detail="Access denied: invalid document storage path.")
    return candidate


def _validate_docx_bytes(content: bytes) -> None:
    if not content.startswith(b"PK\x03\x04"):
        raise HTTPException(status_code=400, detail="Corrupted or invalid DOCX archive header.")
    try:
        with zipfile.ZipFile(io.BytesIO(content)) as zf:
            names = set(zf.namelist())
            if "[Content_Types].xml" not in names or "word/document.xml" not in names:
                raise HTTPException(status_code=400, detail="Invalid DOCX structure: missing required OOXML parts.")
            total_uncompressed = 0
            for info in zf.infolist():
                if info.filename.startswith("/") or ".." in info.filename.split("/"):
                    raise HTTPException(status_code=400, detail="Unsafe path detected inside DOCX archive.")
                total_uncompressed += info.file_size
                if total_uncompressed > MAX_DOCX_UNCOMPRESSED_BYTES:
                    raise HTTPException(status_code=400, detail="DOCX archive exceeds safe decompressed size limit.")
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=400, detail="Malformed or unreadable DOCX file.")


def validate_uploaded_file(file: UploadFile, content: bytes) -> tuple[str, str, str]:
    """
    Validates uploaded file against size limit, extension, MIME type, and file signature.
    Returns (safe_display_filename, file_extension, canonical_mime_type).
    """
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds maximum allowed size of {settings.MAX_UPLOAD_SIZE_MB}MB",
        )

    filename = sanitize_display_filename(file.filename)
    ext = os.path.splitext(filename)[1].lower()
    if ext not in settings.ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file format '{ext}'. Permitted formats: {', '.join(settings.ALLOWED_EXTENSIONS)}",
        )

    client_mime = (file.content_type or "").split(";")[0].strip().lower()
    allowed_mimes = ALLOWED_MIME_TYPES.get(ext, set())
    if client_mime and allowed_mimes and client_mime not in allowed_mimes:
        raise HTTPException(
            status_code=400,
            detail=f"MIME type '{client_mime}' does not match permitted types for '{ext}'.",
        )

    canonical_mime = "application/octet-stream"
    if ext == ".pdf":
        if not content.lstrip()[:5].startswith(b"%PDF-"):
            raise HTTPException(status_code=400, detail="Corrupted or invalid PDF header.")
        canonical_mime = "application/pdf"
    elif ext == ".png":
        if not content.startswith(b"\x89PNG\r\n\x1a\n"):
            raise HTTPException(status_code=400, detail="Corrupted or invalid PNG header.")
        canonical_mime = "image/png"
    elif ext in {".jpg", ".jpeg"}:
        if not content.startswith(b"\xff\xd8\xff"):
            raise HTTPException(status_code=400, detail="Corrupted or invalid JPEG header.")
        canonical_mime = "image/jpeg"
    elif ext == ".docx":
        _validate_docx_bytes(content)
        canonical_mime = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    elif ext == ".txt":
        if b"\x00" in content[:4096]:
            raise HTTPException(status_code=400, detail="Invalid TXT file: binary content detected.")
        try:
            content[:8192].decode("utf-8")
        except UnicodeDecodeError:
            try:
                content[:8192].decode("latin-1")
            except UnicodeDecodeError:
                raise HTTPException(status_code=400, detail="Invalid TXT file encoding.")
        canonical_mime = "text/plain"

    return filename, ext, canonical_mime
