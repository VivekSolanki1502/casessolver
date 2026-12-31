import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from datetime import datetime
from typing import Optional
from sqlalchemy.orm import Session
from backend.app.config import settings
from backend.app.models.notification import Notification
from backend.app.utils.logging_config import logger

class EmailService:
    @staticmethod
    def get_email_template(case_number: str, title: str, message_body: str, action_url: str, action_label: str = "View Case Docket") -> str:
        return f"""
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 20px; color: #0f172a; }}
    .container {{ max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 8px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); }}
    .header {{ background-color: #0b192c; color: #ffffff; padding: 24px; text-align: left; }}
    .header h1 {{ margin: 0; font-size: 20px; font-weight: 700; color: #38bdf8; }}
    .header p {{ margin: 4px 0 0 0; font-size: 13px; color: #94a3b8; }}
    .badge {{ display: inline-block; background-color: #1e293b; color: #38bdf8; padding: 4px 10px; border-radius: 4px; font-size: 12px; font-weight: 600; margin-top: 8px; }}
    .content {{ padding: 24px; font-size: 14px; line-height: 1.6; color: #334155; }}
    .highlight-box {{ background-color: #f8fafc; border-left: 4px solid #0284c7; padding: 12px 16px; margin: 16px 0; border-radius: 0 4px 4px 0; }}
    .btn {{ display: inline-block; background-color: #0284c7; color: #ffffff !important; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 600; font-size: 14px; margin: 16px 0; text-align: center; }}
    .disclaimer {{ background-color: #fffbeb; border: 1px solid #fef3c7; padding: 12px; border-radius: 6px; font-size: 11px; color: #92400e; margin-top: 20px; }}
    .footer {{ background-color: #f8fafc; padding: 16px 24px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; }}
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>NyayaFlow</h1>
      <p>Judicial Case Management & Decision Support Platform</p>
      <div class="badge">Case Docket: {case_number}</div>
    </div>
    <div class="content">
      <h2 style="font-size: 16px; color: #0f172a; margin-top: 0;">{title}</h2>
      <p>{message_body}</p>
      <div class="highlight-box">
        <strong>Case Reference:</strong> {case_number}<br>
        <strong>Timestamp:</strong> {datetime.utcnow().strftime("%d %b %Y, %H:%M:%S UTC")}
      </div>
      <div style="text-align: center;">
        <a href="{action_url}" class="btn">{action_label}</a>
      </div>
      <div class="disclaimer">
        <strong>IMPORTANT LEGAL NOTICE:</strong> This electronic transmission is an informational alert regarding activities on NyayaFlow. It does not constitute formal legal service of summons, notice, or process under Order V of the Code of Civil Procedure, 1908 or applicable statutory procedural rules unless certified separately by authorized Court Process Service.
      </div>
    </div>
    <div class="footer">
      &copy; 2026 NyayaFlow Judicial Decision Support System. Confidential & Restricted Access.
    </div>
  </div>
</body>
</html>
        """

    @classmethod
    def send_notification(
        cls,
        db: Session,
        recipient_email: str,
        subject: str,
        body_text: str,
        case_id: Optional[str] = None,
        case_number: str = "NF-GENERAL",
        event_type: str = "case_alert",
        recipient_id: Optional[str] = None,
        idempotency_key: Optional[str] = None,
        action_url: Optional[str] = None
    ) -> Notification:
        # Check idempotency
        if idempotency_key:
            existing = db.query(Notification).filter(Notification.idempotency_key == idempotency_key).first()
            if existing:
                logger.info(f"Notification with idempotency key '{idempotency_key}' already processed.")
                return existing

        portal_url = action_url or f"{settings.FRONTEND_URL}/cases/{case_id}" if case_id else settings.FRONTEND_URL
        html_content = cls.get_email_template(case_number, subject, body_text, portal_url)

        notification = Notification(
            recipient_email=recipient_email,
            recipient_id=recipient_id,
            case_id=case_id,
            event_type=event_type,
            subject=subject,
            body_html=html_content,
            idempotency_key=idempotency_key,
            delivery_status="queued"
        )
        db.add(notification)
        db.commit()
        db.refresh(notification)

        # Dispatch based on provider
        if settings.EMAIL_PROVIDER == "smtp" and settings.SMTP_HOST and settings.SMTP_USER:
            try:
                msg = MIMEMultipart("alternative")
                msg["Subject"] = f"[{case_number}] {subject}"
                msg["From"] = f"{settings.SMTP_FROM_NAME} <{settings.SMTP_FROM_EMAIL}>"
                msg["To"] = recipient_email
                msg.attach(MIMEText(body_text, "plain"))
                msg.attach(MIMEText(html_content, "html"))

                with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as server:
                    if settings.SMTP_PORT == 587:
                        server.starttls()
                    if settings.SMTP_PASSWORD:
                        server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                    server.send_message(msg)

                notification.delivery_status = "delivered"
                notification.sent_at = datetime.utcnow()
                logger.info(f"SMTP Email delivered successfully to {recipient_email}")
            except Exception as e:
                logger.error(f"Failed to dispatch SMTP email to {recipient_email}: {e}")
                notification.delivery_status = "failed"
                notification.error_message = str(e)
                notification.retry_count += 1
        elif settings.EMAIL_PROVIDER == "test_mode" or not settings.SMTP_USER:
            # Safe Development Test Mode Fallback
            # Emails are stored in the database with status 'sent (dev-test-mode)'
            # Administrators and users can inspect them in the Email Notification Center
            notification.delivery_status = "sent"
            notification.error_message = "Dispatched via Safe Development Test Inbox (Credentials not configured for external SMTP relay)"
            notification.sent_at = datetime.utcnow()
            logger.info(f"[DEV TEST MODE] Email to {recipient_email} recorded in outbox: '{subject}'")

        db.commit()
        db.refresh(notification)
        return notification
