import asyncio
import os
import sys
from fastapi import HTTPException

sys.path.insert(0, os.path.abspath("."))

from backend.app.services.vision.image_validator import validate_uploaded_image
from backend.app.services.vision.yolo_adapter import YOLOProductDetectorAdapter
from backend.app.services.vision.recognition_service import recognition_service
from backend.app.services.vision.base import VisionAdapterError

# Minimal valid image byte headers for testing
VALID_JPEG = b"\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01\x01\x00\x00\x01\x00\x01\x00\x00\xff\xd9"
VALID_PNG = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00"
VALID_WEBP = b"RIFF\x24\x00\x00\x00WEBP\x56\x50\x38\x20\x18\x00\x00\x00"

async def run_recognition_tests():
    print("=== STARTING BACKEND PRODUCT RECOGNITION TEST SUITE ===")
    passed = 0
    failed = 0

    def assert_test(condition, name):
        nonlocal passed, failed
        if condition:
            print(f"[PASS] {name}")
            passed += 1
        else:
            print(f"[FAIL] {name}")
            failed += 1

    # 1. Status endpoint check
    status_res = recognition_service.get_status()
    assert_test("JPEG" in status_res.supported_formats and "PNG" in status_res.supported_formats and "WEBP" in status_res.supported_formats,
                "Status reports JPEG, PNG, and WEBP as supported formats")
    assert_test(status_res.yolo_configured is False, "YOLO adapter honestly reports not configured when weights are absent")

    # 2. YOLO missing weights check
    yolo_bad = YOLOProductDetectorAdapter(model_path="/nonexistent/retail_yolo.pt")
    assert_test(yolo_bad.is_available() is False, "YOLO adapter rejects missing model weights path")
    yolo_det = yolo_bad.detect(VALID_JPEG, "image/jpeg")
    assert_test(yolo_det.available is False and yolo_det.is_simulated is True, "YOLO placeholder returns clearly marked unavailable detection")

    # 3. Supported image format validation
    mime_jpg, fmt_jpg = validate_uploaded_image(VALID_JPEG, "image/jpeg", "milk.jpg")
    mime_png, fmt_png = validate_uploaded_image(VALID_PNG, "image/png", "oats.png")
    mime_webp, fmt_webp = validate_uploaded_image(VALID_WEBP, "image/webp", "yogurt.webp")
    assert_test(fmt_jpg == "JPEG" and fmt_png == "PNG" and fmt_webp == "WEBP",
                "Magic-byte validator accepts JPEG, PNG, and WebP images")

    # 4. Unsupported file rejection (415)
    bad_mime_caught = False
    try:
        validate_uploaded_image(b"plain text file contents", "text/plain", "notes.txt")
    except HTTPException as exc:
        bad_mime_caught = exc.status_code == 415
    assert_test(bad_mime_caught, "Validator rejects unsupported text/plain upload (HTTP 415)")

    # Spoofed MIME type with invalid magic bytes
    spoof_caught = False
    try:
        validate_uploaded_image(b"NOT_A_REAL_JPEG_BYTES_12345", "image/jpeg", "fake.jpg")
    except HTTPException as exc:
        spoof_caught = exc.status_code == 415
    assert_test(spoof_caught, "Validator rejects spoofed image MIME with invalid magic bytes (HTTP 415)")

    # 5. Empty file rejection (400)
    empty_caught = False
    try:
        validate_uploaded_image(b"", "image/jpeg", "empty.jpg")
    except HTTPException as exc:
        empty_caught = exc.status_code == 400
    assert_test(empty_caught, "Validator rejects empty file (HTTP 400)")

    # 6. Oversized file rejection (413)
    oversize_caught = False
    try:
        validate_uploaded_image(VALID_JPEG + b"0" * (2 * 1024 * 1024), "image/jpeg", "huge.jpg", max_size_mb=1)
    except HTTPException as exc:
        oversize_caught = exc.status_code == 413
    assert_test(oversize_caught, "Validator rejects file exceeding max MB limit (HTTP 413)")

    # 7. Standard demo detection response
    det_res = await recognition_service.recognize_product(
        image_bytes=VALID_JPEG,
        content_type=mime_jpg,
        detected_format=fmt_jpg,
        filename="almond_milk.jpg",
        source="camera",
        language="en-US",
    )
    assert_test(det_res.status == "demo_mode" and det_res.is_simulated is True and det_res.disclaimer is not None,
                "Recognition marks placeholder detection transparently as demo_mode & simulated")
    assert_test("Almond Milk" in (det_res.product_name or "") and det_res.confidence is not None,
                "Detection returns product name, category, confidence, and description")
    assert_test("Demo mode result" in det_res.spoken_announcement,
                "Spoken announcement clearly discloses demo mode")

    # 8. Low-confidence handling
    low_res = await recognition_service.recognize_product(
        image_bytes=VALID_PNG,
        content_type=mime_png,
        detected_format=fmt_png,
        filename="blurry_capture.png",
        source="camera",
        language="en-US",
        demo_scenario="low_confidence",
    )
    assert_test(low_res.status == "low_confidence" and low_res.low_confidence_warning is True and (low_res.confidence or 1) < 0.60,
                "Low-confidence result sets status='low_confidence' and low_confidence_warning=True")

    # 9. Unsupported product handling
    unsup_res = await recognition_service.recognize_product(
        image_bytes=VALID_WEBP,
        content_type=mime_webp,
        detected_format=fmt_webp,
        filename="random_object.webp",
        source="upload",
        language="en-US",
        demo_scenario="unsupported",
    )
    assert_test(unsup_res.status == "unsupported_product" and unsup_res.product_name is None,
                "Unsupported item returns status='unsupported_product' with null product_name")

    # 10. Hindi announcement check
    hi_res = await recognition_service.recognize_product(
        image_bytes=VALID_JPEG,
        content_type=mime_jpg,
        detected_format=fmt_jpg,
        filename="oat_milk.jpg",
        source="upload",
        language="hi-IN",
    )
    assert_test(hi_res.detected_language == "hi-IN" and "डेमो मोड" in hi_res.spoken_announcement,
                "Hindi language generates localized spoken announcement with demo disclosure")

    # 11. AI service failure simulation (503)
    failure_caught = False
    try:
        await recognition_service.recognize_product(
            image_bytes=VALID_JPEG,
            content_type=mime_jpg,
            detected_format=fmt_jpg,
            filename="test.jpg",
            source="camera",
            language="en-US",
            demo_scenario="service_failure",
        )
    except VisionAdapterError as exc:
        failure_caught = exc.status_code == 503
    assert_test(failure_caught, "AI service failure raises VisionAdapterError with HTTP 503")

    print(f"\nBACKEND RECOGNITION TEST RESULTS: {passed} passed, {failed} failed")
    if failed > 0:
        sys.exit(1)

if __name__ == "__main__":
    asyncio.run(run_recognition_tests())
