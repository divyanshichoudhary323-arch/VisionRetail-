"""HTTP integration checks for Module 9 endpoints; run against the local API on port 8000."""
import json
import urllib.error
import urllib.request
import uuid

BASE = "http://localhost:8000/api/v1"
passed = 0


def request(method, path, payload=None, token=None):
    headers = {"Accept": "application/json", "Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    body = json.dumps(payload).encode("utf-8") if payload is not None else None
    req = urllib.request.Request(f"{BASE}{path}", data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=20) as response:
            return response.status, json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        return exc.code, json.loads(exc.read().decode("utf-8"))


def check(ok, label):
    global passed
    if not ok:
        raise AssertionError(f"FAIL: {label}")
    passed += 1
    print(f"[PASS] {label}")


def run():
    suffix = uuid.uuid4().hex[:10]
    status, auth = request("POST", "/auth/register", {
        "email": f"module9_live_{suffix}@test.local",
        "password": "Module9TestPass123!",
        "full_name": "Module 9 Live Test",
    })
    check(status == 201 and auth.get("access_token"), "HTTP registration creates a test account")
    token = auth["access_token"]

    status, settings = request("GET", "/settings/", token=token)
    check(status == 200 and settings["save_scan_history"] is True, "HTTP settings endpoint returns privacy defaults")
    status, settings = request("PUT", "/settings/", {
        "language": "hi-IN", "speech_speed": 1.2, "large_text": True,
        "reduced_motion": True, "save_scan_history": True, "dietary_allergens": ["Peanuts"],
    }, token)
    check(status == 200 and settings["language"] == "hi-IN" and settings["dietary_allergens"] == ["Peanuts"], "HTTP settings update persists language, accessibility, and dietary preferences")

    status, saved = request("POST", "/history/", {
        "scan_type": "recognition", "product_name": "Module 9 HTTP Test Product",
        "summary": "Test scan record", "details": {"source": "integration"}, "is_simulated": True,
    }, token)
    check(status == 201 and saved["saved"] is True, "HTTP history endpoint stores a scan")
    record_id = saved["item"]["id"]
    status, history = request("GET", "/history/", token=token)
    check(status == 200 and any(item["id"] == record_id for item in history["items"]), "HTTP history list returns the saved record")
    status, details = request("GET", f"/history/{record_id}", token=token)
    check(status == 200 and details["details"]["source"] == "integration", "HTTP history detail returns scan details")

    status, feedback = request("POST", "/support/feedback", {
        "category": "accessibility", "subject": "Module 9 HTTP feedback", "message": "Integration check feedback", "rating": 5,
    }, token)
    check(status == 201 and feedback["status"] == "new", "HTTP support endpoint accepts feedback")
    status, report = request("POST", "/support/error-report", {
        "module": "Module 9 integration", "severity": "low", "message": "Integration check report",
    }, token)
    check(status == 201 and report["status"] == "open", "HTTP support endpoint accepts an error report")
    status, _ = request("GET", "/admin/stats", token=token)
    check(status == 403, "HTTP admin endpoints deny ordinary user access")
    status, _ = request("DELETE", f"/history/{record_id}", token=token)
    check(status == 200, "HTTP history endpoint deletes the test record")
    print(f"\nMODULE 9 LIVE API RESULTS: {passed} passed, 0 failed")


if __name__ == "__main__":
    run()
