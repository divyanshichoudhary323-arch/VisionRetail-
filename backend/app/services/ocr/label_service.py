from datetime import date
from typing import Optional

from backend.app.core.config import settings
from backend.app.schemas.ocr import OCRStatusResponse, SmartLabelResponse
from backend.app.services.ocr.label_parser import parse_label_text
from backend.app.services.ocr.ocr_adapter import ModularOCRAdapter
from backend.app.services.vision.image_validator import ALLOWED_MIME_TYPES

class SmartLabelService:
    """
    Coordinates OCR text extraction, strict non-guessing structured label parsing,
    date validation warnings, and accessible spoken summaries.
    """

    def __init__(self):
        self.ocr_adapter = ModularOCRAdapter()

    def get_status(self) -> OCRStatusResponse:
        return OCRStatusResponse(
            ocr_configured=self.ocr_adapter.is_available(),
            active_provider=self.ocr_adapter.get_active_provider_name(),
            status_message=self.ocr_adapter.get_status_message(),
            demo_fallback_enabled=settings.AI_MOCK_FALLBACK,
            supported_formats=sorted(list(set(ALLOWED_MIME_TYPES.values()))),
            max_image_size_mb=settings.MAX_IMAGE_SIZE_MB,
        )

    def parse_raw_text(
        self,
        raw_text: str,
        language: str = "en-US",
        is_simulated: bool = False,
        provider_name: str = "direct_text_parser",
        poor_quality: bool = False,
        quality_message: Optional[str] = None,
        image_metadata: Optional[dict] = None,
        reference_date: Optional[date] = None,
    ) -> SmartLabelResponse:
        is_hindi = "hi" in language.lower()
        clean_text = raw_text or ""
        is_poor = poor_quality or len(clean_text.strip()) < 12

        if is_poor and not quality_message:
            quality_message = "Image quality appears too poor or blurry to extract reliable label text. Please scan again."

        parsed = parse_label_text(clean_text, reference_date=reference_date)
        missing = parsed["missing_fields"]

        if is_poor:
            status_val = "poor_quality"
        elif is_simulated:
            status_val = "demo_mode"
        elif len(missing) > 0:
            status_val = "partial"
        else:
            status_val = "extracted"

        disclaimer = None
        if is_simulated:
            disclaimer = (
                "Simulated Demo OCR Mode: No live OCR engine (Tesseract) or cloud OCR_API_KEY configured. "
                "The raw text below is a sample placeholder parsed by the real label parser."
            )

        spoken = self._build_spoken_summary(
            status=status_val,
            is_simulated=is_simulated,
            is_hindi=is_hindi,
            parsed=parsed,
            quality_message=quality_message,
        )

        return SmartLabelResponse(
            status=status_val,
            is_simulated=is_simulated,
            disclaimer=disclaimer,
            poor_image_quality=is_poor,
            quality_message=quality_message,
            raw_ocr_text=clean_text,
            product_name=parsed["product_name"],
            ingredients=parsed["ingredients"],
            ingredients_raw=parsed["ingredients_raw"],
            allergens=parsed["allergens"],
            nutritional_info=parsed["nutritional_info"],
            manufacturing_date=parsed["manufacturing_date"],
            expiry_date=parsed["expiry_date"],
            price=parsed["price"],
            barcode=parsed["barcode"],
            date_warnings=parsed["date_warnings"],
            highlights=parsed["highlights"],
            missing_fields=missing,
            spoken_summary=spoken,
            detected_language="hi-IN" if is_hindi else "en-US",
            provider_name=provider_name,
            image_metadata=image_metadata,
        )

    async def read_label_image(
        self,
        image_bytes: bytes,
        content_type: str,
        detected_format: str,
        filename: str = "label.jpg",
        source: str = "upload",
        language: str = "en-US",
        demo_scenario: Optional[str] = None,
    ) -> SmartLabelResponse:
        ocr_res = await self.ocr_adapter.extract_text(
            image_bytes=image_bytes,
            content_type=content_type,
            filename=filename,
            demo_scenario=demo_scenario,
        )

        metadata = {
            "filename": filename,
            "content_type": content_type,
            "detected_format": detected_format,
            "size_bytes": len(image_bytes),
            "source": source,
        }

        return self.parse_raw_text(
            raw_text=ocr_res.raw_text,
            language=language,
            is_simulated=ocr_res.is_simulated,
            provider_name=ocr_res.provider_name,
            poor_quality=ocr_res.poor_quality,
            quality_message=ocr_res.quality_message,
            image_metadata=metadata,
        )

    def _build_spoken_summary(
        self,
        status: str,
        is_simulated: bool,
        is_hindi: bool,
        parsed: dict,
        quality_message: Optional[str],
    ) -> str:
        prefix_en = "Demo OCR mode. " if is_simulated else ""
        prefix_hi = "डेमो ओसीआर मोड। " if is_simulated else ""

        if status == "poor_quality":
            if is_hindi:
                return f"{prefix_hi}छवि की गुणवत्ता स्पष्ट नहीं है। कृपया बेहतर रोशनी में लेबल को फिर से स्कैन करें।"
            return f"{prefix_en}{quality_message or 'Poor image quality detected. Please scan the label again.'}"

        parts_en = []
        parts_hi = []

        if parsed["product_name"]:
            parts_en.append(f"Product: {parsed['product_name']}.")
            parts_hi.append(f"उत्पाद: {parsed['product_name']}।")
        else:
            parts_en.append("Product name not detected.")
            parts_hi.append("उत्पाद का नाम नहीं मिला।")

        for w in parsed["date_warnings"]:
            parts_en.append(w.message)
            parts_hi.append(w.message)

        exp = parsed["expiry_date"]
        if exp.detected and exp.is_valid and not parsed["date_warnings"]:
            parts_en.append(f"Expiry date: {exp.normalized_date}.")
            parts_hi.append(f"समाप्ति तिथि: {exp.normalized_date}।")
        elif not exp.detected:
            parts_en.append("Expiry date not detected.")
            parts_hi.append("समाप्ति तिथि नहीं मिली।")

        if parsed["price"]:
            parts_en.append(f"Price: {parsed['price']}.")
            parts_hi.append(f"कीमत: {parsed['price']}।")

        if parsed["allergens"]:
            allergen_str = ", ".join(parsed["allergens"])
            parts_en.append(f"Allergen alert: contains {allergen_str}.")
            parts_hi.append(f"एलर्जी चेतावनी: {allergen_str} शामिल है।")

        if parsed["ingredients"]:
            ing_preview = ", ".join(parsed["ingredients"][:6])
            parts_en.append(f"Ingredients: {ing_preview}.")
            parts_hi.append(f"सामग्री: {ing_preview}।")
        else:
            parts_en.append("Ingredients not detected.")
            parts_hi.append("सामग्री नहीं मिली।")

        if is_hindi:
            return prefix_hi + " ".join(parts_hi)
        return prefix_en + " ".join(parts_en)

smart_label_service = SmartLabelService()
