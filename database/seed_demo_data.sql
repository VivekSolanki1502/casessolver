-- NyayaFlow Demo Data Seed Script

-- 1. Demo Users
INSERT INTO users (id, email, hashed_password, full_name, role, phone, court_division, is_verified, is_active)
VALUES 
('usr-judge-01', 'judge.sharma@delhicourt.gov.in', '$2b$12$K8p5QG5W75o3X5J9j1Z7cegR7tT7B.n1F1.8q5W75o3X5J9j1Z7ce', 'Hon''ble Justice Rajesh Sharma', 'judge', '+91 98110 11223', 'Commercial Division, Bench 3', TRUE, TRUE),
('usr-plaintiff-01', 'aravind@techcorp.in', '$2b$12$K8p5QG5W75o3X5J9j1Z7cegR7tT7B.n1F1.8q5W75o3X5J9j1Z7ce', 'Aravind Patel (TechCorp)', 'plaintiff', '+91 98200 44556', NULL, TRUE, TRUE),
('usr-defendant-01', 'meera@nexussolutions.in', '$2b$12$K8p5QG5W75o3X5J9j1Z7cegR7tT7B.n1F1.8q5W75o3X5J9j1Z7ce', 'Meera Sen (Nexus Solutions)', 'defendant', '+91 98300 77889', NULL, TRUE, TRUE),
('usr-staff-01', 'registrar.shukla@delhicourt.gov.in', '$2b$12$K8p5QG5W75o3X5J9j1Z7cegR7tT7B.n1F1.8q5W75o3X5J9j1Z7ce', 'Virendra Shukla', 'court_staff', '+91 98103 44556', 'Registry Scrutiny Wing', TRUE, TRUE),
('usr-admin-01', 'admin@nyayaflow.gov.in', '$2b$12$K8p5QG5W75o3X5J9j1Z7cegR7tT7B.n1F1.8q5W75o3X5J9j1Z7ce', 'System Administrator', 'admin', '+91 98100 00000', 'IT & Security Operations', TRUE, TRUE);

-- 2. Demo Commercial Suit
INSERT INTO cases (id, case_number, title, category, description, procedural_status, is_demo, court_name, jurisdiction, relief_sought, initial_allegations, assigned_judge_id, assigned_staff_id, created_by_user_id)
VALUES (
  'case-nf-0814',
  'NF-2026-0814',
  'TechCorp Innovations v. Nexus Solutions Pvt Ltd',
  'Commercial Dispute',
  'Suit for recovery of ₹24,50,000/- arising from breach of software development SLA.',
  'Under Judicial Review',
  TRUE,
  'High Court of Delhi - Commercial Division',
  'Original Commercial Jurisdiction',
  'Recovery of ₹24.5L along with 18% interest and release of escrow deposit.',
  'Defendant failed to deliver milestone 3 deliverables post advance payment.',
  'usr-judge-01',
  'usr-staff-01',
  'usr-plaintiff-01'
);

-- 3. Case Parties
INSERT INTO parties (id, case_id, user_id, party_type, full_name, email, phone, address, is_verified, service_status)
VALUES 
('pty-01', 'case-nf-0814', 'usr-plaintiff-01', 'plaintiff', 'TechCorp Innovations Pvt Ltd', 'aravind@techcorp.in', '+91 98200 44556', 'B-42, Okhla Phase-II, New Delhi', TRUE, 'Filing Party'),
('pty-02', 'case-nf-0814', 'usr-defendant-01', 'defendant', 'Nexus Solutions Pvt Ltd', 'meera@nexussolutions.in', '+91 98300 77889', 'Unit 704, Cyber City, Gurugram', TRUE, 'Service Acknowledged');
