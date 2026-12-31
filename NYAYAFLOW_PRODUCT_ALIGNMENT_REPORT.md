# NyayaFlow Product Alignment Report

## Executive summary

NyayaFlow has been continued as a legal-intelligence and judicial decision-support prototype, preserving the existing case-management architecture and its deterministic, source-grounded fallback. The current implementation now connects the seven-agent coordinator, advisory briefs, judicial review, recorded judgments, case-material invalidation, evidence graph, and local legal-source references.

**AI assists; judges decide.** AI does not issue a binding judgment. An authorized judge authors a separate judicial order. If a current advisory brief exists, recording a final judgment requires the judge to first record an accept, modify, or reject review of that brief.

The six components below are at different maturity levels. This is not a production court service: live official-source retrieval, personalized public legal guidance, production court integrations, and certified electronic signatures are not implemented.

## Six-component architecture mapping

| Product component | Existing functionality | Status and missing functionality |
| --- | --- | --- |
| **1. Legal Guidance Studio** | Public legal-research pages provide a small local citation index, source links, verification labels, and a multilingual glossary. Case workflows expose recorded facts and gaps through advisory briefs. | **Partial.** No issue-specific public intake/explanation workflow, structured missing-facts interview, recommended next steps, or dedicated lawyer research mode. The glossary is informational, not a certified translation or legal opinion. |
| **2. Seven-Agent AI System** | `SevenAgentOrchestrator` coordinates Scenario Understanding, Legal Research, Legal Applicability, Counter-Analysis, Citation Verification, Case Intelligence, and Quality Assurance. Scenario understanding precedes research; four specialist tasks run concurrently; QA receives their outputs. Agent status and errors are retained. | **Architecture implemented; execution is optional and unverified against a live model here.** Each specialist makes a separate structured Gemini call only when configured. Unavailable AI is explicitly reported and the existing record-grounded fallback remains in use. Runtime/model availability, prompt quality, and factual accuracy need deployment evaluation. |
| **3. Evidence Intelligence Graph** | A case graph is assembled from persisted case records, parties, pleaded allegations/relief, documents, evidence, hearings, linked legal sources, final judgments, advisory sections, and successful agent findings. New evidence/document records mark a brief stale, identify potentially affected sections, and create `needs_reassessment` graph links. A subsequent brief fetch regenerates the analysis and preserves reassessment history. Current file hashes are checked before documents are marked verified in the graph. | **Functional foundation, not a persistent graph database or full evidence ontology.** There are no independent first-class graph entities for every claim, event, legal provision, or finding; some relationships are derived at request time. Oral testimony and other evidence types need broader modeling. |
| **4. Case Management** | Role- and case-scoped access supports plaintiffs, defendants, plaintiff/defendant counsel, judges, court staff, and administrators. Lawyer access depends on verification and case assignment. Confidential documents are filtered from unauthorized graph and document views; case access is checked before brief and graph access. | **Partial.** Demo personas/data remain fictional and are for local evaluation. Production identity proofing, bar/court registry integrations, court filing/service integrations, deployment-grade storage and operations, and complete role-specific workflows remain future work. |
| **5. Judicial Brief Workspace** | A 12-section advisory brief is separate from a persisted judicial review record. Only the assigned judge can record accept/modify/reject and attest to reviewing the case, evidence, both arguments, and legal sources. Modifying/rejecting requires notes. A final judgment is a separate judge-authored order record; administrators and AI cannot record it. Newly submitted case material invalidates the current review state. | **Core separation implemented; decision workflow remains partial.** “Modify” currently records a disposition and notes but does not edit the brief’s structured analysis. There is no certified electronic signature: the order field currently stores an integrity hash, not a signing credential. A final judgment can be recorded without a brief if no brief exists; where one exists, its current version must be reviewed first. |
| **6. Indian Legal Knowledge Base** | Six locally curated case/statute references link to public sources. Citation matches expose the source URL and `Partially verified`; unmatched citations remain unverified. The UI and README disclose that this is a local index. | **Partial/local only.** There is no live retrieval or verification from India Code, Supreme Court/High Court sites, e-Gazette, or government legal authorities. The index is not comprehensive, linked pages are not continuously checked, and local matches must not be treated as verified legal research. |

## Integration issues addressed

