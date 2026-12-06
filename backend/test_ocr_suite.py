import asyncio
import os
import sys
from datetime import date
from fastapi import HTTPException

sys.path.insert(0, os.path.abspath("."))

from backend.app.services.ocr.label_parser import parse_label_text
from backend.app.services.ocr.label_service import smart_label_service
from backend.app.services.ocr.base import OCRAdapterError
from backend.app.services.vision.image_validator import validate_uploaded_image

VALID_JPEG = b"\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01\x01\x00\x00\x01\x00\x01\x00\x00\xff\xd9"
VALID_PNG = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00"

async def run_ocr_tests():
    print("=== STARTING BACKEND OCR SMART LABEL READER TEST SUITE ===")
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
    status_res = smart_label_service.get_status()
    assert_test("JPEG" in status_res.supported_formats and "PNG" in status_res.supported_formats,
                "OCR status reports supported image formats")

    # 2. Full label parsing (text extraction, ingredients, nutrition, dates, price, barcode, raw preservation)
    sample_text = (
        "Organic Almond Milk Unsweetened\n"
        "Ingredients: Filtered Water, Organic Almonds, Sea Salt.\n"
        "Allergen Warning: Contains Tree Nuts.\n"
        "Nutrition Facts\n"
        "Serving Size: 240ml\n"
        "Calories: 30 kcal\n"
        "Protein: 1g\n"
        "Total Fat: 2.5g\n"
        "Sugar: 0g\n"
        "Sodium: 150mg\n"
        "Mfg Date: 10/10/2026\n"
        "Best Before: 18/06/2027\n"
        "MRP: $3.49\n"
        "Barcode: 8901491101837"
    )
    res_full = smart_label_service.parse_raw_text(sample_text, reference_date=date(2026, 12, 1))
    assert_test(res_full.raw_ocr_text == sample_text, "Preserves original OCR text verbatim")
    assert_test(res_full.product_name == "Organic Almond Milk Unsweetened", "Extracts product name")
    assert_test(len(res_full.ingredients) == 3 and "Organic Almonds" in res_full.ingredients, "Extracts ingredients list")
    assert_test(len(res_full.allergens) >= 1, "Highlights allergen warnings from detected ingredients")
    assert_test(
        res_full.nutritional_info is not None
        and res_full.nutritional_info.calories == "30 kcal"
        and res_full.nutritional_info.protein == "1g"
        and res_full.nutritional_info.sugar == "0g",
        "Extracts nutritional information accurately"
    )
    assert_test(res_full.manufacturing_date.normalized_date == "2026-10-10" and res_full.manufacturing_date.is_valid,
                "Extracts and validates manufacturing date")
    assert_test(res_full.expiry_date.normalized_date == "2027-06-18" and res_full.expiry_date.is_valid,
                "Extracts and validates expiry date")
    assert_test(res_full.price == "$3.49", "Extracts price with currency")
    assert_test(res_full.barcode.detected and res_full.barcode.value == "8901491101837" and res_full.barcode.format_hint == "EAN-13",
                "Extracts barcode value and format hint")
    assert_test(len(res_full.date_warnings) == 0 and len(res_full.missing_fields) == 0,
                "No false warnings or missing fields on complete valid label")

    # 3. Date validation: expired & invalid calendar date (must NOT warn on invalid/unvalidated date!)
    expired_text = "Greek Yogurt\nMfg Date: 01/09/2026\nExpiry Date: 15/10/2026"
    res_exp = smart_label_service.parse_raw_text(expired_text, reference_date=date(2026, 12, 1))
    assert_test(
        len(res_exp.date_warnings) == 1 and res_exp.date_warnings[0].code == "expired",
        "Emits expired warning when detected expiry date is validated and in the past"
    )

    invalid_date_text = "Mystery Snack\nExpiry Date: 31/02/2026\nPrice: $1.99"
    res_inv = smart_label_service.parse_raw_text(invalid_date_text, reference_date=date(2026, 12, 1))
    assert_test(
        res_inv.expiry_date.detected is True
        and res_inv.expiry_date.is_valid is False
        and len(res_inv.date_warnings) == 0,
        "Does NOT emit date warning when extracted date fails calendar validation (31/02/2026)"
    )

    # 4. Missing fields handling (must NOT guess missing dates, prices, ingredients, or nutrition)
    partial_text = "Artisan Roasted Coffee Beans\nNet Weight: 250g"
    res_partial = smart_label_service.parse_raw_text(partial_text, reference_date=date(2026, 12, 1))
    assert_test(
        res_partial.product_name == "Artisan Roasted Coffee Beans"
        and res_partial.ingredients == []
        and res_partial.nutritional_info is None
        and res_partial.expiry_date.detected is False
        and res_partial.price is None
        and res_partial.barcode.detected is False
        and "expiry_date" in res_partial.missing_fields
        and "price" in res_partial.missing_fields
        and "ingredients" in res_partial.missing_fields,
        "Clearly marks undetected fields without guessing missing values"
    )

    # 5. Image upload through OCR adapter (demo mode)
    mime_jpg, fmt_jpg = validate_uploaded_image(VALID_JPEG, "image/jpeg", "almond_label.jpg")
    res_img = await smart_label_service.read_label_image(
        image_bytes=VALID_JPEG,
        content_type=mime_jpg,
        detected_format=fmt_jpg,
        filename="almond_label.jpg",
        language="en-US",
        demo_scenario="full_label",
    )
    assert_test(res_img.is_simulated is True and res_img.disclaimer is not None and bool(res_img.spoken_summary),
                "OCR image pipeline returns clearly labeled demo mode and spoken summary")

    # 6. Poor image quality handling
    mime_png, fmt_png = validate_uploaded_image(VALID_PNG, "image/png", "blur.png")
    res_poor = await smart_label_service.read_label_image(
        image_bytes=VALID_PNG,
        content_type=mime_png,
        detected_format=fmt_png,
        filename="blur.png",
        demo_scenario="poor_quality",
    )
    assert_test(res_poor.status == "poor_quality" and res_poor.poor_image_quality is True,
                "Poor image quality is flagged cleanly without guessing label data")

    # 7. OCR service failure handling (503)
    failure_caught = False
    try:
        await smart_label_service.read_label_image(
            image_bytes=VALID_JPEG,
            content_type=mime_jpg,
            detected_format=fmt_jpg,
            filename="label.jpg",
            demo_scenario="service_failure",
        )
    except OCRAdapterError as exc:
        failure_caught = exc.status_code == 503
    assert_test(failure_caught, "OCR service failure raises OCRAdapterError with HTTP 503")

    # 8. Hindi spoken summary check
    res_hi = await smart_label_service.read_label_image(
        image_bytes=VALID_JPEG,
        content_type=mime_jpg,
        detected_format=fmt_jpg,
        filename="almond_label.jpg",
        language="hi-IN",
        demo_scenario="full_label",
    )
    assert_test(res_hi.detected_language == "hi-IN" and "डेमो ओसीआर" in res_hi.spoken_summary,
                "Hindi language produces localized OCR spoken summary")

    print(f"\nBACKEND OCR TEST RESULTS: {passed} passed, {failed} failed")
    if failed > 0:
        sys.exit(1)

if __name__ == "__main__":
    asyncio.run(run_ocr_tests())
