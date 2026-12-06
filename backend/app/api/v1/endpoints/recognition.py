from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from typing import Optional

from backend.app.core.config import settings
from backend.app.schemas.recognition import ProductRecognitionResponse, RecognitionStatusResponse
from backend.app.services.vision.image_validator import validate_uploaded_image
from backend.app.services.vision.recognition_service import recognition_service
from backend.app.services.vision.base import VisionAdapterError

router = APIRouter()

@router.get("/status", response_model=RecognitionStatusResponse)
def get_recognition_status():
    """
    Returns readiness status for YOLO product detection, Vision Language Model (VLM),
    supported image formats, and whether clearly labeled demo mode is active.
    """
    return recognition_service.get_status()

@router.post("/analyze", response_model=ProductRecognitionResponse)
async def analyze_product_image(
    file: UploadFile = File(..., description="Captured or uploaded product image (JPEG, PNG, WebP)"),
    language: str = Form("en-US"),
    source: str = Form("upload"),
    demo_scenario: Optional[str] = Form(None),
):
    """
    Analyzes a product image from camera capture or file upload.
    Validates image format via MIME type & magic bytes, executes trained YOLO (if configured)
    and Vision Language Model (or clearly labeled demo placeholder when credentials are absent).
    """
    image_bytes = await file.read()
    filename = file.filename or "capture.jpg"
    content_type = file.content_type or ""

    normalized_mime, detected_format = validate_uploaded_image(
        data=image_bytes,
        content_type=content_type,
        filename=filename,
        max_size_mb=settings.MAX_IMAGE_SIZE_MB,
    )

    try:
        return await recognition_service.recognize_product(
            image_bytes=image_bytes,
            content_type=normalized_mime,
            detected_format=detected_format,
            filename=filename,
            source=source,
            language=language,
            demo_scenario=demo_scenario,
        )
    except VisionAdapterError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail=exc.message,
        )
