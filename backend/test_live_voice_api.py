import urllib.request
import urllib.error
import json

BASE_URL = "http://localhost:8000/api/v1/voice"

def make_req(path, data=None, method="GET"):
    url = f"{BASE_URL}{path}"
    headers = {"Content-Type": "application/json", "Accept": "application/json"}
    body = json.dumps(data).encode("utf-8") if data is not None else None
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8")
        try:
            return e.code, json.loads(err_body)
        except Exception:
            return e.code, {"detail": err_body}

def run_live_voice_tests():
    print("=== RUNNING LIVE HTTP VOICE ASSISTANT API TESTS ===")

    # 1. Supported languages
    st_lang, langs = make_req("/supported-languages", method="GET")
    assert st_lang == 200 and any(l["code"] == "hi-IN" for l in langs), f"Unexpected languages: {st_lang} {langs}"
    print("[PASS] HTTP GET /supported-languages (200 OK)")

    # 2. Example commands
    st_ex, examples = make_req("/example-commands", method="GET")
    assert st_ex == 200 and len(examples) == 5, f"Unexpected examples: {st_ex} {examples}"
    print("[PASS] HTTP GET /example-commands (200 OK)")

    # 3. English command
    st_en, res_en = make_req("/process-command", {"command": "Identify this product.", "language": "en-US"}, method="POST")
    assert st_en == 200 and res_en["intent"] == "identify_product" and res_en["is_simulated"] is True, f"EN fail: {res_en}"
    print("[PASS] HTTP POST /process-command English ('Identify this product.')")

    # 4. Hindi command
    st_hi, res_hi = make_req("/process-command", {"command": "सामग्री पढ़ें।", "language": "hi-IN"}, method="POST")
    assert st_hi == 200 and res_hi["intent"] == "read_ingredients" and res_hi["detected_language"] == "hi-IN", f"HI fail: {res_hi}"
    print("[PASS] HTTP POST /process-command Hindi ('सामग्री पढ़ें।')")

    # 5. Empty command rejection (422 Unprocessable Entity)
    st_empty, res_empty = make_req("/process-command", {"command": "", "language": "en-US"}, method="POST")
    assert st_empty == 422, f"Expected 422 on empty command, got {st_empty}: {res_empty}"
    print("[PASS] HTTP POST /process-command empty input validation (422)")

    print("\nALL 5 LIVE HTTP VOICE ASSISTANT TESTS PASSED!")

if __name__ == "__main__":
    run_live_voice_tests()
