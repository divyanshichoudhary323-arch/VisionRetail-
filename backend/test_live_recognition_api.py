import urllib.request
import urllib.error
import json
import uuid

BASE_URL = "http://localhost:8000/api/v1/recognition"

VALID_JPEG = b"\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01\x01\x00\x00\x01\x00\x01\x00\x00\xff\xd9"
VALID_PNG = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00"
VALID_WEBP = b"RIFF\x24\x00\x00\x00WEBP\x56\x50\x38\x20\x18\x00\x00\x00"

def multipart_request(url, filename, content_type, file_bytes, fields=None):
    boundary = f"----VisionRetailBoundary{uuid.uuid4().hex}"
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
    headers = {
        "Content-Type": f"multipart/form-data; boundary={boundary}",
        "Accept": "application/json",
    }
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

def run_live_recognition_tests():
    print("=== RUNNING LIVE HTTP PRODUCT RECOGNITION API TESTS ===")

    # 1. GET /status
    with urllib.request.urlopen(f"{BASE_URL}/status") as resp:
        assert resp.status == 200
        st = json.loads(resp.read().decode("utf-8"))
        assert "JPEG" in st["supported_formats"] and "PNG" in st["supported_formats"] and "WEBP" in st["supported_formats"]
        assert st["yolo_configured"] is False
    print("[PASS] HTTP GET /status (200 OK)")

    # 2. POST /analyze JPEG upload
    code, res = multipart_request(
        f"{BASE_URL}/analyze", "almond_milk.jpg", "image/jpeg", VALID_JPEG,
        {"language": "en-US", "source": "camera"}
    )
    assert code == 200 and res["is_simulated"] is True and "Almond Milk" in res["product_name"], f"JPEG fail: {code} {res}"
    print("[PASS] HTTP POST /analyze JPEG camera capture (200 OK)")

    # 3. POST /analyze PNG upload
    code, res = multipart_request(
        f"{BASE_URL}/analyze", "yogurt.png", "image/png", VALID_PNG,
        {"language": "en-US", "source": "upload"}
    )
    assert code == 200 and res["image_metadata"]["detected_format"] == "PNG", f"PNG fail: {code} {res}"
    print("[PASS] HTTP POST /analyze PNG upload (200 OK)")

    # 4. POST /analyze WebP upload
    code, res = multipart_request(
        f"{BASE_URL}/analyze", "oatmilk.webp", "image/webp", VALID_WEBP,
        {"language": "hi-IN", "source": "upload"}
    )
    assert code == 200 and res["image_metadata"]["detected_format"] == "WEBP" and res["detected_language"] == "hi-IN", f"WebP fail: {code} {res}"
    print("[PASS] HTTP POST /analyze WebP upload with Hindi announcement (200 OK)")

    # 5. Low confidence scenario
    code, res = multipart_request(
        f"{BASE_URL}/analyze", "blurry.jpg", "image/jpeg", VALID_JPEG,
        {"language": "en-US", "source": "camera", "demo_scenario": "low_confidence"}
    )
    assert code == 200 and res["status"] == "low_confidence" and res["low_confidence_warning"] is True, f"Low conf fail: {code} {res}"
    print("[PASS] HTTP POST /analyze low-confidence warning handling (200 OK)")

    # 6. Unsupported product scenario
    code, res = multipart_request(
        f"{BASE_URL}/analyze", "desk.jpg", "image/jpeg", VALID_JPEG,
        {"language": "en-US", "source": "upload", "demo_scenario": "unsupported"}
    )
    assert code == 200 and res["status"] == "unsupported_product" and res["product_name"] is None, f"Unsupported fail: {code} {res}"
    print("[PASS] HTTP POST /analyze unsupported product handling (200 OK)")

    # 7. Unsupported file format (415)
    code, res = multipart_request(
        f"{BASE_URL}/analyze", "readme.txt", "text/plain", b"hello world",
        {"language": "en-US", "source": "upload"}
    )
    assert code == 415, f"Expected 415, got {code}: {res}"
    print("[PASS] HTTP POST /analyze unsupported text/plain rejection (415 Unsupported Media Type)")

    # 8. Empty file upload (400)
    code, res = multipart_request(
        f"{BASE_URL}/analyze", "empty.jpg", "image/jpeg", b"",
        {"language": "en-US", "source": "upload"}
    )
    assert code == 400, f"Expected 400, got {code}: {res}"
    print("[PASS] HTTP POST /analyze empty file rejection (400 Bad Request)")

    # 9. Simulated AI service failure (503)
    code, res = multipart_request(
        f"{BASE_URL}/analyze", "sample.jpg", "image/jpeg", VALID_JPEG,
        {"language": "en-US", "source": "camera", "demo_scenario": "service_failure"}
    )
    assert code == 503, f"Expected 503, got {code}: {res}"
    print("[PASS] HTTP POST /analyze AI service failure handling (503 Service Unavailable)")

    print("\nALL 9 LIVE HTTP PRODUCT RECOGNITION TESTS PASSED!")

if __name__ == "__main__":
    run_live_recognition_tests()
