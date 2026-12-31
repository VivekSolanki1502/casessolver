<div align="center">
  <img src="docs/assets/nyayaflow-banner.svg" alt="NyayaFlow — smarter case processing and human-led judicial decision support" width="100%">

  <p><strong>A role-based case management and decision-support prototype for courts, legal professionals, and litigants.</strong></p>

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

NyayaFlow brings case workflows, evidence, procedural checks, and legal research into one web application. It includes separate experiences for litigants, counsel, judges, court staff, and administrators, backed by a REST API and a local demo dataset.

> **Human-led by design:** AI-generated material is decision support only. It does not decide cases, determine liability, or replace a judge's independent assessment.

## ✨ What you can explore

| Area | What it does |
| --- | --- |
| **Case workspace** | Create and review case records, procedural status, parties, hearings, and timelines. |
| **Evidence management** | Upload and organize documents, review exhibits, and inspect evidence relationships. |
| **Evidence graph** | Explore linked claims and evidence, including potential contradictions and corroboration. |
| **Case readiness** | Review procedural checklist items and potential filing gaps before a hearing. |
| **Judicial advisory brief** | Generate a structured summary of the case materials for human review. |
| **Legal research** | Inspect citation-verification results and plain-language legal glossary entries. |
| **Related cases** | Surface possible connections between cases for further review. |
| **Notifications and audit** | Inspect the email outbox, notification status, and audit events. |
| **Multiple roles and languages** | Explore role-specific workspaces and English, Hindi, and Gujarati interface text. |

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

NyayaFlow is a **development and evaluation prototype**, not a production court service or a source of legal advice. AI summaries and citation checks may be incomplete or incorrect; independently verify legal authorities and all generated content. Use only fictional or otherwise non-sensitive information when trying the demo. Do not upload real case files, personal data, or privileged material to an unreviewed deployment.

The example `SECRET_KEY` is for local setup only. Configure secrets, access controls, storage, email, and deployment security before exposing an instance to a network.

---

<div align="center">
  Built for clearer case workflows — with people, not AI, making judicial decisions.
</div>
