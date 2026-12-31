import { apiRequest } from './api';
import { EvidenceItem, DocumentItem } from '../types';

export const evidenceService = {
  getCaseEvidence: async (caseId: string, partyType?: string): Promise<EvidenceItem[]> => {
    const query = partyType ? `?party_type=${partyType}` : '';
    return apiRequest<EvidenceItem[]>(`/evidence/case/${caseId}${query}`);
  },

  submitEvidence: async (payload: {
    case_id: string;
    document_id?: string;
    party_type: 'plaintiff' | 'defendant';
    title: string;
    description?: string;
    category: string;
    status: string;
    evidence_tag?: string;
  }): Promise<EvidenceItem> => {
    return apiRequest<EvidenceItem>('/evidence', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  uploadDocument: async (caseId: string, file: File, title?: string): Promise<DocumentItem> => {
    const formData = new FormData();
    formData.append('case_id', caseId);
    formData.append('file', file);
    if (title) formData.append('title', title);

    return apiRequest<DocumentItem>('/documents/upload', {
      method: 'POST',
      body: formData,
    });
  },

  verifyEvidence: async (evidenceId: string, action: 'admit' | 'reject', notes?: string) => {
    return apiRequest<{ message: string; evidence_id: string; status: string }>('/evidence/verify', {
      method: 'POST',
      body: JSON.stringify({ evidence_id: evidenceId, action, notes }),
    });
  },
};
