from pydantic import BaseModel, Field
from typing import List, Optional, Dict

class ExtractedDateInfo(BaseModel):
    detected: bool = False
    raw_value: Optional[str] = None
    normalized_date: Optional[str] = None  # YYYY-MM-DD when validated
    is_valid: bool = False
    validation_message: str = "Not detected"

class DateWarning(BaseModel):
    severity: str = Field(..., description="warning | critical")
    code: str = Field(..., description="expired | expiring_soon | invalid_date_order")
    message: str

class NutritionFacts(BaseModel):
    serving_size: Optional[str] = None
    calories: Optional[str] = None
    protein: Optional[str] = None
    total_fat: Optional[str] = None
    saturated_fat: Optional[str] = None
    carbohydrates: Optional[str] = None
    sugar: Optional[str] = None
    fiber: Optional[str] = None
    sodium: Optional[str] = None
    raw_lines: List[str] = []

class BarcodeInfo(BaseModel):
    detected: bool = False
    value: Optional[str] = None
    format_hint: Optional[str] = None
    checksum_valid: Optional[bool] = None

class OCRStatusResponse(BaseModel):
    ocr_configured: bool
    active_provider: str
    status_message: str
    demo_fallback_enabled: bool
    supported_formats: List[str]
    max_image_size_mb: int

class ParseTextRequest(BaseModel):
    raw_text: str = Field(..., description="Raw OCR text to parse strictly without guessing")
    language: str = "en-US"

class SmartLabelResponse(BaseModel):
    status: str = Field(..., description="extracted | partial | poor_quality | demo_mode")
    is_simulated: bool
    disclaimer: Optional[str] = None
    poor_image_quality: bool = False
    quality_message: Optional[str] = None
    framing_hint: Optional[str] = None

    # Preserved raw OCR text verbatim
    raw_ocr_text: str

    # Structured fields (None / empty when not detected - never guessed)
    product_name: Optional[str] = None
    ingredients: List[str] = []
    ingredients_raw: Optional[str] = None
    allergens: List[str] = []
    nutritional_info: Optional[NutritionFacts] = None
    manufacturing_date: ExtractedDateInfo
    expiry_date: ExtractedDateInfo
    price: Optional[str] = None
    barcode: BarcodeInfo

    # Warnings (shown ONLY when dates are successfully detected & validated)
    date_warnings: List[DateWarning] = []
    highlights: List[str] = []
    missing_fields: List[str] = []

    spoken_summary: str
    detected_language: str = "en-US"
    provider_name: str
    image_metadata: Optional[Dict[str, object]] = None
