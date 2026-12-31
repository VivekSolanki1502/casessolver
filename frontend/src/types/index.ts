export type UserRole = 
  | 'plaintiff' 
  | 'defendant' 
  | 'plaintiff_lawyer' 
  | 'defendant_lawyer' 
  | 'judge' 
  | 'court_staff' 
  | 'admin';

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  phone?: string;
  bar_registration_number?: string;
  court_division?: string;
  is_verified: boolean;
  is_active: boolean;
  created_at: string;
}

export type ProceduralStatus = 
  | 'Draft' 
  | 'Submitted' 
  | 'Awaiting Review' 
  | 'Awaiting Response' 
  | 'Evidence Submission' 
  | 'Under Judicial Review' 
  | 'Order Recorded' 
  | 'Closed';

export interface Party {
  id: string;
  case_id: string;
  user_id?: string;
  party_type: 'plaintiff' | 'defendant';
  full_name: string;
  email: string;
  phone?: string;
  address?: string;
  is_verified: boolean;
  service_status: string;
  created_at: string;
}

export interface DocumentItem {
  id: string;
  case_id: string;
  uploader_id: string;
  title: string;
  file_name: string;
  file_size: number;
  file_type: string;
  file_hash: string;
  classification: string;
  is_ocr: boolean;
  page_count: number;
  is_confidential: boolean;
  created_at: string;
  extracted_text?: string;
}

export interface EvidenceItem {
  id: string;
  case_id: string;
  document_id?: string;
  uploader_id: string;
  party_type: 'plaintiff' | 'defendant';
  title: string;
  description?: string;
  category: 'Documentary' | 'Electronic' | 'Testimonial' | 'Physical';
  status: 'draft' | 'formally_submitted' | 'admitted' | 'rejected';
  evidence_tag?: string;
  hash_verified: boolean;
  submitted_at: string;
  created_at: string;
  document?: DocumentItem;
}

export interface Case {
  id: string;
  case_number: string;
  title: string;
  category: string;
  description?: string;
  filing_date: string;
  procedural_status: ProceduralStatus;
  is_demo: boolean;
  court_name: string;
  jurisdiction: string;
  relief_sought?: string;
  initial_allegations?: string;
  assigned_judge_id?: string;
  assigned_staff_id?: string;
  created_by_user_id: string;
  created_at: string;
  updated_at: string;
  parties?: Party[];
  evidence_items?: EvidenceItem[];
  documents?: DocumentItem[];
  readiness_score?: number;
}

export interface TimelineEvent {
  id: string;
  date: string;
  title: string;
  description: string;
  source_type: string;
  source_ref: string;
  party: string;
  confidence: number;
  has_conflict: boolean;
  conflict_note?: string;
}

export interface JudicialBrief {
  id: string;
  case_id: string;
  report_title: string;
  neutral_summary: string;
  determination_issues: Array<{ issue_id: string; title: string; description: string }>;
  plaintiff_claims: Array<{ claim: string; supporting_evidence: string; legal_ground: string }>;
  defendant_claims: Array<{ claim: string; supporting_evidence: string; legal_ground: string }>;
  evidence_matrix: Array<{ item: string; source: string; supports_plaintiff: boolean; supports_defendant: boolean; notes: string }>;
  timeline_events: TimelineEvent[];
  missing_facts: string[];
  citations: Array<{
    title: string;
    citation: string;
    court: string;
    authority: string;
    principle: string;
    source_url?: string | null;
    verification_status: string;
    is_verified: boolean;
  }>;
  counterarguments: Array<{ perspective: string; argument: string }>;
  procedural_issues: string[];
  judge_questions: string[];
  confidence_caveats: {
    overall_confidence: string;
    ai_status?: string;
    caveats: string[];
    agent_workflow?: {
      coordinator: string;
      status: string;
      agents: Array<{
        name: string;
        status: string;
        model?: string;
        findings?: Record<string, unknown>;
        error?: string | null;
      }>;
    };
    source_changes?: Array<{
      source_type: string;
      source_id: string;
      changed_at: string;
      potentially_affected_sections: string[];
      status: string;
    }>;
    reassessment_history?: Array<{
      source_type: string;
      source_id: string;
      changed_at: string;
      potentially_affected_sections: string[];
      status: string;
    }>;
  };
  judicial_review?: {
    decision: 'accept' | 'modify' | 'reject';
    reviewed_case: boolean;
    reviewed_evidence: boolean;
    reviewed_both_arguments: boolean;
    reviewed_legal_sources: boolean;
    notes?: string | null;
    reviewer_id: string;
    created_at: string;
  } | null;
  status: string;
  model_version: string;
  created_at: string;
}

export interface JudicialOrder {
  id: string;
  case_id: string;
  judge_id: string;
  order_type: 'interim' | 'directions' | 'final_judgment' | 'adjournment';
  order_title: string;
  order_body: string;
  private_judge_notes?: string;
  status: 'draft' | 'signed' | 'recorded';
  digital_signature_hash?: string;
  recorded_at?: string;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  recipient_email: string;
  case_id?: string;
  event_type: string;
  subject: string;
  body_html: string;
  delivery_status: 'queued' | 'sent' | 'delivered' | 'test_mode' | 'failed';
  retry_count: number;
  error_message?: string;
  sent_at: string;
  created_at: string;
}

export interface AuditLogItem {
  id: string;
  user_id?: string;
  user_email?: string;
  role?: string;
  case_id?: string;
  action: string;
  resource_type: string;
  resource_id?: string;
  details_json?: string;
  ip_address: string;
  timestamp: string;
}

export interface GraphNode {
  id: string;
  label: string;
  title: string;
  type: string;
  group?: string;
  color: string;
  size?: number;
  category?: string;
  party?: string;
  hash_verified?: boolean;
  status?: string;
  source_url?: string;
  verification_status?: string;
  authority_type?: string;
  model_version?: string;
  order_type?: string;
  judge_id?: string;
  recorded_at?: string | null;
}

export interface GraphLink {
  source: string;
  target: string;
  type: 'supports' | 'contradicts' | 'relates_to' | 'needs_reassessment';
  label: string;
  color?: string;
  confidence?: number;
  is_contradiction?: boolean;
}

export interface EvidenceGraphData {
  case_id: string;
  case_number: string;
  nodes: GraphNode[];
  links: GraphLink[];
  timeline?: TimelineEvent[];
  statistics: {
    total_nodes: number;
    total_links: number;
    contradictions_flagged: number;
    supporting_links: number;
  };
}
