const API_BASE_URL = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:8000' : window.location.origin);

export interface BoundingBox {
  label: string;
  confidence: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface ProviderInfo {
  yolo_configured: boolean;
  yolo_status: string;
  vlm_configured: boolean;
  vlm_status: string;
  active_provider: string;
}

export interface ImageMetadata {
  filename: string;
  content_type: string;
  detected_format: string;
  size_bytes: number;
  source: string;
}

export interface RecognitionStatusResponse {
  yolo_configured: boolean;
  yolo_status: string;
  vlm_configured: boolean;
  vlm_status: string;
  demo_fallback_enabled: boolean;
  supported_formats: string[];
  max_image_size_mb: number;
  confidence_threshold: number;
}

export interface ProductRecognitionResponse {
  status: 'detected' | 'low_confidence' | 'unsupported_product' | 'demo_mode';
  is_simulated: boolean;
  disclaimer?: string | null;
  product_name?: string | null;
  category?: string | null;
  confidence?: number | null;
  low_confidence_warning: boolean;
  description: string;
  spoken_announcement: string;
  detected_language: string;
  bounding_boxes: BoundingBox[];
  provider_info: ProviderInfo;
  image_metadata: ImageMetadata;
}

export async function fetchRecognitionStatus(): Promise<RecognitionStatusResponse> {
  const res = await fetch(`${API_BASE_URL}/api/v1/recognition/status`, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch recognition status (${res.status})`);
  }
  return res.json();
}

export async function analyzeProductImage(
  file: File,
  options?: {
    language?: string;
    source?: 'camera' | 'upload';
    demoScenario?: string;
  }
): Promise<ProductRecognitionResponse> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('language', options?.language || 'en-US');
  formData.append('source', options?.source || 'upload');
  if (options?.demoScenario) {
    formData.append('demo_scenario', options.demoScenario);
  }

  const res = await fetch(`${API_BASE_URL}/api/v1/recognition/analyze`, {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Product recognition failed with status ${res.status}`);
  }

  return res.json();
}
