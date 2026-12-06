const API_BASE_URL = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:8000' : window.location.origin);

export interface RecentActivityItem {
  id: string;
  product_name: string;
  category: string;
  timestamp: string;
  expiry_date?: string;
  allergens: string[];
  price?: string;
  confidence?: number;
  status: 'verified' | 'warning' | 'low_confidence';
}

export interface SystemStatus {
  ai_vision: string;
  ocr_engine: string;
  voice_assistant: string;
  database: string;
}

export interface DashboardSummary {
  user_name: string;
  role: 'user' | 'guest' | 'admin';
  email: string;
  total_scans: number;
  saved_favorites: number;
  dietary_alerts_active: number;
  system_status: SystemStatus;
  recent_activities: RecentActivityItem[];
}

export async function fetchDashboardSummary(token: string): Promise<DashboardSummary> {
  const res = await fetch(`${API_BASE_URL}/api/v1/dashboard/summary`, {
    headers: {
      'Accept': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    throw new Error(`Failed to load dashboard data: ${res.status}`);
  }

  return res.json();
}
