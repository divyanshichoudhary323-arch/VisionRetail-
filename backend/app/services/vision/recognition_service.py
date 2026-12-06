from typing import Optional
from backend.app.core.config import settings
from backend.app.schemas.recognition import (
    ProductRecognitionResponse,
    RecognitionStatusResponse,
    ProviderInfo,
    ImageMetadata,
)
from backend.app.services.vision.yolo_adapter import YOLOProductDetectorAdapter
from backend.app.services.vision.vlm_adapter import ModularVLMAdapter
from backend.app.services.vision.image_validator import ALLOWED_MIME_TYPES

class ProductRecognitionService:
    """
    Coordinates product detection (trained YOLO) and image understanding (VLM).
    Guarantees that missing weights or API keys fall back to clearly labeled
    demo/placeholder behavior rather than faking genuine AI detection.
    """

    def __init__(self):
        self.yolo_adapter = YOLOProductDetectorAdapter()
        self.vlm_adapter = ModularVLMAdapter()

    def get_status(self) -> RecognitionStatusResponse:
        return RecognitionStatusResponse(
            yolo_configured=self.yolo_adapter.is_available(),
            yolo_status=self.yolo_adapter.get_status_message(),
            vlm_configured=self.vlm_adapter.is_available(),
            vlm_status=self.vlm_adapter.get_status_message(),
            demo_fallback_enabled=settings.AI_MOCK_FALLBACK,
            supported_formats=sorted(list(set(ALLOWED_MIME_TYPES.values()))),
            max_image_size_mb=settings.MAX_IMAGE_SIZE_MB,
            confidence_threshold=settings.VISION_CONFIDENCE_THRESHOLD,
        )

    async def recognize_product(
        self,
        image_bytes: bytes,
        content_type: str,
        detected_format: str,
        filename: str = "capture.jpg",
        source: str = "upload",
        language: str = "en-US",
        demo_scenario: Optional[str] = None,
    ) -> ProductRecognitionResponse:
        is_hindi = "hi" in language.lower()

        # Step 1: Run trained YOLO product detector if available
        yolo_result = self.yolo_adapter.detect(image_bytes, content_type)

        # Step 2: Run VLM understanding (live or clearly labeled demo placeholder)
        vlm_result = await self.vlm_adapter.understand_product(
            image_bytes=image_bytes,
            content_type=content_type,
            filename=filename,
            language=language,
            yolo_hint=yolo_result,
            demo_scenario=demo_scenario,
        )

        confidence = vlm_result.confidence
        threshold = settings.VISION_CONFIDENCE_THRESHOLD
        low_conf_warning = confidence is not None and confidence < threshold
        is_simulated = vlm_result.is_simulated

        if not vlm_result.is_supported_product or not vlm_result.product_name:
            final_status = "unsupported_product"
        elif low_conf_warning:
            final_status = "low_confidence"
        elif is_simulated:
            final_status = "demo_mode"
        else:
            final_status = "detected"

        disclaimer = None
        if is_simulated:
            disclaimer = (
                "Simulated Demo Mode: No trained retail YOLO weights or live VLM API key configured on the backend. "
                "This output is a clearly labeled placeholder and not genuine AI product recognition."
            )

        spoken = self._build_spoken_announcement(
            status=final_status,
            is_simulated=is_simulated,
            is_hindi=is_hindi,
            product_name=vlm_result.product_name,
            category=vlm_result.category,
            confidence=confidence,
            description=vlm_result.description,
        )

        provider_info = ProviderInfo(
            yolo_configured=yolo_result.available,
            yolo_status=yolo_result.status_message,
            vlm_configured=self.vlm_adapter.is_available(),
            vlm_status=vlm_result.status_message,
            active_provider=vlm_result.provider_name,
        )

        metadata = ImageMetadata(
            filename=filename,
            content_type=content_type,
            detected_format=detected_format,
            size_bytes=len(image_bytes),
            source=source,
        )

        return ProductRecognitionResponse(
            status=final_status,
            is_simulated=is_simulated,
            disclaimer=disclaimer,
            product_name=vlm_result.product_name,
            category=vlm_result.category,
            confidence=round(confidence, 4) if confidence is not None else None,
            low_confidence_warning=low_conf_warning,
            description=vlm_result.description,
            spoken_announcement=spoken,
            detected_language="hi-IN" if is_hindi else "en-US",
            bounding_boxes=yolo_result.boxes,
            provider_info=provider_info,
            image_metadata=metadata,
        )

    def _build_spoken_announcement(
        self,
        status: str,
        is_simulated: bool,
        is_hindi: bool,
        product_name: Optional[str],
        category: Optional[str],
        confidence: Optional[float],
        description: str,
    ) -> str:
        conf_pct = f"{int(round(confidence * 100))}%" if confidence is not None else None
        demo_prefix_en = "Demo mode result. " if is_simulated else ""
        demo_prefix_hi = "डेमो मोड परिणाम। " if is_simulated else ""

        if status == "unsupported_product":
            if is_hindi:
                return f"{demo_prefix_hi}यह उत्पाद पहचाना नहीं जा सका। {description}"
            return f"{demo_prefix_en}Product not recognized. {description}"

        if status == "low_confidence":
            if is_hindi:
                return (
                    f"{demo_prefix_hi}कम विश्वास चेतावनी"
                    + (f" ({conf_pct})" if conf_pct else "")
                    + f"। संभावित उत्पाद: {product_name or 'अज्ञात'}। {description}"
                )
            return (
                f"{demo_prefix_en}Low confidence warning"
                + (f" ({conf_pct})" if conf_pct else "")
                + f". Possible item: {product_name or 'Unknown'}. {description}"
            )

        if is_hindi:
            cat_part = f", श्रेणी: {category}" if category else ""
            conf_part = f", विश्वास स्तर: {conf_pct}" if conf_pct else ""
            return f"{demo_prefix_hi}पहचाना गया उत्पाद: {product_name}{cat_part}{conf_part}। {description}"

        cat_part = f", category {category}" if category else ""
        conf_part = f", confidence {conf_pct}" if conf_pct else ""
        return f"{demo_prefix_en}Identified product: {product_name}{cat_part}{conf_part}. {description}"

recognition_service = ProductRecognitionService()
