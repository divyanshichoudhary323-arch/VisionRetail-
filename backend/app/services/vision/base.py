from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import List, Optional
from backend.app.schemas.recognition import BoundingBox

class VisionAdapterError(Exception):
    """Raised when an AI vision adapter fails or cannot process an image."""
    def __init__(self, message: str, status_code: int = 503):
        super().__init__(message)
        self.message = message
        self.status_code = status_code

@dataclass
class DetectionResult:
    available: bool
    provider_name: str
    is_simulated: bool
    boxes: List[BoundingBox] = field(default_factory=list)
    top_label: Optional[str] = None
    top_confidence: Optional[float] = None
    status_message: str = ""

@dataclass
class VLMUnderstandingResult:
    available: bool
    provider_name: str
    is_simulated: bool
    product_name: Optional[str] = None
    category: Optional[str] = None
    confidence: Optional[float] = None
    description: str = ""
    is_supported_product: bool = True
    status_message: str = ""

class ProductDetectorAdapter(ABC):
    """Abstract adapter for object/product detection models (e.g., trained retail YOLO)."""

    @abstractmethod
    def is_available(self) -> bool:
        """Return True only when trained retail product weights and runtime are ready."""

    @abstractmethod
    def get_status_message(self) -> str:
        """Human-readable adapter status."""

    @abstractmethod
    def detect(self, image_bytes: bytes, content_type: str) -> DetectionResult:
        """Run product bounding-box detection on the image bytes."""

class VisionLanguageAdapter(ABC):
    """Abstract adapter for Vision Language Models (VLM) for image understanding."""

    @abstractmethod
    def is_available(self) -> bool:
        """Return True when live VLM credentials/service are configured."""

    @abstractmethod
    def get_status_message(self) -> str:
        """Human-readable adapter status."""

    @abstractmethod
    async def understand_product(
        self,
        image_bytes: bytes,
        content_type: str,
        filename: str = "capture.jpg",
        language: str = "en-US",
        yolo_hint: Optional[DetectionResult] = None,
        demo_scenario: Optional[str] = None,
    ) -> VLMUnderstandingResult:
        """Analyze image and return product name, category, confidence, and description."""
