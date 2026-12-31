import json
import secrets
from datetime import datetime, timezone
from typing import Optional
from fastapi import HTTPException
from sqlalchemy import or_, desc, func
from sqlalchemy.orm import Session
from backend.app.models.case import Case
from backend.app.models.party import Party
from backend.app.models.lawyer_assignment import LawyerAssignment
from backend.app.models.user import User
from backend.app.schemas.case import CaseCreate
from backend.app.services.notification_service import NotificationService
from backend.app.services.audit_service import AuditService


class CaseService:
    @staticmethod
    def generate_case_number() -> str:
        year = datetime.now(timezone.utc).year
        rand_num = 1000 + secrets.randbelow(9000)
        return f"NF-{year}-{rand_num}"

    @classmethod
    def create_case(cls, db: Session, case_in: CaseCreate, current_user: User) -> Case:
        case_number = cls.generate_case_number()
        while db.query(Case).filter(Case.case_number == case_number).first():
            case_number = cls.generate_case_number()

        # Single atomic transaction for case + parties + optional pending lawyer request
        try:
            new_case = Case(
                case_number=case_number,
                title=case_in.title.strip(),
                category=case_in.category.strip(),
                description=case_in.description.strip() if case_in.description else None,
                relief_sought=case_in.relief_sought.strip() if case_in.relief_sought else None,
                initial_allegations=case_in.initial_allegations.strip() if case_in.initial_allegations else None,
                court_name=(case_in.court_name or "High Court of Delhi - Commercial Division").strip(),
                jurisdiction=(case_in.jurisdiction or "Civil Appellate").strip(),
                procedural_status="Submitted",
                is_demo=False,
                assigned_staff_id=current_user.id if current_user.role == "court_staff" else None,
                created_by_user_id=current_user.id,
            )
            db.add(new_case)
            db.flush()  # Obtain new_case.id without committing prematurely

            plaintiff_party = Party(
                case_id=new_case.id,
                user_id=current_user.id,
                party_type="plaintiff",
                full_name=current_user.full_name,
                email=current_user.email.strip().lower(),
                phone=current_user.phone,
                is_verified=True,
                service_status="Filing Party",
            )
            db.add(plaintiff_party)

            defendant_email = str(case_in.defendant_email).strip().lower()
            defendant_user = db.query(User).filter(func.lower(User.email) == defendant_email).first()
            defendant_party = Party(
                case_id=new_case.id,
                user_id=defendant_user.id if defendant_user else None,
                party_type="defendant",
                full_name=case_in.defendant_name.strip(),
                email=defendant_email,
                phone=case_in.defendant_phone.strip() if case_in.defendant_phone else None,
                address=case_in.defendant_address.strip() if case_in.defendant_address else None,
                is_verified=bool(defendant_user),
                service_status="Notice Pending",
            )
            db.add(defendant_party)

            # Never auto-verify counsel solely because a filer entered an email address!
            if case_in.lawyer_email and case_in.lawyer_bar_id:
                lawyer_email = str(case_in.lawyer_email).strip().lower()
                lawyer_user = db.query(User).filter(
                    func.lower(User.email) == lawyer_email,
                    User.role.in_(["plaintiff_lawyer", "defendant_lawyer"]),
                ).first()
                if lawyer_user:
                    assignment = LawyerAssignment(
                        case_id=new_case.id,
                        lawyer_id=lawyer_user.id,
                        party_type="plaintiff",
                        bar_council_id=case_in.lawyer_bar_id.strip(),
                        verification_status="pending",
                    )
                    db.add(assignment)

            db.commit()
            db.refresh(new_case)
        except HTTPException:
            db.rollback()
            raise
        except Exception:
            db.rollback()
            raise HTTPException(status_code=500, detail="Failed to register case docket.")

        NotificationService.notify_case_submission(db, new_case)

        AuditService.log_action(
            db=db,
            action="CREATE_CASE",
            resource_type="case",
            resource_id=new_case.id,
            user=current_user,
            case_id=new_case.id,
            details={"case_number": new_case.case_number, "category": new_case.category},
        )
        return new_case

    @classmethod
    def get_cases_for_user(
        cls,
        db: Session,
        user: User,
        search: Optional[str] = None,
        category: Optional[str] = None,
        status: Optional[str] = None,
    ):
        """
        Retrieves cases strictly authorized for the authenticated user:
        - admin: all cases (system oversight)
        - judge: ONLY cases assigned to this judge
        - court_staff: assigned cases + unassigned intake queue awaiting scrutiny
        - plaintiff / defendant: created cases or registered party cases
        - lawyers: ONLY cases with verified representation AND verified user account
        """
        query = db.query(Case)

        if user.role == "admin":
            pass
        elif user.role == "judge":
            query = query.filter(Case.assigned_judge_id == user.id)
        elif user.role == "court_staff":
            query = query.filter(
                or_(Case.assigned_staff_id.is_(None), Case.assigned_staff_id == user.id)
            )
        elif user.role in {"plaintiff", "defendant"}:
            user_email = (user.email or "").strip().lower()
            user_party_case_ids = [
                p.case_id
                for p in db.query(Party.case_id).filter(
                    (Party.user_id == user.id) | (func.lower(Party.email) == user_email)
                ).all()
            ]
            query = query.filter(
                or_(
                    Case.created_by_user_id == user.id,
                    Case.id.in_(user_party_case_ids),
                )
            )
        elif user.role in {"plaintiff_lawyer", "defendant_lawyer"}:
            if not user.is_verified:
                return []
            lawyer_case_ids = [
                la.case_id
                for la in db.query(LawyerAssignment.case_id).filter(
                    LawyerAssignment.lawyer_id == user.id,
                    LawyerAssignment.verification_status == "verified",
                ).all()
            ]
            if not lawyer_case_ids:
                return []
            query = query.filter(Case.id.in_(lawyer_case_ids))
        else:
            return []

        if search:
            term = f"%{search.strip()}%"
            query = query.filter(
                or_(
                    Case.case_number.ilike(term),
                    Case.title.ilike(term),
                    Case.description.ilike(term),
                )
            )
        if category:
            query = query.filter(Case.category == category)
        if status:
            query = query.filter(Case.procedural_status == status)

        return query.order_by(desc(Case.created_at)).all()
