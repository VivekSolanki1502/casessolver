from sqlalchemy.orm import Session
from datetime import datetime, timedelta
import json
from backend.app.models.user import User
from backend.app.models.case import Case
from backend.app.models.party import Party
from backend.app.models.lawyer_assignment import LawyerAssignment
from backend.app.models.document import Document
from backend.app.models.evidence import Evidence
from backend.app.models.hearing import Hearing
from backend.app.models.legal_source import LegalSource
from backend.app.models.analysis_report import AnalysisReport
from backend.app.models.judicial_order import JudicialOrder
from backend.app.models.notification import Notification
from backend.app.models.audit_log import AuditLog
from backend.app.utils.security import get_password_hash
from backend.app.features.legal_source_verifier import LegalSourceVerifier
from backend.app.ai.timeline_generator import TimelineGenerator
from backend.app.utils.logging_config import logger

def seed_database_if_empty(db: Session):
    existing_users = db.query(User).count()
    if existing_users > 0:
        logger.info(f"Database already populated with {existing_users} users. Skipping seed.")
        return

    logger.info("Initializing NyayaFlow demo database with realistic personas and judicial cases...")

    # 1. Seed Users for all 7 Roles
    default_pw = get_password_hash("Password123!")
    
    judge = User(
        email="judge.sharma@delhicourt.gov.in",
        hashed_password=default_pw,
        full_name="Hon'ble Justice Rajesh Sharma",
        role="judge",
        phone="+91 98110 11223",
        court_division="Commercial Division, Bench 3",
        is_verified=True,
        is_active=True
    )
    db.add(judge)

    plaintiff = User(
        email="aravind@techcorp.in",
        hashed_password=default_pw,
        full_name="Aravind Patel (TechCorp Innovations)",
        role="plaintiff",
        phone="+91 98200 44556",
        is_verified=True,
        is_active=True
    )
    db.add(plaintiff)

    defendant = User(
        email="meera@nexussolutions.in",
        hashed_password=default_pw,
        full_name="Meera Sen (Nexus Solutions Pvt Ltd)",
        role="defendant",
        phone="+91 98300 77889",
        is_verified=True,
        is_active=True
    )
    db.add(defendant)

    plaintiff_lawyer = User(
        email="advocate.verma@delhibar.in",
        hashed_password=default_pw,
        full_name="Adv. Sanjay Verma",
        role="plaintiff_lawyer",
        phone="+91 98101 22334",
        bar_registration_number="D/1482/2012",
        is_verified=True,
        is_active=True
    )
    db.add(plaintiff_lawyer)

    defendant_lawyer = User(
        email="advocate.gupta@delhibar.in",
        hashed_password=default_pw,
        full_name="Adv. Priya Gupta",
        role="defendant_lawyer",
        phone="+91 98102 33445",
        bar_registration_number="D/2190/2015",
        is_verified=True,
        is_active=True
    )
    db.add(defendant_lawyer)

    court_staff = User(
        email="registrar.shukla@delhicourt.gov.in",
        hashed_password=default_pw,
        full_name="Virendra Shukla",
        role="court_staff",
        phone="+91 98103 44556",
        court_division="Registry Scrutiny Wing",
        is_verified=True,
        is_active=True
    )
    db.add(court_staff)

    admin = User(
        email="admin@nyayaflow.gov.in",
        hashed_password=default_pw,
        full_name="NyayaFlow System Administrator",
        role="admin",
        phone="+91 98100 00000",
        is_verified=True,
        is_active=True
    )
    db.add(admin)

    db.commit()

    # 2. Seed Primary Flagship Case NF-2026-0814
    case1 = Case(
        case_number="NF-2026-0814",
        title="TechCorp Innovations v. Nexus Solutions Pvt Ltd",
        category="Commercial Dispute",
        description="Suit for recovery of ₹24,50,000/- along with pendente lite and future interest @ 18% p.a. arising from bilateral enterprise software development contract and unilateral suspension of milestone deliverables.",
        filing_date=datetime.utcnow() - timedelta(days=28),
        procedural_status="Under Judicial Review",
        is_demo=True,
        court_name="High Court of Delhi - Commercial Division",
        jurisdiction="Original Commercial Jurisdiction",
        relief_sought="1. Recovery of outstanding sum of ₹24,50,000/-.\n2. Permanent injunction restraining Respondent from utilizing proprietary source code libraries.\n3. Direction to release escrow deposit held with depository bank.",
        initial_allegations="Defendant contracted to deliver Core ERP Integration module by June 1, 2025. Defendant unilaterally abandoned work post receipt of first advance milestone payment, causing severe operational disruptions and pecuniary damages.",
        assigned_judge_id=judge.id,
        assigned_staff_id=court_staff.id,
        created_by_user_id=plaintiff.id
    )
    db.add(case1)
    db.commit()

    # Parties for Case 1
    party_p1 = Party(
        case_id=case1.id,
        user_id=plaintiff.id,
        party_type="plaintiff",
        full_name="TechCorp Innovations Private Limited",
        email=plaintiff.email,
        phone=plaintiff.phone,
        address="B-42, Okhla Industrial Area Phase-II, New Delhi 110020",
        is_verified=True,
        service_status="Filing Party"
    )
    party_d1 = Party(
        case_id=case1.id,
        user_id=defendant.id,
        party_type="defendant",
        full_name="Nexus Solutions Pvt Ltd",
        email=defendant.email,
        phone=defendant.phone,
        address="Unit 704, Cyber City Tower B, Gurugram 122002",
        is_verified=True,
        service_status="Service Acknowledged"
    )
    db.add(party_p1)
    db.add(party_d1)

    # Lawyer Assignments for Case 1
    lawyer_assign_p = LawyerAssignment(
        case_id=case1.id,
        lawyer_id=plaintiff_lawyer.id,
        party_type="plaintiff",
        bar_council_id="D/1482/2012",
        verification_status="verified",
        verified_at=datetime.utcnow() - timedelta(days=26),
        verified_by=court_staff.id
    )
    lawyer_assign_d = LawyerAssignment(
        case_id=case1.id,
        lawyer_id=defendant_lawyer.id,
        party_type="defendant",
        bar_council_id="D/2190/2015",
        verification_status="verified",
        verified_at=datetime.utcnow() - timedelta(days=24),
        verified_by=court_staff.id
    )
    db.add(lawyer_assign_p)
    db.add(lawyer_assign_d)

    # Documents & Exhibits for Case 1
    doc_p1 = Document(
        case_id=case1.id,
        uploader_id=plaintiff.id,
        title="Master Services Agreement (MSA)",
        file_name="TechCorp_Nexus_MSA_2025.pdf",
        file_path="uploads/demo_msa.pdf",
        file_size=2048500,
        file_type="application/pdf",
        file_hash="e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
        classification="Contract / Agreement",
        extracted_text="Bilateral agreement between TechCorp Innovations and Nexus Solutions executed on 15 Jan 2025. Milestone 3 stipulated delivery within 90 calendar days. Liquidated damages capped under Clause 11.2.",
        page_count=24
    )
    doc_d1 = Document(
        case_id=case1.id,
        uploader_id=defendant.id,
        title="Sandbox Deployment Log & Email Thread",
        file_name="Nexus_Sandbox_Logs_June2025.pdf",
        file_path="uploads/demo_sandbox_logs.pdf",
        file_size=1420000,
        file_type="application/pdf",
        file_hash="8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4",
        classification="Written Statement / Defense",
        extracted_text="Deployment commit logs demonstrating staging environment access provided to plaintiff team on 18 June 2025. Communications noting scope expansion requests.",
        page_count=12
    )
    db.add(doc_p1)
    db.add(doc_d1)
    db.commit()

    ev_p1 = Evidence(
        case_id=case1.id,
        document_id=doc_p1.id,
        uploader_id=plaintiff.id,
        party_type="plaintiff",
        title="Exhibit P-1: Original Master Services Agreement",
        description="Signed contractual instrument setting milestone schedules and liquidated damage provisions.",
        category="Documentary",
        status="admitted",
        evidence_tag="Exhibit P-1",
        hash_verified=True
    )
    ev_d1 = Evidence(
        case_id=case1.id,
        document_id=doc_d1.id,
        uploader_id=defendant.id,
        party_type="defendant",
        title="Exhibit D-1: Staging Server Audit Trail",
        description="Cryptographically logged git commit records and sandbox credentials issued to plaintiff engineering team.",
        category="Electronic",
        status="formally_submitted",
        evidence_tag="Exhibit D-1",
        hash_verified=True
    )
    db.add(ev_p1)
    db.add(ev_d1)

    # Legal Sources for Case 1
    for src in LegalSourceVerifier.AUTHORITATIVE_DB:
        db_src = LegalSource(
            case_id=case1.id,
            title=src["title"],
            citation=src["citation"],
            court=src["court"],
            jurisdiction=src["jurisdiction"],
            year=src["year"],
            authority_type=src["authority_type"],
            relevant_passage=src["relevant_passage"],
            source_url=src["source_url"],
            verification_status=src["verification_status"]
        )
        db.add(db_src)

    # Analysis Report (12 Sections) for Case 1
    brief_data = {
        "neutral_summary": "Commercial dispute concerning alleged breach of software development agreement. TechCorp claims ₹24.5L liquidated damages for delayed Milestone 3. Nexus Solutions contends delivery was completed in staging sandbox and delay was caused by plaintiff scope revisions.",
        "determination_issues": [
            {"issue_id": "ISSUE-1", "title": "Repudiatory Breach vs Bilateral Extension", "description": "Whether non-delivery on June 1 constituted material breach or excusable delay under Section 62 Contract Act."},
            {"issue_id": "ISSUE-2", "title": "Electronic Record Admissibility", "description": "Whether staging logs satisfy certificate requirements under Section 65B(4) IEA / Section 63 BSA."},
            {"issue_id": "ISSUE-3", "title": "Section 12A Mediation Exemption", "description": "Whether suit satisfies urgent interim relief criteria under Patil Automation (SC 2022)."}
        ],
        "plaintiff_claims": [
            {"claim": "Respondent missed contractual milestone of June 1, 2025.", "supporting_evidence": "Exhibit P-1, Clause 4.2", "legal_ground": "Sec 73 Contract Act"},
            {"claim": "Claimant incurred ₹24.5L engaging replacement vendors.", "supporting_evidence": "Exhibit P-3, Escrow Ledger", "legal_ground": "Sec 74 Contract Act"}
        ],
        "defendant_claims": [
            {"claim": "Claimant made repeated out-of-scope feature requests.", "supporting_evidence": "Exhibit D-1, Email thread", "legal_ground": "Sec 62 Contract Act"},
            {"claim": "Working release was deployed in sandbox on June 18, 2025.", "supporting_evidence": "Exhibit D-2, Commit Logs", "legal_ground": "Substantial Performance"}
        ],
        "evidence_matrix": [
            {"item": "Master Agreement (Ex. P-1)", "source": "Documentary", "supports_plaintiff": True, "supports_defendant": False, "notes": "Executed agreement with liquidated damages clause."},
            {"item": "Staging Server Logs (Ex. D-1)", "source": "Electronic Record", "supports_plaintiff": False, "supports_defendant": True, "notes": "Shows June 18 release; 65B affidavit required."}
        ],
        "timeline_events": TimelineGenerator.generate_timeline("TechCorp v. Nexus", "", []),
        "missing_facts": [
            "Signed Section 65B electronic record certificate from Nexus server administrator.",
            "Written change requests signed by both parties authorizing delivery extension."
        ],
        "citations": LegalSourceVerifier.AUTHORITATIVE_DB[:3],
        "counterarguments": [
            {"perspective": "Respondent Defense", "argument": "TechCorp waived strict time adherence by continuing sandbox review past June 1."},
            {"perspective": "Claimant Rebuttal", "argument": "Sandbox access was merely diagnostic and did not fulfill contractual production criteria."}
        ],
        "procedural_issues": [
            "Court fee verification complete by Registry.",
            "Defendant Vakalatnama scrutinized and verified by Bench Registrar."
        ],
        "judge_questions": [
            "Did Plaintiff issue formal written objection within 7 days of sandbox deployment?",
            "Are parties open to referred commercial mediation under Section 89 CPC?"
        ],
        "confidence_caveats": {
            "overall_confidence": "95% - High Evidentiary Traceability",
            "caveats": [
                "Decision support brief only. Judicial authority retains sole decision-making discretion.",
                "AI does not determine liability or judicial outcome."
            ]
        }
    }

    report = AnalysisReport(
        case_id=case1.id,
        report_title="Structured Judicial Advisory Brief - NF-2026-0814",
        neutral_summary=brief_data["neutral_summary"],
        determination_issues=json.dumps(brief_data["determination_issues"]),
        plaintiff_claims=json.dumps(brief_data["plaintiff_claims"]),
        defendant_claims=json.dumps(brief_data["defendant_claims"]),
        evidence_matrix=json.dumps(brief_data["evidence_matrix"]),
        timeline_events=json.dumps(brief_data["timeline_events"]),
        missing_facts=json.dumps(brief_data["missing_facts"]),
        citations=json.dumps(brief_data["citations"]),
        counterarguments=json.dumps(brief_data["counterarguments"]),
        procedural_issues=json.dumps(brief_data["procedural_issues"]),
        judge_questions=json.dumps(brief_data["judge_questions"]),
        confidence_caveats=json.dumps(brief_data["confidence_caveats"]),
        status="generated"
    )
    db.add(report)

    # Judicial Order for Case 1
    order1 = JudicialOrder(
        case_id=case1.id,
        judge_id=judge.id,
        order_type="directions",
        order_title="Order on Production of Electronic Evidence Certificate & Discovery",
        order_body="Having perused the pleadings and documentary exhibits on record:\n\n1. The Defendant is directed to file an affidavit accompanied by certificate under Section 65B of the Indian Evidence Act / Section 63 BSA in respect of Exhibit D-1 within 14 days.\n2. The Plaintiff shall produce original server access communication emails exchanged between May 1 and June 30, 2025.\n3. Registry is directed to explore availability of accredited mediator under Section 89 CPC on the next date of hearing.\n\nList for compliance on 24th October 2026.",
        private_judge_notes="Parties appear commercially reasonable. High likelihood of pre-trial settlement if escrow funds are partly released without prejudice.",
        status="recorded",
        digital_signature_hash="6c927f123abc456def7890123456789abcdef0123456789abcdef0123456789a",
        recorded_at=datetime.utcnow() - timedelta(days=2)
    )
    db.add(order1)

    # Hearing for Case 1
    hearing1 = Hearing(
        case_id=case1.id,
        judge_id=judge.id,
        hearing_date=datetime.utcnow() + timedelta(days=14),
        purpose="Compliance of Order & Framing of Issues",
        courtroom="Courtroom 4B (Commercial Division)",
        status="scheduled"
    )
    db.add(hearing1)

    # Case 2: Civil Property Dispute
    case2 = Case(
        case_number="NF-2026-1022",
        title="Sunita Devi v. DLF Housing & Urban Development",
        category="Civil Property",
        description="Suit for specific performance of agreement to sell dated 12.04.2023 in respect of residential flat No. 402 and damages for delayed possession.",
        filing_date=datetime.utcnow() - timedelta(days=15),
        procedural_status="Awaiting Response",
        is_demo=True,
        court_name="High Court of Delhi - Civil Jurisdiction",
        jurisdiction="Civil Original",
        relief_sought="Execution of registered conveyance deed and compensation @ ₹50,000 per month.",
        created_by_user_id=plaintiff.id
    )
    db.add(case2)

    # Case 3: Criminal Revision
    case3 = Case(
        case_number="NF-2026-0391",
        title="State of NCT Delhi v. Vikram Malhotra",
        category="Criminal Revision",
        description="Criminal revision petition challenging order of discharge passed under Section 227 CrPC / BNSS in relation to alleged cyber transaction fraud.",
        filing_date=datetime.utcnow() - timedelta(days=40),
        procedural_status="Awaiting Review",
        is_demo=True,
        court_name="High Court of Delhi - Criminal Appellate",
        jurisdiction="Criminal Revisional",
        created_by_user_id=admin.id
    )
    db.add(case3)

    # Seed initial notifications in outbox
    notif1 = Notification(
        recipient_email=plaintiff.email,
        recipient_id=plaintiff.id,
        case_id=case1.id,
        event_type="case_registration",
        subject=f"Case Registered Successfully - {case1.case_number}",
        body_html="<p>Your commercial suit has been lodged and registered under docket NF-2026-0814.</p>",
        delivery_status="delivered",
        sent_at=datetime.utcnow() - timedelta(days=28)
    )
    notif2 = Notification(
        recipient_email=defendant.email,
        recipient_id=defendant.id,
        case_id=case1.id,
        event_type="case_notice_defendant",
        subject=f"Notice of Case Filing - {case1.case_number}",
        body_html="<p>Notice is hereby served regarding commercial matter NF-2026-0814 instituted against you.</p>",
        delivery_status="delivered",
        sent_at=datetime.utcnow() - timedelta(days=28)
    )
    notif3 = Notification(
        recipient_email=plaintiff_lawyer.email,
        recipient_id=plaintiff_lawyer.id,
        case_id=case1.id,
        event_type="order_recorded",
        subject=f"Judicial Order Pronounced - {case1.case_number}",
        body_html="<p>Hon'ble Justice Rajesh Sharma has recorded a Directions Order on 65B electronic certificate compliance.</p>",
        delivery_status="delivered",
        sent_at=datetime.utcnow() - timedelta(days=2)
    )
    db.add(notif1)
    db.add(notif2)
    db.add(notif3)

    # Initial Audit Logs
    audit1 = AuditLog(
        user_id=plaintiff.id,
        user_email=plaintiff.email,
        role="plaintiff",
        case_id=case1.id,
        action="CREATE_CASE",
        resource_type="case",
        resource_id=case1.id,
        details_json='{"case_number": "NF-2026-0814", "category": "Commercial Dispute"}',
        ip_address="127.0.0.1"
    )
    audit2 = AuditLog(
        user_id=judge.id,
        user_email=judge.email,
        role="judge",
        case_id=case1.id,
        action="RECORD_JUDICIAL_ORDER",
        resource_type="judicial_order",
        resource_id=order1.id,
        details_json='{"order_title": "Order on Production of Electronic Evidence Certificate"}',
        ip_address="127.0.0.1"
    )
    db.add(audit1)
    db.add(audit2)

    db.commit()
    logger.info("Successfully seeded NyayaFlow database with users, cases, exhibits, and judicial orders.")
