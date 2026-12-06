from typing import Tuple
from fastapi import HTTPException, status

ALLOWED_MIME_TYPES = {
    "image/jpeg": "JPEG",
    "image/jpg": "JPEG",
    "image/png": "PNG",
    "image/webp": "WEBP",
}

def detect_image_format_from_bytes(data: bytes) -> str:
    """
    Verifies actual image format from file magic bytes to prevent spoofing
    or corrupted uploads.
    """
    if len(data) < 12:
        return "UNKNOWN"

    # JPEG: FF D8 FF
    if data[:3] == b"\xff\xd8\xff":
        return "JPEG"

    # PNG: 89 50 4E 47 0D 0A 1A 0A
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return "PNG"

    # WebP: RIFF .... WEBP
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "WEBP"

    return "UNKNOWN"

def validate_uploaded_image(
    data: bytes,
    content_type: str,
    filename: str,
    max_size_mb: int = 10
) -> Tuple[str, str]:
    """
    Validates file size, MIME type, and image magic bytes.
    Returns (normalized_content_type, detected_format).
    Raises HTTPException with clear accessible error detail on invalid inputs.
    """
    if not data or len(data) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded image file is empty. Please capture or upload a valid JPEG, PNG, or WebP image."
        )

    max_bytes = max_size_mb * 1024 * 1024
    if len(data) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE if hasattr(status, "HTTP_413_CONTENT_TOO_LARGE") else 413,
            detail=f"Image exceeds maximum allowed size of {max_size_mb} MB."
        )

    clean_mime = (content_type or "").lower().split(";")[0].strip()
    detected_format = detect_image_format_from_bytes(data)

    if clean_mime and clean_mime not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=(
                f"Unsupported image format '{clean_mime}' for file '{filename}'. "
                "Supported formats are JPEG, PNG, and WebP."
            )
        )

    if detected_format == "UNKNOWN":
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=(
                f"File '{filename}' does not appear to be a valid JPEG, PNG, or WebP image. "
                "Please capture a clear photo or upload a supported image file."
            )
        )

    normalized_mime = clean_mime if clean_mime in ALLOWED_MIME_TYPES else f"image/{detected_format.lower()}"
    return normalized_mime, detected_format