- Connected the existing balanced-analysis workflow to the seven-agent coordinator without removing its grounded fallback. Corrected the concurrent-task result handling found during workflow tests.
- Validated the QA brief shape and normalized citation output. Structured citations surfaced from research, applicability analysis, and the final brief are restricted to entries that match the local index and include a source URL; every surfaced match carries explicit partial-verification status. Malformed citation lists do not crash synthesis.
- Added judge review persistence and final-judgment gating. Historical review metadata is no longer shown as the review of a regenerated brief.
- Connected evidence/document submission to stale-brief tracking and graph reassessment edges. Added confidentiality filtering for graph document nodes and restricted brief access to court personnel.
- Aligned frontend labels and links with actual behavior: local citations show verification status and source links; the landing page describes all six product components and their limits; case details no longer expose a brief link to litigants; the local glossary is not described as an NALSA/eCourts integration; and an integrity hash is not labeled a digital signature.
- Removed synthetic pre-generated evidence, documents, briefs, source links, hearings, and judicial orders from fresh demo seeding. Existing local SQLite data was not cleaned or modified by the test fixture.

## Seven-agent implementation status

| Agent | Coordination status |
| --- | --- |
| Scenario Understanding | Runs first; identifies recorded positions, facts, and gaps. |
| Legal Research | Uses only the supplied local index for candidate sources. |
| Legal Applicability | Receives record and vetted-source context; candidate citations are filtered and status-labeled. |
| Counter-Analysis | Receives scenario context and identifies alternative arguments/disputes. |
| Citation Verification | Receives vetted candidates and returns only matching, linked local-index entries. |
| Case Intelligence | Receives real record IDs and is limited to IDs and citations actually present in the record/index. |
| Quality Assurance | Runs last; validates required brief fields and emits the balanced advisory draft. |

Four middle agents run concurrently after scenario/research; their findings are supplied to QA. When Gemini is unavailable, all seven are marked `not_configured` rather than simulated as completed. Automated tests use a controlled stub to verify coordination and output filtering; no live Gemini request was made.

## Judicial workflow and authority

1. Authorized court personnel obtain a brief; litigants and counsel cannot read the judge-facing brief.
2. A judge reviews the current brief and records an auditable disposition plus explicit review attestations. Modifications/rejections require a reason.
3. New evidence or a document marks the brief stale and the prior review no longer counts for the changed version.
4. If a brief exists, a final judgment cannot be recorded until the current brief has a judge review disposition. The judge separately authors and records the order.
5. The judgment record is not generated by the AI. The stored SHA-256 integrity hash is not a legally certified digital signature.

## Modified files

**Worktree provenance:** the repository already contained extensive uncommitted remediation work when this continuation began. That work was preserved. The file inventory below describes the combined current worktree; not every pre-existing modification was authored during this continuation. Pre-existing untracked `AUDIT_REPORT.md`, `BUG_TRACKER.md`, and `IMPLEMENTATION_PLAN.md` were left intact.

### Product-alignment additions and direct updates

- New: `backend/app/ai/agent_orchestrator.py`, `backend/app/models/analysis_review.py`, `backend/app/services/analysis_service.py`, `backend/tests/conftest.py`, `backend/tests/test_product_alignment.py`.
- Judicial and AI workflow: `backend/app/ai/balanced_analysis.py`, `backend/app/ai/judicial_brief_generator.py`, `backend/app/api/routes/judicial_briefs.py`, `backend/app/api/routes/judicial_orders.py`, `backend/app/api/routes/evidence_graph.py`, `backend/app/features/evidence_graph.py`, `backend/app/models/analysis_report.py`, `backend/app/models/__init__.py`, `backend/app/schemas/analysis.py`, `backend/app/services/document_service.py`, `backend/app/services/evidence_service.py`.
- Legal references and demo data: `backend/app/api/routes/legal_research.py`, `backend/app/features/legal_source_verifier.py`, `backend/app/models/legal_source.py`, `backend/app/models/evidence.py`, `backend/app/database_seed.py`, `database/schema.sql`.
- Tests: `backend/tests/test_ai_analysis.py`, `backend/tests/test_auth.py`, `backend/tests/test_case_workflow.py`, `backend/tests/test_email_notifications.py`, `backend/tests/test_evidence_upload.py`, `backend/tests/test_permissions.py`.
- Frontend: `frontend/src/pages/LandingPage.tsx`, `frontend/src/pages/JudicialBriefPage.tsx`, `frontend/src/pages/LegalResearchPage.tsx`, `frontend/src/pages/CaseDetailsPage.tsx`, and `frontend/src/types/index.ts`.
- Documentation: `README.md`, `docs/ARCHITECTURE.md`, and this report.

