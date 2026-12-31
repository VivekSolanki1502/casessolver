# NyayaFlow — Email Notification System Setup

## Overview
NyayaFlow implements a real transactional email notification engine that automatically notifies litigants, verified counsel, and court personnel whenever key judicial milestones occur:
- Case registration and docket issuance
- Submission of new evidence exhibits
- Filing of defendant replies and rejoinders
- Pronouncement and signing of judicial orders
- Hearing schedules and adjournments

---

## Configuration Modes

### Mode 1: Safe Development Test Mode (Default)
When external SMTP credentials are not configured, NyayaFlow operates in **Development Test Mode**:
- `EMAIL_PROVIDER=test_mode`
- Emails are created, formatted with professional responsive HTML templates, and logged directly to the **Outbox Table**.
- Users and administrators can inspect, search, and preview the full rendered HTML email in the **Notifications & Outbox** dashboard.
- Delivery status is marked as `sent` with an explicit development flag.
- **The system never pretends that an external email was sent if credentials are missing.**

### Mode 2: Real SMTP Relay (Production / Staging)
To connect a real transactional SMTP provider (e.g., Mailtrap, Amazon SES, SendGrid, Resend, or Court SMTP):

Set the following environment variables in `.env`:
```env
EMAIL_PROVIDER="smtp"
SMTP_HOST="smtp.mailtrap.io"
SMTP_PORT=587
SMTP_USER="your_smtp_username"
SMTP_PASSWORD="your_smtp_password"
SMTP_FROM_EMAIL="notifications@nyayaflow.gov.in"
SMTP_FROM_NAME="NyayaFlow Judicial Portal"
```

---

## Critical Legal Safeguards

1. **Idempotency Controls**: Every notification utilizes a unique idempotency key (e.g. `{case_id}_init_plaintiff_{party_id}`) to prevent duplicate email dispatches during network retries.
2. **Secret Masking**: The administrator configuration API (`/api/notifications/settings`) strictly masks SMTP usernames and never exposes passwords or API keys to the browser.
3. **Formal Service Disclaimer**: Every dispatched email includes a mandatory statutory notice:
   > *This electronic transmission is an informational alert regarding activities on NyayaFlow. It does not constitute formal legal service of summons, notice, or process under Order V of the Code of Civil Procedure, 1908 or applicable statutory procedural rules unless certified separately by authorized Court Process Service.*
