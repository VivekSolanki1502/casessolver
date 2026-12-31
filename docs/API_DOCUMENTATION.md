# NyayaFlow — API Documentation

Interactive API Swagger UI is available at `/docs` and ReDoc at `/redoc` when the backend is active.

## Base URL
`/api`

## Authentication & Authorization
All authenticated routes require a Bearer token in the `Authorization` header:
`Authorization: Bearer <access_token>`

---

## Endpoint Index

### 1. Authentication (`/api/auth`)
- `POST /api/auth/register` — Register a new litigant or advocate account.
- `POST /api/auth/login` — Sign in with email and password to receive JWT token.
- `GET /api/auth/me` — Retrieve active profile particulars and verified role.
- `POST /api/auth/demo-login/{role_name}` — Instantly log into one of the 7 pre-seeded demo personas.

### 2. Cases (`/api/cases`)
- `GET /api/cases` — List dockets filtered strictly by the requester's standing and role.
- `POST /api/cases` — Institute a new case docket (issues `NF-2026-XXXX` reference).
- `GET /api/cases/{case_id}` — Get full docket details including parties, exhibits, and scrutiny score.
- `PATCH /api/cases/{case_id}/status` — Update procedural status (Judge/Staff/Admin).

### 3. Evidence & Documents (`/api/evidence`, `/api/documents`)
- `POST /api/documents/upload` — Multipart upload for PDF, DOCX, PNG, JPG with automatic SHA-256 calculation.
- `GET /api/documents/{document_id}/download` — Stream certified original evidence file.
- `POST /api/evidence` — File formal evidence exhibit (Plaintiff/Defendant side isolation).
- `GET /api/evidence/case/{case_id}` — List exhibits categorized by party standing.
- `POST /api/evidence/verify` — Judicial admission/rejection of exhibits.

### 4. Decision Support & AI (`/api/judicial-briefs`, `/api/evidence-graph`, `/api/readiness`)
- `GET /api/judicial-briefs/{case_id}` — Fetch 12-section balanced judicial advisory brief.
- `POST /api/judicial-briefs/{case_id}/regenerate` — Trigger re-synthesis with LLM / judicial engine.
- `GET /api/evidence-graph/{case_id}` — Retrieve semantic graph nodes, links, and contradiction tags.
- `GET /api/readiness/{case_id}` — Retrieve procedural compliance checklist and readiness score.

### 5. Orders & Decrees (`/api/judicial-orders`)
- `GET /api/judicial-orders/case/{case_id}` — View pronounced orders (private judge notes concealed from litigants).
- `POST /api/judicial-orders` — Record and sign judicial order with cryptographic hash.

### 6. Notifications & Email Outbox (`/api/notifications`)
- `GET /api/notifications` — View dispatched emails with delivery status receipts.
- `GET /api/notifications/settings` — Inspect email relay configuration with masked secrets.
- `POST /api/notifications/send-test` — Trigger real test email dispatch.

### 7. Legal Research & Related Cases (`/api/legal-research`, `/api/related-cases`)
- `GET /api/legal-research/verify?query=...` — Verify citations against authoritative repositories.
- `GET /api/legal-research/glossary?lang=...` — Fetch plain-language legal definitions.
- `GET /api/related-cases/{case_id}` — Discover connected parties and potential duplicate filings.

### 8. Audit Logs (`/api/audit-logs`)
- `GET /api/audit-logs` — Query security and compliance trail with IP, timestamp, and user standing.
