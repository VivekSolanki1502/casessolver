-- NyayaFlow Database DDL Schema
-- Compatible with PostgreSQL and SQLite

CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    hashed_password VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'plaintiff',
    phone VARCHAR(50),
    bar_registration_number VARCHAR(100),
    court_division VARCHAR(100),
    is_verified BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cases (
    id VARCHAR(36) PRIMARY KEY,
    case_number VARCHAR(50) UNIQUE NOT NULL,
    title VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    description TEXT,
    filing_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    procedural_status VARCHAR(50) NOT NULL DEFAULT 'Submitted',
    is_demo BOOLEAN DEFAULT FALSE,
    court_name VARCHAR(255) DEFAULT 'High Court of Delhi - Commercial Division',
    jurisdiction VARCHAR(100) DEFAULT 'Civil Appellate',
    relief_sought TEXT,
    initial_allegations TEXT,
    assigned_judge_id VARCHAR(36) REFERENCES users(id),
    assigned_staff_id VARCHAR(36) REFERENCES users(id),
    created_by_user_id VARCHAR(36) NOT NULL REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS parties (
    id VARCHAR(36) PRIMARY KEY,
    case_id VARCHAR(36) NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
    user_id VARCHAR(36) REFERENCES users(id),
    party_type VARCHAR(20) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    address VARCHAR(255),
    is_verified BOOLEAN DEFAULT FALSE,
    service_status VARCHAR(50) DEFAULT 'Notice Dispatched',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS lawyer_assignments (
    id VARCHAR(36) PRIMARY KEY,
    case_id VARCHAR(36) NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
    lawyer_id VARCHAR(36) NOT NULL REFERENCES users(id),
    party_type VARCHAR(20) NOT NULL,
    bar_council_id VARCHAR(100) NOT NULL,
    verification_status VARCHAR(50) DEFAULT 'pending',
    power_of_attorney_doc_id VARCHAR(36),
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    verified_at TIMESTAMP,
    verified_by VARCHAR(36) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS documents (
    id VARCHAR(36) PRIMARY KEY,
    case_id VARCHAR(36) NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
    uploader_id VARCHAR(36) NOT NULL REFERENCES users(id),
    title VARCHAR(255) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size INTEGER NOT NULL,
    file_type VARCHAR(50) NOT NULL,
    file_hash VARCHAR(64) NOT NULL,
    classification VARCHAR(100) DEFAULT 'General Document',
    extracted_text TEXT,
    is_ocr BOOLEAN DEFAULT FALSE,
    page_count INTEGER DEFAULT 1,
    is_confidential BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS evidence (
    id VARCHAR(36) PRIMARY KEY,
    case_id VARCHAR(36) NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
    document_id VARCHAR(36) REFERENCES documents(id) ON DELETE SET NULL,
    uploader_id VARCHAR(36) NOT NULL REFERENCES users(id),
    party_type VARCHAR(20) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(50) DEFAULT 'Documentary',
    status VARCHAR(30) DEFAULT 'formally_submitted',
    evidence_tag VARCHAR(50),
    hash_verified BOOLEAN DEFAULT TRUE,
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS hearings (
    id VARCHAR(36) PRIMARY KEY,
    case_id VARCHAR(36) NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
    judge_id VARCHAR(36) REFERENCES users(id),
    hearing_date TIMESTAMP NOT NULL,
    purpose VARCHAR(255) NOT NULL,
    courtroom VARCHAR(100) DEFAULT 'Courtroom 4B',
    status VARCHAR(50) DEFAULT 'scheduled',
    adjournment_reason VARCHAR(255),
    summary_of_proceedings TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS legal_sources (
    id VARCHAR(36) PRIMARY KEY,
    case_id VARCHAR(36) NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    citation VARCHAR(100) NOT NULL,
    court VARCHAR(100) DEFAULT 'Supreme Court of India',
    jurisdiction VARCHAR(50) DEFAULT 'India',
    year INTEGER DEFAULT 2022,
    authority_type VARCHAR(50) DEFAULT 'binding',
    relevant_passage TEXT,
    claim_supported VARCHAR(255),
    source_url VARCHAR(500),
    verification_status VARCHAR(50) DEFAULT 'unverified',
    verification_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS analysis_reports (
    id VARCHAR(36) PRIMARY KEY,
    case_id VARCHAR(36) NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
    report_title VARCHAR(255) DEFAULT 'Structured Judicial Advisory Brief',
    neutral_summary TEXT,
    determination_issues TEXT,
    plaintiff_claims TEXT,
    defendant_claims TEXT,
    evidence_matrix TEXT,
    timeline_events TEXT,
    missing_facts TEXT,
    citations TEXT,
    counterarguments TEXT,
    procedural_issues TEXT,
    judge_questions TEXT,
    confidence_caveats TEXT,
    status VARCHAR(50) DEFAULT 'generated',
    model_version VARCHAR(50) DEFAULT 'gemini-1.5-pro-judicial-v1',
    generated_by VARCHAR(36) REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS judicial_brief_reviews (
    id VARCHAR(36) PRIMARY KEY,
    report_id VARCHAR(36) NOT NULL REFERENCES analysis_reports(id) ON DELETE CASCADE,
    case_id VARCHAR(36) NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
    judge_id VARCHAR(36) NOT NULL REFERENCES users(id),
    decision VARCHAR(20) NOT NULL,
    notes TEXT,
    reviewed_case BOOLEAN NOT NULL DEFAULT FALSE,
    reviewed_evidence BOOLEAN NOT NULL DEFAULT FALSE,
    reviewed_both_arguments BOOLEAN NOT NULL DEFAULT FALSE,
    reviewed_legal_sources BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS judicial_orders (
    id VARCHAR(36) PRIMARY KEY,
    case_id VARCHAR(36) NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
    judge_id VARCHAR(36) NOT NULL REFERENCES users(id),
    order_type VARCHAR(50) NOT NULL,
    order_title VARCHAR(255) NOT NULL,
    order_body TEXT NOT NULL,
    private_judge_notes TEXT,
    status VARCHAR(50) DEFAULT 'draft',
    digital_signature_hash VARCHAR(64),
    recorded_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS notifications (
    id VARCHAR(36) PRIMARY KEY,
    recipient_email VARCHAR(255) NOT NULL,
    recipient_id VARCHAR(36) REFERENCES users(id),
    case_id VARCHAR(36) REFERENCES cases(id) ON DELETE CASCADE,
    event_type VARCHAR(100) NOT NULL,
    subject VARCHAR(255) NOT NULL,
    body_html TEXT NOT NULL,
    delivery_status VARCHAR(50) DEFAULT 'sent',
    idempotency_key VARCHAR(100) UNIQUE,
    retry_count INTEGER DEFAULT 0,
    error_message TEXT,
    sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) REFERENCES users(id),
    user_email VARCHAR(255),
    role VARCHAR(50),
    case_id VARCHAR(36) REFERENCES cases(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50) NOT NULL,
    resource_id VARCHAR(100),
    details_json TEXT,
    ip_address VARCHAR(50) DEFAULT '127.0.0.1',
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
