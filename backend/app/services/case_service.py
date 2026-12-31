from sqlalchemy.orm import Session
from sqlalchemy import or_, desc
from datetime import datetime
import random
from typing import Optional
from backend.app.models.case import Case
from backend.app.models.party import Party
from backend.app.models.lawyer_assignment import LawyerAssignment
from backend.app.models.user import User
from backend.app.models.evidence import Evidence
from backend.app.models.document import Document
from backend.app.schemas.case import CaseCreate, CaseUpdate
from backend.app.services.notification_service import NotificationService
from backend.app.services.audit_service import AuditService

class CaseService:
    @staticmethod
    def generate_case_number() -> str:
        year = datetime.utcnow().year
        rand_num = random.randint(1000, 9999)
        return f"NF-{year}-{rand_num}"

    @classmethod
    def create_case(cls, db: Session, case_in: CaseCreate, current_user: User) -> Case:
        case_number = cls.generate_case_number()
        # Verify uniqueness
        while db.query(Case).filter(Case.case_number == case_number).first():
            case_number = cls.generate_case_number()

        new_case = Case(
            case_number=case_number,
            title=case_in.title,
            category=case_in.category,
            description=case_in.description,
            relief_sought=case_in.relief_sought,
            initial_allegations=case_in.initial_allegations,
            court_name=case_in.court_name,
            jurisdiction=case_in.jurisdiction,
            procedural_status="Submitted",
            is_demo=False,
            created_by_user_id=current_user.id
        )
        db.add(new_case)
        db.commit()
        db.refresh(new_case)

        # 1. Create Plaintiff Party entry
        plaintiff_party = Party(
            case_id=new_case.id,
            user_id=current_user.id,
            party_type="plaintiff",
            full_name=current_user.full_name,
            email=current_user.email,
            phone=current_user.phone,
            is_verified=True,
            service_status="Filing Party"
        )
        db.add(plaintiff_party)

        # 2. Create Defendant Party entry
        # Check if defendant already has a user account
        defendant_user = db.query(User).filter(User.email == case_in.defendant_email).first()
        defendant_party = Party(
            case_id=new_case.id,
            user_id=defendant_user.id if defendant_user else None,
            party_type="defendant",
            full_name=case_in.defendant_name,
            email=case_in.defendant_email,
            phone=case_in.defendant_phone,
            address=case_in.defendant_address,
            is_verified=bool(defendant_user),
            service_status="Notice Dispatched"
        )
        db.add(defendant_party)

        # 3. Optional Lawyer assignment
        if case_in.lawyer_email and case_in.lawyer_bar_id:
            lawyer_user = db.query(User).filter(User.email == case_in.lawyer_email).first()
            if lawyer_user:
                assignment = LawyerAssignment(
                    case_id=new_case.id,
                    lawyer_id=lawyer_user.id,
                    party_type="plaintiff",
                    bar_council_id=case_in.lawyer_bar_id,
                    verification_status="verified" if lawyer_user.is_verified else "pending"
                )
                db.add(assignment)

        db.commit()
        db.refresh(new_case)

        # Notify parties
        NotificationService.notify_case_submission(db, new_case)

        # Audit log
        AuditService.log_action(
            db=db,
            action="CREATE_CASE",
            resource_type="case",
            resource_id=new_case.id,
            user=current_user,
            case_id=new_case.id,
            details={"case_number": new_case.case_number, "title": new_case.title}
        )

        return new_case

    @classmethod
    def get_cases_for_user(cls, db: Session, user: User, search: Optional[str] = None, category: Optional[str] = None, status: Optional[str] = None):
        """
        Retrieves cases strictly authorized for the user based on role:
        - Admin: all cases
        - Judge: all court cases or assigned cases
        - Court Staff: all registered cases
        - Plaintiff / Defendant / Lawyers: only cases where they are parties or assigned counsel
        """
        query = db.query(Case)

        if user.role in ["judge", "court_staff", "admin"]:
            # Judicial officers can see all cases on docket
            pass
        elif user.role in ["plaintiff", "defendant"]:
            # Cases where user is the creator OR registered party
            user_party_case_ids = [p.case_id for p in db.query(Party.case_id).filter(
                (Party.user_id == user.id) | (Party.email == user.email)
            ).all()]
            query = query.filter(
                or_(
                    Case.created_by_user_id == user.id,
                    Case.id.in_(user_party_case_ids)
                )
            )
        elif user.role in ["plaintiff_lawyer", "defendant_lawyer"]:
            lawyer_case_ids = [la.case_id for la in db.query(LawyerAssignment.case_id).filter(
                LawyerAssignment.lawyer_id == user.id
            ).all()]
            query = query.filter(Case.id.in_(lawyer_case_ids))

        # Filters
        if search:
            query = query.filter(
                or_(
                    Case.case_number.ilike(f"%{search}%"),
                    Case.title.ilike(f"%{search}%"),
                    Case.description.ilike(f"%{search}%")
                )
            )
        if category:
            query = query.filter(Case.category == category)
        if status:
            query = query.filter(Case.procedural_status == status)

        return query.order_by(desc(Case.created_at)).all()
