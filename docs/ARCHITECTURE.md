# NyayaFlow — Architecture Overview

NyayaFlow is an AI-assisted legal intelligence and judicial decision-support prototype for court personnel, legal practitioners, and litigants. The current implementation covers parts of the six-component product vision; it is not a production court service.

## Core Architectural Principle
> **AI assists; judges decide.** AI never autonomously determines liability, guilt, innocence, or judicial outcomes. Qualified judicial authorities retain sole decision-making responsibility.

---

## Architecture Topology

```
┌────────────────────────────────────────────────────────┐
│               Frontend Layer (React 19 + Vite)          │
│  - Tailwind CSS Styling (Navy, White, Restrained Teal) │
│  - Tri-Lingual Support (English, Hindi, Gujarati)      │
│  - Role-Based Dynamic Sidebar & 1-Click Persona Login  │
│  - Interactive SVG Evidence Graph & Timeline Explorer  │
└──────────────────────────┬─────────────────────────────┘
                           │ HTTP REST (JSON) / JWT Auth
┌──────────────────────────▼─────────────────────────────┐
│                 Backend Layer (FastAPI)                 │
│  - Role-Based Access Control (RBAC) & IDOR Protection  │
│  - Document Ingest Pipeline (SHA-256 Checksums, OCR)   │
│  - Transactional Notification Engine (Idempotency)     │
│  - Seven-agent advisory orchestration with fallback     │
│  - Judge-only brief review and separate judgment record│
│  - Local-only legal citation index and status labels   │
│  - Evidence graph with stale-finding reassessment      │
└──────────────────────────┬─────────────────────────────┘
                           │ SQLAlchemy ORM
┌──────────────────────────▼─────────────────────────────┐
│                Persistent Data Layer                   │
│  - Relational Database (SQLite / PostgreSQL)           │
│  - Local file storage with case/document permissions  │
└────────────────────────────────────────────────────────┘
```

---

## 7 User Roles & Access Boundaries

1. **Presiding Judge**: Inspects case records and evidence graphs, reviews advisory briefs, and authors separate judicial orders. The stored order hash is an integrity value, not a legally certified digital signature.
2. **Plaintiff / Claimant**: Institutes suits, uploads initial and supplemental documentary evidence, views court dockets, authorizes counsel.
3. **Defendant / Respondent**: Uses assigned case workflows and may submit defendant-side evidence.
4. **Plaintiff's Counsel**: Counsel access is controlled by account verification and case assignment.
5. **Defendant's Counsel**: Counsel access is controlled by account verification and case assignment.
6. **Court Registry Staff**: Uses case, hearing, and readiness workflows subject to role permissions.
7. **System Administrator**: Manages permitted platform and audit workflows; administrators cannot review briefs as judges or record judicial decisions.

---

## Six Product Components and Current Boundaries

### 1. Legal Guidance Studio
The public legal library currently exposes a local reference index and glossary. Issue-specific public guidance, missing-fact analysis, next-step guidance, and a dedicated lawyer research mode are not complete.

### 2. Seven-Agent AI System
`SevenAgentOrchestrator` coordinates scenario understanding, legal research, legal applicability, counter-analysis, citation verification, case intelligence, and quality assurance. Gemini model calls are optional; if unavailable, agents are explicitly reported as not run and the existing record-grounded fallback is retained.

### 3. Evidence Intelligence Graph
Builds graph nodes and links from persisted parties, claims, evidence, documents, hearings, legal-source records, recorded judgments, and advisory findings. Confidential documents are hidden from unauthorized case users. New documents or evidence mark an existing brief stale and link changed material to affected findings for reassessment.

### 4. Case Management
Case and document access is constrained by roles, case assignments, and confidentiality rules. Demo personas and fictional seed cases support local evaluation only; production identity, court, and registry integrations are not configured.

### 5. Judicial Brief Workspace
The advisory brief is separate from judicial review and final orders. Only a judge may record an accept/modify/reject review; the review captures attestations to considering the case, evidence, both arguments, and legal sources. Final judgments remain separate, judge-authored records and are gated on review of the current brief when one exists.

### 6. Indian Legal Knowledge Base
The current six-entry local index exposes linked sources and reports matches as **Partially verified**. It does not perform live retrieval or verification against India Code, the Supreme Court, High Courts, or e-Gazette. It is not a comprehensive legal knowledge base.

The frontend also includes English, Hindi, and Gujarati interface/glossary content. It does not represent a certified translation or a live integration with NALSA or eCourts.
