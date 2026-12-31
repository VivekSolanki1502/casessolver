import { apiRequest } from './api';
import { User } from '../types';

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export const authService = {
  login: async (email: string, password: string): Promise<AuthResponse> => {
    return apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  register: async (userData: {
    email: string;
    password: string;
    full_name: string;
    role: string;
    phone?: string;
    bar_registration_number?: string;
  }): Promise<User> => {
    return apiRequest<User>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  },

  getCurrentUser: async (): Promise<User> => {
    return apiRequest<User>('/auth/me');
  },

  demoLogin: async (roleName: string): Promise<AuthResponse> => {
    return apiRequest<AuthResponse>(`/auth/demo-login/${roleName}`, {
      method: 'POST',
    });
  },
};
