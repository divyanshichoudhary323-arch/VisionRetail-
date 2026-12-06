from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from typing import Optional

from backend.app.core.config import settings
from backend.app.schemas.ocr import OCRStatusResponse, SmartLabelResponse, ParseTextRequest
from backend.app.services.ocr.base import OCRAdapterError
from backend.app.services.ocr.label_service import smart_label_service
from backend.app.services.vision.image_validator import validate_uploaded_image

router = APIRouter()

@router.get("/status", response_model=OCRStatusResponse)
def get_ocr_status():
    """
    Returns readiness of configured OCR engines (Tesseract / Cloud OCR),
    supported image formats, and demo fallback mode status.
    """
    return smart_label_service.get_status()

@router.post("/read-label", response_model=SmartLabelResponse)
async def read_product_label(
    file: UploadFile = File(..., description="Captured or uploaded product label image (JPEG, PNG, WebP)"),
    language: str = Form("en-US"),
    source: str = Form("upload"),
    demo_scenario: Optional[str] = Form(None),
):
    """
    Extracts raw text from a product label image using the modular OCR adapter,
    preserves original OCR text verbatim, strictly extracts structured fields
    without guessing missing values, validates dates, and returns spoken output.
    """
    image_bytes = await file.read()
    filename = file.filename or "label.jpg"
    content_type = file.content_type or ""

    normalized_mime, detected_format = validate_uploaded_image(
        data=image_bytes,
        content_type=content_type,
        filename=filename,
        max_size_mb=settings.MAX_IMAGE_SIZE_MB,
    )

    try:
        return await smart_label_service.read_label_image(
            image_bytes=image_bytes,
            content_type=normalized_mime,
            detected_format=detected_format,
            filename=filename,
            source=source,
            language=language,
            demo_scenario=demo_scenario,
        )
    except OCRAdapterError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail=exc.message,
        )

@router.post("/parse-text", response_model=SmartLabelResponse)
def parse_ocr_text_directly(req: ParseTextRequest):
    """
    Parses raw OCR text directly into structured label fields without guessing missing values.
    """
    return smart_label_service.parse_raw_text(
        raw_text=req.raw_text,
        language=req.language,
        is_simulated=False,
        provider_name="direct_text_parser",
    )
