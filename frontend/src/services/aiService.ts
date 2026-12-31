import { apiRequest } from './api';
import { JudicialBrief, EvidenceGraphData, JudicialOrder } from '../types';

export interface ReadinessResponse {
  case_id: string;
  case_number: string;
  readiness_score: number;
  procedural_status: string;
  total_checks: number;
  passed_checks: number;
  disclaimer: string;
  checklist: Array<{
    id: string;
    title: string;
    category: string;
    status: 'passed' | 'warning' | 'failed';
    importance: string;
    reason: string;
    action_required?: string;
  }>;
}

export const aiService = {
  getJudicialBrief: async (caseId: string): Promise<JudicialBrief> => {
    return apiRequest<JudicialBrief>(`/judicial-briefs/${caseId}`);
  },

  regenerateBrief: async (caseId: string): Promise<{ message: string; report_id: string }> => {
    return apiRequest<{ message: string; report_id: string }>(`/judicial-briefs/${caseId}/regenerate`, {
      method: 'POST',
    });
  },

  reviewBrief: async (
    caseId: string,
    payload: {
      decision: 'accept' | 'modify' | 'reject';
      notes?: string;
      reviewed_case: boolean;
      reviewed_evidence: boolean;
      reviewed_both_arguments: boolean;
      reviewed_legal_sources: boolean;
    },
  ): Promise<{ id: string; report_id: string; case_id: string; decision: string; created_at: string }> => {
    return apiRequest(`/judicial-briefs/${caseId}/review`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getEvidenceGraph: async (caseId: string): Promise<EvidenceGraphData> => {
    return apiRequest<EvidenceGraphData>(`/evidence-graph/${caseId}`);
  },

  getReadiness: async (caseId: string): Promise<ReadinessResponse> => {
    return apiRequest<ReadinessResponse>(`/readiness/${caseId}`);
  },

  getJudicialOrders: async (caseId: string): Promise<JudicialOrder[]> => {
    return apiRequest<JudicialOrder[]>(`/judicial-orders/case/${caseId}`);
  },

  createJudicialOrder: async (payload: {
    case_id: string;
    order_type: string;
    order_title: string;
    order_body: string;
    private_judge_notes?: string;
    sign_and_record?: boolean;
  }): Promise<JudicialOrder> => {
    return apiRequest<JudicialOrder>('/judicial-orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