### Other tracked files in the pre-existing remediation worktree

These were already modified at the start of the continuation and were retained:

- Backend AI: `backend/app/ai/document_extractor.py`, `backend/app/ai/evidence_analyzer.py`, `backend/app/ai/gemini_client.py`, `backend/app/ai/ocr_service.py`, `backend/app/ai/timeline_generator.py`.
- Backend API: `backend/app/api/routes/audit_logs.py`, `auth.py`, `cases.py`, `documents.py`, `evidence.py`, `hearings.py`, `lawyers.py`, `notifications.py`, `users.py`.
- Backend configuration/security/services: `backend/.env.example`, `backend/app/config.py`, `database.py`, `dependencies.py`, `features/case_connection.py`, `main.py`, `schemas/auth.py`, `schemas/evidence.py`, `services/audit_service.py`, `auth_service.py`, `case_service.py`, `email_service.py`, `notification_service.py`, `permission_service.py`, `utils/file_validation.py`, `logging_config.py`, `security.py`.
- Frontend: `frontend/src/App.tsx`, `frontend/src/components/cases/CaseForm.tsx`, `components/common/Navbar.tsx`, `components/evidence/DocumentViewer.tsx`, `EvidenceGraph.tsx`, `EvidenceList.tsx`, `EvidenceUploader.tsx`, `components/notifications/EmailStatus.tsx`, `pages/AuditLogsPage.tsx`, `CourtStaffDashboardPage.tsx`, `EvidenceGraphPage.tsx`, `JudgeDashboardPage.tsx`, `LawyerDashboardPage.tsx`, `NotificationsPage.tsx`, `RegisterPage.tsx`, `services/aiService.ts`, `services/legalResearchService.ts`.

### Migration scaffolding present in the worktree

`alembic.ini`, `backend/migrations/env.py`, `backend/migrations/script.py.mako`, `backend/migrations/versions/0001_initial_schema.py`, and `0002_judicial_brief_reviews.py`.

## Tests and checks performed

- `python -m pytest backend\tests -q --tb=short` — **13 passed**. Tests use a per-test in-memory SQLite database; the ignored local `nyayaflow.db` is not used.
- Seven-agent orchestration test — verifies seven specialist calls, coordinator order, source-link/status filtering, rejection of invented citations, and safe handling of `citations: null`.
- Judicial workflow tests — verify judge-only review, required attestations, final-judgment gate, separate judge-authored judgment record, confidential document visibility, stale analysis, reassessment graph links, and reassessment history.
- `alembic upgrade head` against a disposable SQLite database — **passed**; the temporary database was removed.
- `npm.cmd run lint` in `frontend\` — **passed with existing warnings** (unused imports, React effect/dependency warnings, and Fast Refresh warnings); no lint errors.
- `npm.cmd run build` in `frontend\` — **passed** (`tsc -b` and Vite production build).

Backend tests pass with deprecation warnings from existing Starlette/httpx, Pydantic configuration, and legacy `datetime.utcnow()` usage; these are not claimed as fixed by this alignment work.

## Remaining work

1. Implement issue-specific public guidance and a permission-aware lawyer research workspace.
2. Integrate and continuously verify authoritative legal sources through approved official APIs/data feeds; expand coverage and track amendment/currentness metadata.
3. Add structured judge editing/amendment of advisory sections, versioned reviews, and a UI workflow that clearly requires re-review after updates.
4. Integrate court-approved identity, e-filing, service, scheduling, storage, and certified electronic-signature systems before any production deployment.
5. Expand the evidence graph model to first-class claims, events, provisions, and evidence provenance; add broader access-control and adversarial-document tests.
6. Evaluate the seven-agent prompts and outputs with realistic but non-sensitive, human-reviewed cases; live model behavior and legal accuracy have not been certified.
7. Address frontend lint warnings and legacy backend deprecations in a separately scoped cleanup.
