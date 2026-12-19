import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

from backend.app.services.ocr.label_service import SmartLabelService
from backend.app.services.ocr.ocr_adapter import DEMO_OCR_SAMPLES
from backend.app.schemas.ocr import ExtractedDateInfo, SmartLabelResponse

NEW_SAMPLE = """Mamaearth
Body Lotion
400 ml
B. No.: BAM6H321
Mfg. Date: AUG 2026
MRP ₹ 549.00 (incl. of all taxes)
USP ₹1.37/ml
Use Before: 24 Months From Mfg. Date
8 904417 317244
www.mamaearth.in"""


def describe_date(value: ExtractedDateInfo) -> str:
    if not value.detected:
        return "Not detected"
    return (
        f"raw={value.raw_value!r}; normalized={value.normalized_date}; "
        f"valid={value.is_valid}; {value.validation_message}"
    )


def print_result(name: str, result: SmartLabelResponse) -> None:
    print(f"=== {name} ===")
    print(f"Price: {result.price or 'Not detected'}")
    print(f"Manufacturing date: {describe_date(result.manufacturing_date)}")
    print(f"Expiry date: {describe_date(result.expiry_date)}")
    if result.barcode.detected:
        print(
            f"Barcode: {result.barcode.value} "
            f"({result.barcode.format_hint}; checksum_valid={result.barcode.checksum_valid})"
        )
    else:
        print("Barcode: Not detected")
    print(f"Spoken summary: {result.spoken_summary}")


def main() -> None:
    service = SmartLabelService()
    for name, text in DEMO_OCR_SAMPLES.items():
        result = service.parse_raw_text(text, is_simulated=True)
        print_result(name, result)

    result = service.parse_raw_text(NEW_SAMPLE)
    print_result("new_sample", result)


if __name__ == "__main__":
    main()
