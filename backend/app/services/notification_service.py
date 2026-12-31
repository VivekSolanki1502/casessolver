from typing import Optional
from sqlalchemy.orm import Session
from backend.app.config import settings
from backend.app.models.case import Case
from backend.app.models.party import Party
from backend.app.models.lawyer_assignment import LawyerAssignment
from backend.app.models.user import User
from backend.app.services.email_service import EmailService


class NotificationService:
    @staticmethod
    def _notify_verified_lawyers(
        db: Session,
        case: Case,
        party_type: Optional[str],
        subject: str,
        body_text: str,
        event_type: str,
        key_prefix: str,
    ) -> None:
        query = db.query(LawyerAssignment).filter(
            LawyerAssignment.case_id == case.id,
            LawyerAssignment.verification_status == "verified",
        )
        if party_type:
            query = query.filter(LawyerAssignment.party_type == party_type)
        for assign in query.all():
            lawyer_user = db.query(User).filter(User.id == assign.lawyer_id, User.is_verified.is_(True)).first()
            if lawyer_user:
                EmailService.send_notification(
                    db=db,
                    recipient_email=lawyer_user.email,
                    recipient_id=lawyer_user.id,
                    subject=subject,
                    body_text=body_text,
                    case_id=case.id,
                    case_number=case.case_number,
                    event_type=event_type,
                    idempotency_key=f"{key_prefix}_lawyer_{lawyer_user.id}",
                )

    @staticmethod
    def notify_case_submission(db: Session, case: Case) -> None:
        """Notifies parties, verified counsel, and configured court staff on case registration."""
        parties = db.query(Party).filter(Party.case_id == case.id).all()
        for party in parties:
            if party.party_type == "plaintiff":
                EmailService.send_notification(
                    db=db,
                    recipient_email=party.email,
                    recipient_id=party.user_id,
                    subject=f"Case Registered Successfully - {case.case_number}",
                    body_text=(
                        f"Your case '{case.title}' has been submitted on NyayaFlow. "
                        f"Case Reference ID: {case.case_number}. "
                        "You may sign in to upload supporting material and track status."
                    ),
                    case_id=case.id,
                    case_number=case.case_number,
                    event_type="case_registration",
                    idempotency_key=f"{case.id}_init_plaintiff_{party.id}",
                )
            elif party.party_type == "defendant":
                EmailService.send_notification(
                    db=db,
                    recipient_email=party.email,
                    recipient_id=party.user_id,
                    subject=f"Notice of Case Filing - {case.case_number}",
                    body_text=(
                        f"You have been named as a respondent/defendant in a matter filed on NyayaFlow: '{case.title}'. "
                        f"Case Reference: {case.case_number}. "
                        "Sign in through your authenticated account to review permitted information and submit a response. "
                        "(This email alert is not formal legal service of summons.)"
                    ),
                    case_id=case.id,
                    case_number=case.case_number,
                    event_type="case_notice_defendant",
                    idempotency_key=f"{case.id}_init_defendant_{party.id}",
                )

        NotificationService._notify_verified_lawyers(
            db=db,
            case=case,
            party_type=None,
            subject=f"Case Registration Alert - {case.case_number}",
            body_text=f"Counsel, matter '{case.title}' ({case.case_number}) has been registered on NyayaFlow.",
            event_type="case_registration_counsel",
            key_prefix=f"{case.id}_init",
        )

        if settings.COURT_REGISTRY_EMAIL:
            EmailService.send_notification(
                db=db,
                recipient_email=settings.COURT_REGISTRY_EMAIL,
                subject=f"New Filing Pending Scrutiny - {case.case_number}",
                body_text=f"A new filing '{case.title}' ({case.case_number}) requires court registry scrutiny and assignment.",
                case_id=case.id,
                case_number=case.case_number,
                event_type="registry_intake",
                idempotency_key=f"{case.id}_init_registry",
            )

    @staticmethod
    def notify_evidence_submission(
        db: Session,
        case: Case,
        submitter_name: str,
        party_type: str,
        evidence_title: str,
        evidence_id: Optional[str] = None,
    ) -> None:
        opposing_type = "defendant" if party_type == "plaintiff" else "plaintiff"
        key_base = f"{case.id}_ev_{evidence_id or evidence_title[:24]}"
        opposing_parties = db.query(Party).filter(
            Party.case_id == case.id,
            Party.party_type == opposing_type,
        ).all()

        for party in opposing_parties:
            EmailService.send_notification(
                db=db,
                recipient_email=party.email,
                recipient_id=party.user_id,
                subject=f"New Evidence Submission Filed - {case.case_number}",
                body_text=(
                    f"The {party_type} side has submitted a new evidence record on case {case.case_number}. "
                    "Please sign in to the authenticated portal to inspect permitted filings."
                ),
                case_id=case.id,
                case_number=case.case_number,
                event_type="new_evidence_submitted",
                idempotency_key=f"{key_base}_party_{party.id}",
            )

        NotificationService._notify_verified_lawyers(
            db=db,
            case=case,
            party_type=opposing_type,
            subject=f"Counsel Alert: New Evidence Submitted - {case.case_number}",
            body_text=(
                f"Counsel, the opposing party has filed a new evidence record on docket {case.case_number}. "
                "Sign in to review."
            ),
            event_type="lawyer_evidence_alert",
            key_prefix=key_base,
        )

    @staticmethod
    def notify_status_change(db: Session, case: Case, old_status: str, new_status: str) -> None:
        parties = db.query(Party).filter(Party.case_id == case.id).all()
        key_base = f"{case.id}_status_{old_status}_{new_status}"
        for party in parties:
            EmailService.send_notification(
                db=db,
                recipient_email=party.email,
                recipient_id=party.user_id,
                subject=f"Case Status Updated - {case.case_number}",
                body_text=(
                    f"Procedural status for case {case.case_number} has been updated from '{old_status}' to '{new_status}'. "
                    "Please sign in for details."
                ),
                case_id=case.id,
                case_number=case.case_number,
                event_type="status_changed",
                idempotency_key=f"{key_base}_party_{party.id}",
            )

        NotificationService._notify_verified_lawyers(
            db=db,
            case=case,
            party_type=None,
            subject=f"Case Status Updated - {case.case_number}",
            body_text=f"Status for {case.case_number} changed from '{old_status}' to '{new_status}'.",
            event_type="status_changed",
            key_prefix=key_base,
        )

    @staticmethod
    def notify_order_recorded(
        db: Session,
        case: Case,
        order_title: str,
        order_type: str,
        order_id: Optional[str] = None,
    ) -> None:
        key_base = f"{case.id}_order_{order_id or order_title[:24]}"
        parties = db.query(Party).filter(Party.case_id == case.id).all()
        for party in parties:
            EmailService.send_notification(
                db=db,
                recipient_email=party.email,
                recipient_id=party.user_id,
                subject=f"Judicial Order Recorded - {case.case_number}",
                body_text=(
                    f"A formal {order_type} order has been recorded in matter {case.case_number}. "
                    "Please sign in to the authenticated portal to inspect the order."
                ),
                case_id=case.id,
                case_number=case.case_number,
                event_type="order_recorded",
                idempotency_key=f"{key_base}_party_{party.id}",
            )

        NotificationService._notify_verified_lawyers(
            db=db,
            case=case,
            party_type=None,
            subject=f"Judicial Order Recorded - {case.case_number}",
            body_text=f"A formal {order_type} order has been recorded in matter {case.case_number}.",
            event_type="order_recorded",
            key_prefix=key_base,
        )
