import html
import smtplib
from datetime import datetime, timezone
from typing import Optional
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from urllib.parse import urlparse
from sqlalchemy.orm import Session
from backend.app.config import settings
from backend.app.models.notification import Notification
from backend.app.utils.logging_config import logger


def _safe_url(url: str) -> str:
    parsed = urlparse(url or "")
    if parsed.scheme in {"http", "https"}:
        return html.escape(url, quote=True)
    return html.escape(settings.FRONTEND_URL, quote=True)


class EmailService:
    @staticmethod
    def get_email_template(
        case_number: str,
        title: str,
        message_body: str,
        action_url: str,
        action_label: str = "View Case Docket",
    ) -> str:
        safe_case = html.escape(case_number or "NF-GENERAL")
        safe_title = html.escape(title or "NyayaFlow Notification")
        safe_body = html.escape(message_body or "").replace("\n", "<br>")
        safe_label = html.escape(action_label or "View Case Docket")
        safe_link = _safe_url(action_url)
        timestamp = datetime.now(timezone.utc).strftime("%d %b %Y, %H:%M:%S UTC")

        return f"""<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 20px; color: #0f172a; }}
    .container {{ max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 8px; border: 1px solid #e2e8f0; overflow: hidden; }}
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
      <p>Judicial Case Management &amp; Decision Support Platform</p>
      <div class="badge">Case Docket: {safe_case}</div>
    </div>
    <div class="content">
      <h2 style="font-size: 16px; color: #0f172a; margin-top: 0;">{safe_title}</h2>
      <p>{safe_body}</p>
      <div class="highlight-box">
        <strong>Case Reference:</strong> {safe_case}<br>
        <strong>Timestamp:</strong> {timestamp}
      </div>
      <div style="text-align: center;">
        <a href="{safe_link}" class="btn">{safe_label}</a>
      </div>
      <div class="disclaimer">
        <strong>IMPORTANT LEGAL NOTICE:</strong> This electronic transmission is an informational alert regarding activities on NyayaFlow. It does not constitute formal legal service of summons, notice, or process under Order V of the Code of Civil Procedure, 1908 or applicable statutory procedural rules unless certified separately by authorized Court Process Service.
      </div>
    </div>
    <div class="footer">
      &copy; NyayaFlow Judicial Decision Support System. Confidential &amp; Restricted Access.
    </div>
  </div>
</body>
</html>"""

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
        action_url: Optional[str] = None,
    ) -> Notification:
        if idempotency_key:
            existing = db.query(Notification).filter(Notification.idempotency_key == idempotency_key).first()
            if existing:
                logger.info(f"Duplicate notification skipped (idempotency_key={idempotency_key})")
                return existing

        portal_url = action_url or (f"{settings.FRONTEND_URL.rstrip('/')}/cases/{case_id}" if case_id else settings.FRONTEND_URL)
        html_content = cls.get_email_template(case_number, subject, body_text, portal_url)

        notification = Notification(
            recipient_email=recipient_email.strip().lower(),
            recipient_id=recipient_id,
            case_id=case_id,
            event_type=event_type,
            subject=subject[:255],
            body_html=html_content,
            idempotency_key=idempotency_key,
            delivery_status="queued",
            sent_at=None,
        )
        db.add(notification)
        db.commit()
        db.refresh(notification)

        if settings.is_smtp_configured():
            try:
                msg = MIMEMultipart("alternative")
                msg["Subject"] = f"[{case_number}] {subject}"
                msg["From"] = f"{settings.SMTP_FROM_NAME} <{settings.SMTP_FROM_EMAIL}>"
                msg["To"] = notification.recipient_email
                msg.attach(MIMEText(body_text, "plain"))
                msg.attach(MIMEText(html_content, "html"))

                if settings.SMTP_PORT == 465:
                    with smtplib.SMTP_SSL(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as server:
                        server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                        server.send_message(msg)
                else:
                    with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as server:
                        server.ehlo()
                        server.starttls()
                        server.ehlo()
                        server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                        server.send_message(msg)

                notification.delivery_status = "delivered"
                notification.sent_at = datetime.now(timezone.utc)
                notification.error_message = None
                logger.info(f"SMTP notification delivered (id={notification.id}, event={event_type})")
            except Exception as e:
                logger.error(f"SMTP delivery failed (id={notification.id}, error={type(e).__name__})")
                notification.delivery_status = "failed"
                notification.error_message = f"SMTP delivery error: {type(e).__name__}"
                notification.retry_count += 1
        elif settings.EMAIL_PROVIDER.lower() == "test_mode":
            # Never falsely report 'delivered' or 'sent' when running in test mode.
            notification.delivery_status = "test_mode"
            notification.error_message = (
                "NOT SENT EXTERNALLY: Recorded in local development test inbox (EMAIL_PROVIDER=test_mode)."
            )
            notification.sent_at = datetime.now(timezone.utc)
            logger.info(f"[TEST MODE] Notification recorded locally (id={notification.id}, event={event_type})")
        else:
            # Provider configured as 'smtp' but credentials are missing/incomplete -> explicit failure
            notification.delivery_status = "failed"
            notification.error_message = (
                "Email provider is not properly configured (missing SMTP_HOST, SMTP_USER, or SMTP_PASSWORD)."
            )
            logger.warning(f"Notification failed due to missing SMTP configuration (id={notification.id})")

        db.commit()
        db.refresh(notification)
        return notification
