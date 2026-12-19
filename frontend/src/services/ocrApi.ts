const API_BASE_URL = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:8000' : window.location.origin);

export interface ExtractedDateInfo {
  detected: boolean;
  raw_value?: string | null;
  normalized_date?: string | null;
  is_valid: boolean;
  validation_message: string;
}

export interface DateWarning {
  severity: 'warning' | 'critical';
  code: string;
  message: string;
}

export interface NutritionFacts {
  serving_size?: string | null;
  calories?: string | null;
  protein?: string | null;
  total_fat?: string | null;
  saturated_fat?: string | null;
  carbohydrates?: string | null;
  sugar?: string | null;
  fiber?: string | null;
  sodium?: string | null;
  raw_lines: string[];
}

export interface BarcodeInfo {
  detected: boolean;
  value?: string | null;
  format_hint?: string | null;
  checksum_valid?: boolean | null;
}

export interface OCRStatusResponse {
  ocr_configured: boolean;
  active_provider: string;
  status_message: string;
  demo_fallback_enabled: boolean;
  supported_formats: string[];
  max_image_size_mb: number;
}

export interface SmartLabelResponse {
  status: 'extracted' | 'partial' | 'poor_quality' | 'demo_mode';
  is_simulated: boolean;
  disclaimer?: string | null;
  poor_image_quality: boolean;
  quality_message?: string | null;
  framing_hint?: string | null;
  raw_ocr_text: string;
  product_name?: string | null;
  ingredients: string[];
  ingredients_raw?: string | null;
  allergens: string[];
  nutritional_info?: NutritionFacts | null;
  manufacturing_date: ExtractedDateInfo;
  expiry_date: ExtractedDateInfo;
  price?: string | null;
  barcode: BarcodeInfo;
  date_warnings: DateWarning[];
  highlights: string[];
  missing_fields: string[];
  spoken_summary: string;
  detected_language: string;
  provider_name: string;
  image_metadata?: Record<string, any> | null;
}

export async function fetchOCRStatus(): Promise<OCRStatusResponse> {
  const res = await fetch(`${API_BASE_URL}/api/v1/ocr/status`, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch OCR status (${res.status})`);
  }
  return res.json();
}

export async function readProductLabelImage(
  file: File,
  options?: {
    language?: string;
    source?: 'camera' | 'upload';
    demoScenario?: string;
  }
): Promise<SmartLabelResponse> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('language', options?.language || 'en-US');
  formData.append('source', options?.source || 'upload');
  if (options?.demoScenario) {
    formData.append('demo_scenario', options.demoScenario);
  }

  const res = await fetch(`${API_BASE_URL}/api/v1/ocr/read-label`, {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `OCR processing failed with status ${res.status}`);
  }

  return res.json();
}
