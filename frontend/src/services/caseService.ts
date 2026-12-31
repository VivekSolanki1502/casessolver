import { apiRequest } from './api';
import { Case, ProceduralStatus } from '../types';

export interface CreateCasePayload {
  title: string;
  category: string;
  description?: string;
  relief_sought?: string;
  initial_allegations?: string;
  court_name?: string;
  jurisdiction?: string;
  defendant_name: string;
  defendant_email: string;
  defendant_phone?: string;
  defendant_address?: string;
  lawyer_email?: string;
  lawyer_bar_id?: string;
}

export const caseService = {
  getCases: async (params?: { search?: string; category?: string; status?: string }): Promise<Case[]> => {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.category) query.append('category', params.category);
    if (params?.status) query.append('status', params.status);
    const queryString = query.toString() ? `?${query.toString()}` : '';
    return apiRequest<Case[]>(`/cases${queryString}`);
  },

  getCaseById: async (id: string): Promise<Case> => {
    return apiRequest<Case>(`/cases/${id}`);
  },

  createCase: async (payload: CreateCasePayload): Promise<Case> => {
    return apiRequest<Case>('/cases', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateStatus: async (caseId: string, status: ProceduralStatus): Promise<Case> => {
    return apiRequest<Case>(`/cases/${caseId}/status?new_status=${encodeURIComponent(status)}`, {
      method: 'PATCH',
    });
  },
};
