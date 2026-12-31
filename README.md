<div align="center">
  <img src="docs/assets/nyayaflow-banner.svg" alt="NyayaFlow — smarter case processing and human-led judicial decision support" width="100%">

  <p><strong>An AI-assisted legal intelligence and judicial decision-support prototype for courts, counsel, and litigants.</strong></p>

  <p>
    <a href="https://github.com/VivekSolanki1502/casessolver/stargazers"><img src="https://img.shields.io/github/stars/VivekSolanki1502/casessolver?style=flat&color=14b8a6" alt="GitHub stars"></a>
    <a href="https://github.com/VivekSolanki1502/casessolver/network/members"><img src="https://img.shields.io/github/forks/VivekSolanki1502/casessolver?style=flat&color=0f766e" alt="GitHub forks"></a>
    <a href="https://github.com/VivekSolanki1502/casessolver/issues"><img src="https://img.shields.io/github/issues/VivekSolanki1502/casessolver?style=flat&color=2563eb" alt="GitHub issues"></a>
    <img src="https://img.shields.io/badge/API-FastAPI-009688?style=flat&logo=fastapi&logoColor=white" alt="FastAPI">
    <img src="https://img.shields.io/badge/UI-React%2019-149eca?style=flat&logo=react&logoColor=white" alt="React 19">
    <img src="https://img.shields.io/badge/Language-TypeScript-3178c6?style=flat&logo=typescript&logoColor=white" alt="TypeScript">
  </p>

  <p>
    <a href="#-get-started">Get started</a> ·
    <a href="#-what-you-can-explore">Features</a> ·
    <a href="#-documentation">Documentation</a> ·
    <a href="#-project-layout">Project layout</a>
  </p>
</div>

---

## ⚖️ What is NyayaFlow?

NyayaFlow is an AI-powered legal intelligence and judicial case-solving ecosystem. This repository contains an evolving prototype that connects case workflows, evidence, legal references, and judicial advisory tools. It is not a production court system or a replacement for legal counsel.

> **Human-led by design:** AI-generated material is decision support only. It does not decide cases, determine liability, or replace a judge's independent assessment.

## ✨ Six product components

| Component | Current prototype |
| --- | --- |
| **Legal Guidance Studio** | Public legal library provides a small local reference index and glossary. Issue-specific guidance, fact-gap analysis, next-step guidance, and lawyer research mode remain incomplete. |
| **Seven-Agent AI System** | A central orchestrator coordinates seven specialist roles when Gemini is configured; otherwise agents report as not run and a source-grounded record summary is used. |
| **Evidence Intelligence Graph** | Links case records, parties, claims, documents, evidence, hearings, legal references, judgments, and advisory findings. New evidence or documents can flag prior findings for reassessment. |
| **Case Management** | Role- and case-specific workflows cover litigants, lawyers, judges, court staff, and administrators, with case, evidence, and document permissions. |
| **Judicial Brief Workspace** | Court personnel can review a structured advisory brief. The assigned judge records review separately; a final judgment is a separate judge-authored record. |
| **Indian Legal Knowledge Base** | A small local citation index links selected public sources and labels matches as partially verified. Live retrieval from India Code, courts, and e-Gazette is not implemented. |

The app also includes readiness checks, related-case exploration, notifications, audit logs, and English/Hindi/Gujarati interface text. Feature availability varies by role and deployment configuration.

## 🌐 Cloudflare preview

The frontend-only preview is available at [nyayaflow-ecs.pages.dev](https://nyayaflow-ecs.pages.dev). The FastAPI backend is not deployed, so sign-in, demo workspaces, case workflows, evidence uploads, and other API-backed features are unavailable. Use only fictional data; do not submit real case files or personal information.

## 🧰 Technology

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS
- **Backend:** Python, FastAPI, SQLAlchemy, Pydantic
- **Database:** SQLite by default; the connection can be configured with `DATABASE_URL`
- **Optional integrations:** Gemini API for supported AI features and SMTP for real email delivery

## 🚀 Get started

### Requirements

- Python 3.10 or newer
- Node.js 22.12 or newer
- npm

### 1. Clone and configure the backend

From PowerShell:

```powershell
git clone https://github.com/VivekSolanki1502/casessolver.git
cd casessolver
py -3 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r backend\requirements.txt
Copy-Item backend\.env.example .env
```

Or from macOS/Linux:

```bash
git clone https://github.com/VivekSolanki1502/casessolver.git
cd casessolver
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements.txt
cp backend/.env.example .env
```

For local development, the example configuration uses SQLite and email test mode. Before any deployment, set a strong, unique `SECRET_KEY` and review every setting in `.env`. Gemini credentials and SMTP credentials are optional for local exploration.

Start the API from the repository root:

```bash
python -m uvicorn backend.app.main:app --reload
```

The API creates its tables and seeds demo data on first startup. Open:

- API documentation: [http://localhost:8000/docs](http://localhost:8000/docs)
- Health check: [http://localhost:8000/api/health](http://localhost:8000/api/health)

### 2. Start the frontend

In a second terminal:

```bash
cd frontend
npm ci
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The Vite development server proxies `/api` requests to the backend at `http://localhost:8000`.

### Try the demo

Use the **1-Click Demo Evaluation Personas** on the sign-in page. Demo accounts and sample case data are created when the backend starts with an empty database. No external AI or email service is needed to explore the local demo.

## 🏗️ How it fits together

```mermaid
flowchart LR
    U[React + TypeScript UI] -->|JSON /api requests| A[FastAPI application]
    A --> S[SQLAlchemy services and models]
    S --> D[(SQLite by default)]
    A -. optional .-> G[Gemini API]
    A -. optional .-> M[SMTP provider]
```

The frontend is under `frontend/`; the API, data models, services, and tests are under `backend/`. The backend's interactive OpenAPI documentation is available at `/docs`.

## 🧪 Checks

Run the frontend checks from `frontend/`:

```bash
npm run lint
npm run build
```

Run the backend tests from the repository root with the virtual environment active:

```bash
python -m pytest backend/tests
```

## 📚 Documentation

- [Architecture and feature overview](docs/ARCHITECTURE.md)
- [Six-component product alignment and remaining work](NYAYAFLOW_PRODUCT_ALIGNMENT_REPORT.md)
- [API endpoints and authentication](docs/API_DOCUMENTATION.md)
- [Email configuration and test mode](docs/EMAIL_SETUP.md)

## 🗂️ Project layout

```text
.
├── backend/
│   ├── app/                 # FastAPI routes, models, services, and decision-support features
│   ├── tests/               # Backend tests
│   ├── .env.example         # Safe starting configuration
│   └── requirements.txt
├── database/                # SQL schema and demo seed data
├── docs/                    # Architecture, API, and email documentation
├── frontend/
│   ├── src/                 # React application
│   └── package.json
└── README.md
```

## 🔐 Safety and scope

NyayaFlow is a **development and evaluation prototype**, not a production court service or a source of legal advice. AI is decision support only: it must not issue a legally binding judgment. An authorized judge must independently examine the record and arguments, review or reject AI analysis, and author the final decision. AI summaries and citation checks may be incomplete or incorrect; local index matches are not live-verified. Independently verify legal authorities and all generated content. Use only fictional or otherwise non-sensitive information when trying the demo. Do not upload real case files, personal data, or privileged material to an unreviewed deployment.

The example `SECRET_KEY` is for local setup only. Configure secrets, access controls, storage, email, and deployment security before exposing an instance to a network.

---

<div align="center">
  Built for clearer case workflows — with people, not AI, making judicial decisions.
</div>
