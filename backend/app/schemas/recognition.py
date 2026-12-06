from pydantic import BaseModel, Field
from typing import List, Optional

class BoundingBox(BaseModel):
    label: str
    confidence: float
    x1: float
    y1: float
    x2: float
    y2: float

class ProviderInfo(BaseModel):
    yolo_configured: bool
    yolo_status: str
    vlm_configured: bool
    vlm_status: str
    active_provider: str

class ImageMetadata(BaseModel):
    filename: str
    content_type: str
    detected_format: str
    size_bytes: int
    source: str

class RecognitionStatusResponse(BaseModel):
    yolo_configured: bool
    yolo_status: str
    vlm_configured: bool
    vlm_status: str
    demo_fallback_enabled: bool
    supported_formats: List[str]
    max_image_size_mb: int
    confidence_threshold: float

class ProductRecognitionResponse(BaseModel):
    status: str = Field(..., description="detected | low_confidence | unsupported_product | demo_mode")
    is_simulated: bool = Field(..., description="True when demo/placeholder mode produced the result")
    disclaimer: Optional[str] = None
    product_name: Optional[str] = None
    category: Optional[str] = None
    confidence: Optional[float] = Field(None, ge=0.0, le=1.0)
    low_confidence_warning: bool = False
    description: str
    spoken_announcement: str
    detected_language: str = "en-US"
    bounding_boxes: List[BoundingBox] = []
    provider_info: ProviderInfo
    image_metadata: ImageMetadata
