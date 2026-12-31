import { apiRequest } from './api';

export interface LegalSourceVerification {
  is_verified: boolean;
  match_type: string;
  warning?: string;
  source: {
    title: string;
    citation: string;
    court?: string;
    jurisdiction?: string;
    year?: number;
    authority_type: string;
    relevant_passage?: string;
    source_url?: string;
    verification_status: string;
  };
}

export interface LegalReferenceSource {
  title: string;
  citation: string;
  court: string;
  jurisdiction: string;
  year: number;
  authority_type: string;
  relevant_passage: string;
  source_url: string;
  verification_status: string;
  verification_method: string;
  is_verified: boolean;
}

export interface LegalReferenceIndex {
  verification_scope: string;
  sources: LegalReferenceSource[];
}

export interface ConnectedCasesResponse {
  target_case_id: string;
  target_case_number: string;
  total_connected_cases: number;
  duplicate_filings_flagged: number;
  disclaimer: string;
  connected_cases: Array<{
    related_case_id: string;
    case_number: string;
    title: string;
    category: string;
    status: string;
    connection_reasons: string[];
    is_possible_duplicate: boolean;
    similarity_score: number;
    access_restricted: boolean;
    action_advisory: string;
  }>;
}

export const legalResearchService = {
  getReferenceIndex: async (): Promise<LegalReferenceIndex> => {
    return apiRequest<LegalReferenceIndex>('/legal-research/index');
  },

  verifyCitation: async (query: string): Promise<LegalSourceVerification> => {
    return apiRequest<LegalSourceVerification>(`/legal-research/verify?query=${encodeURIComponent(query)}`);
  },

  getCaseSources: async (caseId: string) => {
    return apiRequest<any[]>(`/legal-research/sources/${caseId}`);
  },

  getGlossary: async (lang: string = 'en') => {
    return apiRequest<{
      language: string;
      glossary: Record<string, string>;
      legal_aid_resources: Array<{ name: string; url: string; description: string }>;
      disclaimer: string;
    }>(`/legal-research/glossary?lang=${lang}`);
  },

  getConnectedCases: async (caseId: string): Promise<ConnectedCasesResponse> => {
    return apiRequest<ConnectedCasesResponse>(`/related-cases/${caseId}`);
  },
};
