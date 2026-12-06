const API_BASE_URL = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:8000' : window.location.origin);

export interface ProductDetail {
  id: number;
  product_name: string;
  category?: string | null;
  description?: string | null;
  source_type: string;
  is_simulated: boolean;
  ingredients: string[];
  allergens: string[];
  nutritional_info?: Record<string, string | null> | null;
  price?: string | null;
  expiry_date?: string | null;
  manufacturing_date?: string | null;
  barcode?: string | null;
  confidence?: number | null;
  created_at?: string | null;
}

export interface ProductSearchResponse {
  query: string;
  search_mode: 'text' | 'voice';
  total: number;
  results: ProductDetail[];
  source_note: string;
  empty_message?: string | null;
}

export interface NutrientComparisonRow {
  nutrient: string;
  value_a?: string | null;
  value_b?: string | null;
  normalized_a?: string | null;
  normalized_b?: string | null;
  unit?: string | null;
  difference_note: string;
  comparable: boolean;
}

export interface NutritionalComparison {
  compatible: boolean;
  normalized: boolean;
  comparison_basis: string;
  serving_size_a?: string | null;
  serving_size_b?: string | null;
  incompatibility_reason?: string | null;
  rows: NutrientComparisonRow[];
}

export interface IngredientComparison {
  has_data_a: boolean;
  has_data_b: boolean;
  shared_ingredients: string[];
  unique_to_a: string[];
  unique_to_b: string[];
  allergens_a: string[];
  allergens_b: string[];
  missing_note?: string | null;
}

export interface PriceComparison {
  comparable: boolean;
  price_a?: string | null;
  price_b?: string | null;
  cheaper_product?: string | null;
  difference_text?: string | null;
  reason: string;
}

export interface ProductComparisonResponse {
  product_a: ProductDetail;
  product_b: ProductDetail;
  nutritional_comparison: NutritionalComparison;
  ingredient_comparison: IngredientComparison;
  price_comparison: PriceComparison;
  missing_data_notes: string[];
  spoken_summary: string;
  detected_language: string;
}

export async function searchProductsApi(
  query: string = '',
  mode: 'text' | 'voice' = 'text',
  category?: string
): Promise<ProductSearchResponse> {
  const params = new URLSearchParams();
  params.set('q', query);
  params.set('mode', mode);
  if (category && category !== 'all') {
    params.set('category', category);
  }

  const res = await fetch(`${API_BASE_URL}/api/v1/products/search?${params.toString()}`, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Product search failed (${res.status})`);
  }
  return res.json();
}

export async function getProductDetailApi(productId: number): Promise<ProductDetail> {
  const res = await fetch(`${API_BASE_URL}/api/v1/products/${productId}`, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Failed to load product details (${res.status})`);
  }
  return res.json();
}

export async function compareProductsApi(
  productAId: number,
  productBId: number,
  language: string = 'en-US'
): Promise<ProductComparisonResponse> {
  const res = await fetch(`${API_BASE_URL}/api/v1/products/compare`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      product_a_id: productAId,
      product_b_id: productBId,
      language,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Product comparison failed (${res.status})`);
  }
  return res.json();
}
