import type { ApiResponse } from '@/types';
import { useAuthStore } from '@/stores/auth-store';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string = API_BASE) {
    this.baseUrl = baseUrl;
  }

  private getAuthHeaders(): Record<string, string> {
    const state = useAuthStore.getState();
    const headers: Record<string, string> = {};
    if (state.token) {
      headers['Authorization'] = `Bearer ${state.token}`;
    }
    if (state.activeWorkspaceId) {
      headers['X-Workspace-Id'] = state.activeWorkspaceId;
    }
    return headers;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
    try {
      const url = `${this.baseUrl}${endpoint}`;
      const response = await fetch(url, {
        headers: { 
          'Content-Type': 'application/json', 
          ...this.getAuthHeaders(),
          ...(options.headers as Record<string, string>)
        },
        ...options,
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
        return { data: null, error: error.detail || 'Request failed', status: response.status };
      }
      const data = await response.json();
      return { data, error: null, status: response.status };
    } catch (err) {
      return { data: null, error: err instanceof Error ? err.message : 'Network error', status: 0 };
    }
  }

  async get<T>(endpoint: string) { return this.request<T>(endpoint); }
  async post<T>(endpoint: string, body?: unknown) {
    return this.request<T>(endpoint, { method: 'POST', body: body ? JSON.stringify(body) : undefined });
  }
  async put<T>(endpoint: string, body?: unknown) {
    return this.request<T>(endpoint, { method: 'PUT', body: body ? JSON.stringify(body) : undefined });
  }
  async patch<T>(endpoint: string, body?: unknown) {
    return this.request<T>(endpoint, { method: 'PATCH', body: body ? JSON.stringify(body) : undefined });
  }
  async delete<T>(endpoint: string) { return this.request<T>(endpoint, { method: 'DELETE' }); }

  // Special method for file uploads
  async upload<T>(endpoint: string, formData: FormData): Promise<ApiResponse<T>> {
    try {
      const url = `${this.baseUrl}${endpoint}`;
      const response = await fetch(url, { 
        method: 'POST', 
        body: formData,
        headers: {
          ...this.getAuthHeaders()
        }
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Upload failed' }));
        return { data: null, error: error.detail || 'Upload failed', status: response.status };
      }
      const data = await response.json();
      return { data, error: null, status: response.status };
    } catch (err) {
      return { data: null, error: err instanceof Error ? err.message : 'Network error', status: 0 };
    }
  }

  // Special method for downloading files
  async download(endpoint: string, method: string = 'POST', body?: unknown): Promise<{ blob: Blob | null; error: string | null }> {
    try {
      const url = `${this.baseUrl}${endpoint}`;
      const options: RequestInit = { 
        method: method,
        headers: {
          ...this.getAuthHeaders()
        }
      };
      
      if (body) {
        options.body = JSON.stringify(body);
        options.headers = {
          ...options.headers,
          'Content-Type': 'application/json'
        };
      }
      
      const response = await fetch(url, options);
      if (!response.ok) {
        return { blob: null, error: 'Download failed' };
      }
      const blob = await response.blob();
      return { blob, error: null };
    } catch (err) {
      return { blob: null, error: err instanceof Error ? err.message : 'Network error' };
    }
  }
}

export const api = new ApiClient();
