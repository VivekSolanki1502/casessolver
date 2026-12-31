# NyayaFlow — Remediation Implementation Plan

## Principles
- Preserve existing React 19 + FastAPI + SQLAlchemy architecture and API contracts.
- Never delete existing records in `nyayaflow.db` or overwrite `backend/.env`.
- Fix P0 security and AI integrity defects before dependent features and test expansion.
- Verify every fix with real automated tests and live checks.

## Execution Order

### Stage 1 — Security Remediation (Phase 2)
1. **Configuration & Secrets (`config.py`, `main.py`, `backend/.env.example`)**:
   - Resolve `backend/.env` deterministically relative to package root.
   - Add `ENVIRONMENT`, `DEMO_MODE`, `ALLOWED_ORIGINS`.
   - Reject missing/weak `SECRET_KEY` when `ENVIRONMENT != "development"` and `not DEMO_MODE`.
   - Replace wildcard CORS with parsed `ALLOWED_ORIGINS` allowlist.
2. **Authentication (`utils/security.py`, `dependencies.py`, `services/auth_service.py`, `api/routes/auth.py`, `schemas/auth.py`)**:
   - Use timezone-aware UTC (`datetime.now(timezone.utc)`) with `iat`/`exp` claims.
   - Restrict public `/auth/register` to `plaintiff`, `defendant`, `plaintiff_lawyer`, `defendant_lawyer`.
   - Force `is_verified=False` for lawyers; normalize emails; enforce minimum password length (8+ chars).
   - Gate `/auth/demo-login/{role_name}` behind `settings.DEMO_MODE`.
   - Return `403` for inactive accounts.
3. **Authorization & Case Isolation (`permission_service.py`, `case_service.py`, `lawyers.py`, `cases.py`, `judicial_orders.py`, `legal_research.py`, `hearings.py`, `evidence.py`, `audit_logs.py`, `case_connection.py`)**:
   - Enforce case existence check first, then role + assignment checks:
     - `admin`: administrative access (cannot sign/record judicial orders as judge).
     - `judge`: assigned cases only (`assigned_judge_id == user.id`).
     - `court_staff`: assigned cases + unassigned registry intake queue (`assigned_staff_id is None or assigned_staff_id == user.id`) for scrutiny/assignment.
     - `plaintiff`/`defendant`: own created cases or matching party record.
     - `plaintiff_lawyer`/`defendant_lawyer`: **only** `verification_status == "verified"` assignments.
   - Add `POST /api/cases/{case_id}/assign` (court_staff/admin) to assign judge & staff cleanly.
   - Fix `lawyers.py` so lawyers can request `pending` representation without bypassing Vakalatnama verification.
   - Fix `judicial_orders.py` to restrict order recording/signing strictly to the assigned `judge`.
   - Add missing `verify_case_access` to `/legal-research/sources/{case_id}`.
   - Scope `case_connection.py` and `audit_logs.py` to prevent cross-case data leakage.
   - Filter confidential documents (`is_confidential=True`) to uploader, assigned judge, assigned staff, and admin.
4. **File Security & Logging (`file_validation.py`, `document_service.py`, `documents.py`, `logging_config.py`, `email_service.py`)**:
   - Stream upload with max size cap before full read.
   - Validate extension, MIME allowlist, and magic bytes (PDF, PNG, JPEG, DOCX zip+`[Content_Types].xml`, TXT UTF-8/no NUL).
   - Store on disk as pure `{uuid}{ext}` with `os.path.realpath` containment checks on upload & download.
   - Add `X-Content-Type-Options: nosniff`, `Content-Disposition`, and download audit log.
   - Roll back DB / delete orphaned file if upload commit fails.
   - Escape all HTML fields in email templates and validate URL schemes.
   - Add secret/token redaction filter to logging configuration.

### Stage 2 — AI Engineering & Extraction Remediation (Phase 3)
1. **Gemini Client (`ai/gemini_client.py`)**:
   - Structured `AIResponse` dataclass with explicit statuses: `success`, `not_configured`, `unavailable`, `invalid_response`, `request_failed`.
   - Timeout, limited exponential retry for 429/5xx, JSON validation, safe error logging, default model `gemini-2.5-flash` (configurable via `AI_MODEL`).
