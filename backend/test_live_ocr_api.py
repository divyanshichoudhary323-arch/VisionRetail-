import urllib.request
import urllib.error
import json
import uuid

BASE_URL = "http://localhost:8000/api/v1/ocr"

VALID_JPEG = b"\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01\x01\x00\x00\x01\x00\x01\x00\x00\xff\xd9"
VALID_PNG = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00"

def multipart_request(url, filename, content_type, file_bytes, fields=None):
    boundary = f"----VisionRetailOCR{uuid.uuid4().hex}"
    parts = []
    if fields:
        for k, v in fields.items():
            if v is None:
                continue
            parts.append(f"--{boundary}\r\n".encode("utf-8"))
            parts.append(f'Content-Disposition: form-data; name="{k}"\r\n\r\n'.encode("utf-8"))
            parts.append(f"{v}\r\n".encode("utf-8"))
    parts.append(f"--{boundary}\r\n".encode("utf-8"))
    parts.append(
        f'Content-Disposition: form-data; name="file"; filename="{filename}"\r\n'
        f"Content-Type: {content_type}\r\n\r\n".encode("utf-8")
    )
    parts.append(file_bytes)
    parts.append(b"\r\n")
    parts.append(f"--{boundary}--\r\n".encode("utf-8"))
    body = b"".join(parts)
    headers = {"Content-Type": f"multipart/form-data; boundary={boundary}", "Accept": "application/json"}
    req = urllib.request.Request(url, data=body, headers=headers, method="POST")
    try:
        with urllib.request.urlopen(req) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8")
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, {"detail": raw}

def post_json(url, data):
    req = urllib.request.Request(
        url,
        data=json.dumps(data).encode("utf-8"),
        headers={"Content-Type": "application/json", "Accept": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req) as resp:
        return resp.status, json.loads(resp.read().decode("utf-8"))

def run_live_ocr_tests():
    print("=== RUNNING LIVE HTTP OCR SMART LABEL API TESTS ===")

    # 1. GET /status
    with urllib.request.urlopen(f"{BASE_URL}/status") as resp:
        assert resp.status == 200
        st = json.loads(resp.read().decode("utf-8"))
        assert "JPEG" in st["supported_formats"] and "PNG" in st["supported_formats"]
    print("[PASS] HTTP GET /ocr/status (200 OK)")

    # 2. POST /read-label full label
    code, res = multipart_request(
        f"{BASE_URL}/read-label", "almond_milk.jpg", "image/jpeg", VALID_JPEG,
        {"language": "en-US", "source": "upload", "demo_scenario": "full_label"}
    )
    assert code == 200 and res["is_simulated"] is True and res["price"] == "$3.49" and res["barcode"]["detected"] is True
    assert "Organic Unsweetened Almond Milk" in res["raw_ocr_text"]
    print("[PASS] HTTP POST /ocr/read-label full label extraction & raw text preservation (200 OK)")

    # 3. POST /read-label expired product warning
    code, res = multipart_request(
        f"{BASE_URL}/read-label", "yogurt.png", "image/png", VALID_PNG,
        {"language": "en-US", "source": "camera", "demo_scenario": "expired_product"}
    )
    assert code == 200 and len(res["date_warnings"]) >= 1 and res["date_warnings"][0]["code"] == "expired"
    print("[PASS] HTTP POST /ocr/read-label validated expiry date warning (200 OK)")

    # 4. POST /read-label missing fields (no guessing)
    code, res = multipart_request(
        f"{BASE_URL}/read-label", "coffee.jpg", "image/jpeg", VALID_JPEG,
        {"language": "en-US", "source": "upload", "demo_scenario": "missing_fields"}
    )
    assert code == 200 and res["price"] is None and "expiry_date" in res["missing_fields"] and len(res["date_warnings"]) == 0
    print("[PASS] HTTP POST /ocr/read-label missing fields marked cleanly without guessing (200 OK)")

    # 5. POST /read-label poor quality
    code, res = multipart_request(
        f"{BASE_URL}/read-label", "blurry.jpg", "image/jpeg", VALID_JPEG,
        {"language": "en-US", "source": "camera", "demo_scenario": "poor_quality"}
    )
    assert code == 200 and res["poor_image_quality"] is True and res["status"] == "poor_quality"
    print("[PASS] HTTP POST /ocr/read-label poor image quality handling (200 OK)")

    # 6. POST /read-label service failure (503)
    code, res = multipart_request(
        f"{BASE_URL}/read-label", "test.jpg", "image/jpeg", VALID_JPEG,
        {"language": "en-US", "source": "upload", "demo_scenario": "service_failure"}
    )
    assert code == 503
    print("[PASS] HTTP POST /ocr/read-label OCR service failure (503 Service Unavailable)")

    # 7. POST /parse-text direct parser endpoint
    code, res = post_json(
        f"{BASE_URL}/parse-text",
        {"raw_text": "Protein Bar\nIngredients: Oats, Peanuts\nCalories: 210 kcal\nPrice: $2.50\nExpiry Date: 2027-08-15", "language": "en-US"}
    )
    assert code == 200 and res["product_name"] == "Protein Bar" and "Peanuts" in res["allergens"] and res["expiry_date"]["normalized_date"] == "2027-08-15"
    print("[PASS] HTTP POST /ocr/parse-text direct label parser (200 OK)")

    print("\nALL 7 LIVE HTTP OCR SMART LABEL TESTS PASSED!")

if __name__ == "__main__":
    run_live_ocr_tests()
