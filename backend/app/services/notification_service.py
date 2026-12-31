from sqlalchemy.orm import Session
from backend.app.models.case import Case
from backend.app.models.party import Party
from backend.app.models.lawyer_assignment import LawyerAssignment
from backend.app.models.user import User
from backend.app.services.email_service import EmailService
from backend.app.utils.logging_config import logger

class NotificationService:
    @staticmethod
    def notify_case_submission(db: Session, case: Case):
        """Notifies Plaintiff, Defendant, and Court Staff on case creation."""
        # Get parties
        parties = db.query(Party).filter(Party.case_id == case.id).all()
        for party in parties:
            if party.party_type == "plaintiff":
                EmailService.send_notification(
                    db=db,
                    recipient_email=party.email,
                    subject=f"Case Registered Successfully - {case.case_number}",
                    body_text=f"Your case titled '{case.title}' has been successfully filed on the NyayaFlow judicial portal. Case Reference ID: {case.case_number}. You can now upload further evidence or authorize counsel.",
                    case_id=case.id,
                    case_number=case.case_number,
                    event_type="case_registration",
                    idempotency_key=f"{case.id}_init_plaintiff_{party.id}"
                )
            elif party.party_type == "defendant":
                EmailService.send_notification(
                    db=db,
                    recipient_email=party.email,
                    subject=f"Notice of Case Filing - {case.case_number}",
                    body_text=f"You have been named as a respondent/defendant in a matter filed on NyayaFlow: '{case.title}'. Case Reference: {case.case_number}. Please access your authenticated portal to review permitted filings and submit your response.",
                    case_id=case.id,
                    case_number=case.case_number,
                    event_type="case_notice_defendant",
                    idempotency_key=f"{case.id}_init_defendant_{party.id}"
                )

    @staticmethod
    def notify_evidence_submission(db: Session, case: Case, submitter_name: str, party_type: str, evidence_title: str):
        """Notifies opposing party, authorized lawyers, and court when evidence is uploaded."""
        # Find opposing party
        opposing_type = "defendant" if party_type == "plaintiff" else "plaintiff"
        opposing_parties = db.query(Party).filter(
            Party.case_id == case.id,
            Party.party_type == opposing_type
        ).all()
        
        for party in opposing_parties:
            EmailService.send_notification(
                db=db,
                recipient_email=party.email,
                subject=f"New Evidence Submission Filed - {case.case_number}",
                body_text=f"The {party_type} ({submitter_name}) has submitted new evidence: '{evidence_title}' in case {case.case_number}. You may inspect the evidence docket and formulate your rejoinder.",
                case_id=case.id,
                case_number=case.case_number,
                event_type="new_evidence_submitted"
            )

        # Notify opposing verified lawyer
        opposing_lawyers = db.query(LawyerAssignment).filter(
            LawyerAssignment.case_id == case.id,
            LawyerAssignment.party_type == opposing_type,
            LawyerAssignment.verification_status == "verified"
        ).all()
        for lawyer_assign in opposing_lawyers:
            lawyer_user = db.query(User).filter(User.id == lawyer_assign.lawyer_id).first()
            if lawyer_user:
                EmailService.send_notification(
                    db=db,
                    recipient_email=lawyer_user.email,
                    subject=f"Counsel Alert: New Evidence Submitted - {case.case_number}",
                    body_text=f"Counsel, opposing party has submitted new evidence '{evidence_title}' on docket {case.case_number}. Evidence item is available for scrutiny.",
                    case_id=case.id,
                    case_number=case.case_number,
                    event_type="lawyer_evidence_alert"
                )

    @staticmethod
    def notify_order_recorded(db: Session, case: Case, order_title: str, order_type: str):
        """Notifies all case stakeholders when a judicial order is pronounced and recorded."""
        parties = db.query(Party).filter(Party.case_id == case.id).all()
        for party in parties:
            EmailService.send_notification(
                db=db,
                recipient_email=party.email,
                subject=f"Judicial Order Pronounced - {case.case_number}",
                body_text=f"The presiding judge has recorded a formal {order_type} order: '{order_title}' in matter {case.case_number}. Please access the portal to review the certified order.",
                case_id=case.id,
                case_number=case.case_number,
                event_type="order_recorded"
            )
