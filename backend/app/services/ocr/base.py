from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Optional

class OCRAdapterError(Exception):
    """Raised when an OCR provider fails or cannot process an image."""
    def __init__(self, message: str, status_code: int = 503):
        super().__init__(message)
        self.message = message
        self.status_code = status_code

@dataclass
class OCRExtractionResult:
    raw_text: str
    provider_name: str
    is_simulated: bool
    poor_quality: bool = False
    quality_message: Optional[str] = None
    status_message: str = ""
    framing_hint: Optional[str] = None

class OCRProviderAdapter(ABC):
    """Abstract adapter for OCR engines (Tesseract, OCR.space, Cloud Vision, etc.)."""

    @abstractmethod
    def is_available(self) -> bool:
        """Return True when a live OCR engine or API credential is configured."""

    @abstractmethod
    def get_active_provider_name(self) -> str:
        """Return active provider identifier."""

    @abstractmethod
    def get_status_message(self) -> str:
        """Return human-readable readiness status."""

    @abstractmethod
    async def extract_text(
        self,
        image_bytes: bytes,
        content_type: str,
        filename: str = "label.jpg",
        demo_scenario: Optional[str] = None,
    ) -> OCRExtractionResult:
        """Extract raw text from a product label image."""
