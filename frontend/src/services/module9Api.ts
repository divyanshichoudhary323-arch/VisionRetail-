const API_BASE_URL = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:8000' : window.location.origin);

async function request<T>(path: string, token: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}/api/v1${path}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      Authorization: `Bearer ${token}`,
      ...init.headers,
    },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.detail || `Request failed (${response.status})`);
  }
  return response.json();
}

export interface HistoryItem {
  id: number; user_id: number; scan_type: string; product_name: string;
  category?: string | null; summary?: string | null; details: Record<string, unknown>;
  is_simulated: boolean; scanned_at: string;
}
export interface HistoryList { total: number; save_scan_history_enabled: boolean; items: HistoryItem[] }
export interface UserSettings {
  user_id: number; email: string; full_name: string; role: string; language: string;
  voice_name?: string | null; speech_speed: number; auto_speak: boolean;
  high_contrast_focus: boolean; reduced_motion: boolean; large_text: boolean;
  save_scan_history: boolean; share_anonymous_diagnostics: boolean;
  dietary_allergens: string[]; updated_at?: string | null;
}
export interface AdminStats {
  total_users: number; registered_users: number; guest_users: number; admin_users: number;
  active_users: number; total_scan_history: number; total_catalog_products: number;
  open_error_reports: number; total_error_reports: number; pending_feedback: number; total_feedback: number;
}
export interface AdminUser { id: number; email: string; full_name: string; role: string; is_active: boolean; created_at?: string | null }
export interface SupportItem { id: number; module?: string; severity?: string; message: string; status: string; created_at: string; user_email?: string | null; category?: string; subject?: string; rating?: number | null; admin_notes?: string | null }

export const getHistory = (token: string) => request<HistoryList>('/history/', token);
export const getHistoryItem = (token: string, id: number) => request<HistoryItem>(`/history/${id}`, token);
export const deleteHistoryItem = (token: string, id: number) => request<{ message: string }>(`/history/${id}`, token, { method: 'DELETE' });
export const clearHistory = (token: string) => request<{ message: string }>('/history/', token, { method: 'DELETE' });
export const saveHistoryItem = (token: string, payload: { scan_type: string; product_name: string; category?: string; summary?: string; details?: Record<string, unknown>; is_simulated?: boolean }) => request<{ saved: boolean; reason?: string; item?: HistoryItem }>('/history/', token, { method: 'POST', body: JSON.stringify(payload) });
export const getSettings = (token: string) => request<UserSettings>('/settings/', token);
export const updateSettings = (token: string, payload: Partial<UserSettings>) => request<UserSettings>('/settings/', token, { method: 'PUT', body: JSON.stringify(payload) });
export const submitFeedback = (token: string, payload: { category: string; subject: string; message: string; rating?: number }) => request<SupportItem>('/support/feedback', token, { method: 'POST', body: JSON.stringify(payload) });
export const submitErrorReport = (token: string, payload: { module: string; severity: string; message: string }) => request<SupportItem>('/support/error-report', token, { method: 'POST', body: JSON.stringify(payload) });
export const getAdminStats = (token: string) => request<AdminStats>('/admin/stats', token);
export const getAdminUsers = (token: string) => request<AdminUser[]>('/admin/users', token);
export const getAdminErrors = (token: string) => request<SupportItem[]>('/admin/errors', token);
export const getAdminFeedback = (token: string) => request<SupportItem[]>('/admin/feedback', token);
export const updateAdminUser = (token: string, id: number, payload: Partial<Pick<AdminUser, 'role' | 'is_active'>>) => request<AdminUser>(`/admin/users/${id}`, token, { method: 'PATCH', body: JSON.stringify(payload) });
export const updateAdminError = (token: string, id: number, status: string) => request<SupportItem>(`/admin/errors/${id}`, token, { method: 'PATCH', body: JSON.stringify({ status }) });
export const updateAdminFeedback = (token: string, id: number, status: string, admin_notes?: string) => request<SupportItem>(`/admin/feedback/${id}`, token, { method: 'PATCH', body: JSON.stringify({ status, admin_notes }) });
