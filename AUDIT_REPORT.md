# NyayaFlow — Complete Codebase Audit Report

**Audit Date:** 2026-12-31
**Scope:** Full repository (`backend/`, `frontend/`, `database/`, `docs/`, tests, config, dependencies)
**Runtime Baseline:** Python 3.12.10, FastAPI 0.142.2, SQLAlchemy 2.0.54, SQLite (`nyayaflow.db`), React 19.2.8, TypeScript ~6.0.2, Vite 8.3.0, Alembic (installed).

---

## 1. Architecture Overview

- **Backend (`backend/app/`)**: FastAPI application with 16 route modules mounted under `/api`: `auth`, `users`, `cases`, `parties`, `lawyers`, `documents`, `evidence`, `notifications`, `hearings`, `legal_research`, `related_cases`, `readiness`, `evidence_graph`, `judicial_briefs`, `judicial_orders`, `audit_logs`, plus `/api/health`.
- **Persistence (`backend/app/models/`)**: 12 SQLAlchemy ORM models (`User`, `Case`, `Party`, `LawyerAssignment`, `Document`, `Evidence`, `Hearing`, `LegalSource`, `AnalysisReport`, `JudicialOrder`, `Notification`, `AuditLog`) using SQLite by default and `Base.metadata.create_all()` on startup.
- **Frontend (`frontend/src/`)**: React 19 + TypeScript + Tailwind v4 SPA with Vite dev proxy (`/api` → `http://localhost:8000`), role-based sidebar navigation, 17 pages, 7 services, `AuthContext`, and `LanguageContext`.
- **Testing Baseline**: 6 pytest files (9 tests) executing directly against the live `nyayaflow.db` file (polluting it with test records). Frontend has `oxlint` (0 errors, 83 warnings) and no automated test runner.

---

## 2. Summary of Verified Findings by Severity

| Severity | Count | Key Categories |
|----------|-------|----------------|
| **P0 — Critical Security / Correctness** | 14 | Privilege escalation via `/auth/register`, unconditional `/auth/demo-login`, hardcoded `SECRET_KEY`, wildcard CORS with credentials, unrestricted judge/staff/lawyer case access, missing authz on `/legal-research/sources/{case_id}`, cross-case document linking & leakage, fabricated AI/timeline/evidence-graph/OCR fallbacks, false-positive citation verification, stored XSS in email template + `dangerouslySetInnerHTML`, broken authenticated document download (`<a href>`) |
| **P1 — Major Functionality** | 11 | Email test mode reports `delivery_status="sent"`, fake health check claims (`"SMTP Connected"`), silent Gemini failures, no DOCX/PDF real extraction handling, missing Alembic migrations, SQLite FK enforcement disabled, non-atomic case creation, missing error handling on key frontend actions, unvalidated enum status inputs, `admin` able to record/sign judicial orders, missing isolated pytest DB |
| **P2 — Important Improvements** | 7 | Audit log case scoping, confidential document filtering, missing notification idempotency/lawyer alerts, `datetime.utcnow()` deprecations, missing input validation/password strength/email normalization, lawyer dashboard hardcoded `"Verified"` badge, `CaseForm` missing optional lawyer inputs |
| **P3 — UI/UX & Maintainability** | 5 | Pydantic v2 `ConfigDict` migration, `oxlint` unused import warnings, `RegisterPage` button loading spinner contrast, `DocumentViewer` and `EvidenceList` reject button UX, frontend automated tests |

---

## 3. Detailed Findings

### Security & Authorization
1. **P0 | `backend/app/services/auth_service.py` (`register_user`)**: Accepts arbitrary `role` values including `admin`, `judge`, and `court_staff`, and sets `is_verified=True` for `admin`. Allows anonymous account creation with full administrative privilege escalation.
2. **P0 | `backend/app/api/routes/auth.py` (`demo_login`)**: `POST /api/auth/demo-login/{role_name}` is always enabled without an environment flag (`DEMO_MODE`), granting valid JWTs for any role including `admin` and `judge`.
3. **P0 | `backend/app/config.py` (`Settings.SECRET_KEY`)**: Hardcoded fallback JWT signing key `"nyayaflow_super_secure_jwt_secret_key_2026_judicial_platform"` allows forging JWTs if `SECRET_KEY` is unset outside local demo mode. Also `env_file = ".env"` depends on CWD instead of resolving `backend/.env`.
4. **P0 | `backend/app/main.py` (CORS middleware)**: `allow_origins=["*"]` combined with `allow_credentials=True` violates browser security best practices and allows untrusted origins in deployment.
5. **P0 | `backend/app/services/permission_service.py` (`verify_case_access`)**: Grants unrestricted access to every case for any `judge` or `court_staff` before checking case existence or `assigned_judge_id` / `assigned_staff_id`.
6. **P0 | `backend/app/services/case_service.py` (`get_cases_for_user`)**: Returns ALL cases to any `judge`/`court_staff`/`admin`, and includes **pending/unverified/rejected** `LawyerAssignment` cases in `lawyer_case_ids`.
7. **P0 | `backend/app/api/routes/legal_research.py` (`get_sources_for_case`)**: Missing `PermissionService.verify_case_access(db, case_id, current_user, "read")` check (IDOR).
8. **P0 | `backend/app/features/case_connection.py` (`find_connected_cases`)**: Leaks unrelated `case_number`, `category`, `procedural_status`, and opposing party emails inside `connection_reasons` to unauthorized users.
9. **P0 | `backend/app/services/evidence_service.py` (`submit_evidence`)**: Does not verify that `evidence_in.document_id` belongs to `evidence_in.case_id` (cross-case document reference) and hardcodes `hash_verified=True` even when no document is attached.
10. **P0 | `backend/app/services/document_service.py` & `backend/app/utils/file_validation.py` & `backend/app/api/routes/documents.py`**: Saves client filename characters on disk (`{uuid}_{clean_filename}`), reads unbounded bytes into memory before checking size, lacks MIME allowlist & `.docx`/`.txt` signature checks, lacks `os.path.realpath` containment validation on download, lacks `X-Content-Type-Options: nosniff`, and omits download audit logging.
11. **P0 | `backend/app/services/email_service.py` (`get_email_template`) & `frontend/src/pages/NotificationsPage.tsx`**: Unescaped HTML interpolation into email template rendered via `dangerouslySetInnerHTML`, creating stored XSS.
12. **P0 | `backend/app/api/routes/judicial_orders.py` (`create_judicial_order`)**: Missing case assignment check and permits `admin` (non-judicial role) to record/sign judicial orders.
13. **P1 | `backend/app/api/routes/lawyers.py` (`request_lawyer_representation`)**: Calls `verify_case_access(..., "write")` which blocks unassigned lawyers from requesting representation, yet auto-marks `verification_status="verified"` if `current_user.is_verified` is true (bypassing court Vakalatnama approval). `verify_lawyer_assignment` also omits status enum validation.
14. **P1 | `backend/app/api/routes/cases.py` (`update_case_status`), `hearings.py`, `evidence.py`, `audit_logs.py`**: Missing case-assignment verification on status updates, hearing scheduling, evidence adjudication, and audit log querying.

