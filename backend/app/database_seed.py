from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from backend.app.models.user import User
from backend.app.models.case import Case
from backend.app.models.party import Party
from backend.app.models.lawyer_assignment import LawyerAssignment
from backend.app.models.notification import Notification
from backend.app.models.audit_log import AuditLog
from backend.app.utils.security import get_password_hash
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
    db.add(audit1)

    db.commit()
    logger.info("Successfully seeded NyayaFlow demo users and sample case records.")
