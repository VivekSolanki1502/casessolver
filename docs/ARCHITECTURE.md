# NyayaFlow — Architecture Overview

NyayaFlow is an AI-powered judicial case management and decision-support platform designed for court benches, legal practitioners, litigants, and court administrative registries.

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
│  - Balanced 12-Section Judicial Brief Generator        │
│  - Legal Source Verification Guard (Statute Hierarchy) │
│  - Forensic Security & Compliance Audit Trail          │
└──────────────────────────┬─────────────────────────────┘
                           │ SQLAlchemy ORM
┌──────────────────────────▼─────────────────────────────┐
│                Persistent Data Layer                   │
│  - Relational Database (SQLite / PostgreSQL)           │
│  - Encrypted / Private File Storage (Upload Vault)     │
└────────────────────────────────────────────────────────┘
```

---

## 7 User Roles & Access Boundaries

1. **Presiding Judge**: Inspects pleadings, exhibits, and evidence graphs; reviews AI advisory briefs; requests clarifications; records certified orders with digital signature hashes; maintains private judicial notes strictly concealed from litigants.
2. **Plaintiff / Claimant**: Institutes suits, uploads initial and supplemental documentary evidence, views court dockets, authorizes counsel.
3. **Defendant / Respondent**: Receives electronic notice of filing, acknowledges service, submits written statements, counterclaims, and rejoinders.
4. **Plaintiff's Counsel**: Verified advocate with State Bar Council enrollment; represents claimant; files legal notices and exhibits.
5. **Defendant's Counsel**: Verified advocate with State Bar Council enrollment; represents respondent; submits defenses.
6. **Court Registry Staff**: Performs procedural scrutiny, validates Bar Council numbers, tracks court fee deposits, schedules courtroom hearings.
7. **System Administrator**: Oversees infrastructure, configures transactional email providers, manages LLM integrations, inspects forensic audit logs.

---

## Five Differentiating Features

### 1. Evidence Relationship Graph
Constructs a semantic graph linking claims, documentary exhibits, electronic records, and witnesses. Highlights direct factual contradictions with red dashed vectors and corroborating evidence with green vectors.

### 2. Case Readiness Checker
Performs automated pre-hearing scrutiny assessing:
- Mandatory plaint statements and pecuniary jurisdiction.
- Defendant service particulars and postal returns.
- State Bar Council enrollment and Vakalatnama stamps.
- Mandatory pre-institution mediation certificates (Section 12A Commercial Courts Act).
- Electronic evidence compliance (Section 65B Indian Evidence Act / Section 63 BSA).
- Cryptographic SHA-256 file tamper checks.

### 3. Legal Source Verification Guard
Cross-references citations against authoritative Supreme Court and statutory databases, classifying sources into:
- `Binding Precedent` (Supreme Court of India)
- `Statute / Central Act` (India Code)
- `Persuasive Authority` (High Courts)
- `Unverified / Flagged Citation`

### 4. Case Connection Intelligence
Detects overlapping parties, common company registrations, and identical claims across registries to alert staff to potential duplicate or frivolous filings without breaching cross-case confidentiality or auto-merging cases.

### 5. Multilingual Legal Access
Provides a tri-lingual user interface in **English**, **Hindi (हिंदी)**, and **Gujarati (ગુજરાતી)** along with plain-language definitions of complex legal terminology and official legal aid resources (NALSA, eCourts).