### AI Reliability & Source Grounding
15. **P0 | `backend/app/ai/balanced_analysis.py`, `timeline_generator.py`, `evidence_analyzer.py`**: Hardcoded fabricated claims, exhibits (`Ex. P-1`, `P-3`, `D-1`, `D-2`), damages (`₹24,50,000`), fake dates (`2025-01-15`), fake `HDFC Bank Statement`, and fake judicial recommendations returned whenever Gemini is unavailable or fails.
16. **P0 | `backend/app/features/evidence_graph.py`**: Hardcoded fake claims (`"Breach of Milestone 3"`, `"Mutual Scope Extension"`, `"Liquidated Damages ₹24.5L"`), fake witness (`"Chief Technology Officer"`), and fake default exhibits injected for every case.
17. **P0 | `backend/app/features/legal_source_verifier.py` (`verify_citation`, `get_sources_for_case`)**: Substring word match (`len(word) > 4`) causes unrelated/fake queries containing words like `"india"` or `"commercial"` to return `is_verified=True`. `get_sources_for_case` returns the hardcoded `AUTHORITATIVE_DB` list for any case with no stored sources.
18. **P1 | `backend/app/ai/gemini_client.py`**: Silently returns `""` on missing key, HTTP error, or exception — does not expose structured status (`success`, `not_configured`, `unavailable`, `invalid_response`, `request_failed`), has no retry/backoff, and logs raw `response.text`.
19. **P1 | `backend/app/ai/document_extractor.py` & `ocr_service.py`**: Fabricates `"[PDF Document Ingest: ... - Formally Submitted & Signed by Deponent]"`, placeholder DOCX text, and fake OCR confirmation (`"Clear legible seal and party signatures detected."`).

### Database, Email & Frontend
20. **P1 | `backend/app/database.py` & `backend/app/main.py`**: SQLite `PRAGMA foreign_keys=ON` is not enabled; schema relies solely on `Base.metadata.create_all()` with no Alembic migration setup.
21. **P1 | `backend/app/services/email_service.py` & `backend/app/main.py` (`/api/health`)**: Test mode records `delivery_status="sent"` instead of a distinct non-delivered status (e.g. `"test_mode"`). `/api/health` falsely reports `"SMTP Connected"` for non-`test_mode` providers even when SMTP host/user/password are missing.
22. **P0 | `frontend/src/components/evidence/DocumentViewer.tsx`**: `"Download Certified File"` uses `<a href="/api/documents/{id}/download">` without sending the JWT `Authorization` header, failing with HTTP 401.
23. **P1 | `backend/tests/*`**: No `conftest.py` isolated temp database — tests pollute `nyayaflow.db` directly and contain weak/incorrect assertions (`hash_verified is True` with no document, `delivery_status in ["sent", "delivered"]`).
24. **P2 | Frontend error/state handling**: `LawyerDashboardPage` hardcodes `"Verified"` and Bar ID fallback; `EvidenceList` lacks error handling and Reject button; `CourtStaffDashboardPage`/`JudgeDashboardPage`/`LawyerDashboardPage` swallow API errors without displaying an error message; `AuditLogsPage` swallows fetch errors; `LegalResearchPage` swallows verification errors.

---

## 4. Environment & Dependencies Note

- **Installed Python packages**: `fastapi`, `uvicorn`, `sqlalchemy`, `pydantic`, `pydantic-settings`, `python-jose`, `bcrypt`, `httpx`, `pytest`, `alembic`.
- **Optional extraction packages not installed**: `pypdf`, `python-docx`, `Pillow`, `pytesseract`. DOCX extraction will be implemented cleanly using Python stdlib (`zipfile` + `xml.etree.ElementTree` with zip-bomb caps); PDF text stream extraction will be implemented safely without inventing text; OCR will honestly report unavailable engine status when Tesseract is not installed.
- **Database safety**: Existing `nyayaflow.db` data will NOT be deleted or wiped during remediation or migration.
