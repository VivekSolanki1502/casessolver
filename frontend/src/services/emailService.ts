import { apiRequest } from './api';
import { NotificationItem } from '../types';

export interface EmailSettings {
  provider: string;
  smtp_host?: string;
  smtp_port: number;
  smtp_user_masked?: string;
  is_password_set: boolean;
  from_email: string;
  from_name: string;
  status: string;
}

export const emailService = {
  getNotifications: async (caseId?: string): Promise<NotificationItem[]> => {
    const query = caseId ? `?case_id=${caseId}` : '';
    return apiRequest<NotificationItem[]>(`/notifications${query}`);
  },

  getEmailSettings: async (): Promise<EmailSettings> => {
    return apiRequest<EmailSettings>('/notifications/settings');
  },

  sendTestEmail: async (recipientEmail: string, subject?: string) => {
    return apiRequest<{ message: string; notification_id: string; delivery_status: string; recipient: string; error_message?: string }>(
      '/notifications/send-test',
      {
        method: 'POST',
        body: JSON.stringify({ recipient_email: recipientEmail, subject }),
      }
    );
  },
};