2. **Real Document Extraction (`ai/document_extractor.py`, `ai/ocr_service.py`)**:
   - Real DOCX XML paragraph extraction via stdlib `zipfile` + `xml.etree.ElementTree` (capped uncompressed size against zip bombs).
   - Safe PDF text extraction without fabricating `"Signed by Deponent"`.
   - Honest OCR unavailability message when Tesseract is absent.
3. **Source-Grounded Analysis & Brief (`ai/balanced_analysis.py`, `ai/judicial_brief_generator.py`, `ai/timeline_generator.py`, `ai/evidence_analyzer.py`)**:
   - Remove ALL hardcoded fabricated case findings, exhibits, damages, dates, and recommendations.
   - Build source-grounded retrieval context from actual case record, parties, documents (extracted text chunks + hashes), and evidence items.
   - Record AI generation status metadata (`model_version` reflects actual source: `gemini:*` vs `source-grounded-deterministic:v2`), explicitly state `"Insufficient verified information available."` when missing, and label outputs unverified until human judicial review.
4. **Evidence Graph & Citation Verifier (`features/evidence_graph.py`, `features/legal_source_verifier.py`)**:
   - Build evidence graph strictly from real case, parties, claims (only from actual allegations/relief text), documents, and evidence items.
   - Fix `verify_citation` to eliminate false-positive single-word matching and return exact statuses (`Verified`, `Partially verified`, `Unverified`, `Contradicted`, `Source unavailable`).
   - Return only case-linked `LegalSource` rows from `get_sources_for_case` (empty list if none linked).

### Stage 3 — Backend & Database Integrity (Phases 4 & 5)
1. Enable SQLite `PRAGMA foreign_keys=ON` in `database.py`.
2. Add atomic single-transaction case creation + rollback protection in `case_service.py` and `evidence_service.py`.
3. Fix `email_service.py` test-mode status (`"test_mode"` instead of `"sent"`), handle SMTP SSL (465) and TLS (587), add accurate `/api/health` reporting, and add status-change / lawyer / staff notifications with idempotency keys.
4. Initialize **Alembic** (`alembic.ini`, `backend/migrations/`) with baseline migration and safe non-destructive stamp/upgrade path preserving `nyayaflow.db`.
5. Migrate Pydantic v2 `ConfigDict(from_attributes=True)` and timezone-aware UTC datetimes where touched.

### Stage 4 — Frontend Repair (Phase 6)
1. Fix authenticated document download in `DocumentViewer.tsx` (Blob download with JWT header).
2. Fix stored XSS rendering in `NotificationsPage.tsx` (sandboxed `<iframe sandbox="" srcDoc={...} />`) and display `test_mode` status clearly in `NotificationsPage.tsx` and `EmailStatus.tsx`.
3. Surface real API errors and states in `JudgeDashboardPage`, `LawyerDashboardPage` (real `is_verified` badge), `CourtStaffDashboardPage`, `AuditLogsPage`, `LegalResearchPage`, `EvidenceList` (add Reject button + error handling).
4. Add optional counsel inputs to `CaseForm.tsx` and fix loading spinner button contrast in `RegisterPage.tsx`.
5. Add clean `frontend` API helper `downloadDocument` and verify `npm run lint` + `npm run build`.

### Stage 5 — Automated Tests & Final Verification (Phases 7–10)
1. Add `backend/tests/conftest.py` using an isolated temporary SQLite database and `UPLOAD_DIR`.
2. Expand pytest suite covering auth, invalid/expired JWT, demo-mode off, privilege escalation, horizontal/vertical RBAC, unassigned judge, unverified lawyer, cross-case doc link/download, file validation/oversize/zip-bomb/traversal, Gemini missing/failure/invalid JSON, no fabricated fallback, citation verification false positives, DB rollback, and email test-mode honesty.
3. Add frontend Vitest tests or lightweight Node verification + `npm run lint` + `npm run build`.
4. Run live server verification and write final documentation deliverables (`SECURITY_REPORT.md`, `AI_RELIABILITY_REPORT.md`, `TEST_REPORT.md`, `API_CHANGELOG.md`, `DEPLOYMENT_GUIDE.md`).
