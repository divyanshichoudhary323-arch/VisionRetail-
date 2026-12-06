from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime

class ProductDetail(BaseModel):
    id: int
    product_name: str
    category: Optional[str] = None
    description: Optional[str] = None
    source_type: str
    is_simulated: bool = False
    ingredients: List[str] = []
    allergens: List[str] = []
    nutritional_info: Optional[Dict[str, Any]] = None
    price: Optional[str] = None
    expiry_date: Optional[str] = None
    manufacturing_date: Optional[str] = None
    barcode: Optional[str] = None
    confidence: Optional[float] = None
    created_at: Optional[datetime] = None

class ProductSearchResponse(BaseModel):
    query: str
    search_mode: str = "text"  # text | voice
    total: int
    results: List[ProductDetail] = []
    source_note: str
    empty_message: Optional[str] = None

class CompareProductsRequest(BaseModel):
    product_a_id: int = Field(..., gt=0)
    product_b_id: int = Field(..., gt=0)
    language: str = "en-US"

class NutrientComparisonRow(BaseModel):
    nutrient: str
    value_a: Optional[str] = None
    value_b: Optional[str] = None
    normalized_a: Optional[str] = None
    normalized_b: Optional[str] = None
    unit: Optional[str] = None
    difference_note: str
    comparable: bool

class NutritionalComparison(BaseModel):
    compatible: bool
    normalized: bool = False
    comparison_basis: str
    serving_size_a: Optional[str] = None
    serving_size_b: Optional[str] = None
    incompatibility_reason: Optional[str] = None
    rows: List[NutrientComparisonRow] = []

class IngredientComparison(BaseModel):
    has_data_a: bool
    has_data_b: bool
    shared_ingredients: List[str] = []
    unique_to_a: List[str] = []
    unique_to_b: List[str] = []
    allergens_a: List[str] = []
    allergens_b: List[str] = []
    missing_note: Optional[str] = None

class PriceComparison(BaseModel):
    comparable: bool
    price_a: Optional[str] = None
    price_b: Optional[str] = None
    cheaper_product: Optional[str] = None
    difference_text: Optional[str] = None
    reason: str

class ProductComparisonResponse(BaseModel):
    product_a: ProductDetail
    product_b: ProductDetail
    nutritional_comparison: NutritionalComparison
    ingredient_comparison: IngredientComparison
    price_comparison: PriceComparison
    missing_data_notes: List[str] = []
    spoken_summary: str
    detected_language: str = "en-US"
