import urllib.request
import json
import uuid
import sys

BASE_URL = "http://localhost:8000/api/v1/auth"

def make_req(path, data=None, token=None, method="POST"):
    url = f"{BASE_URL}{path}"
    headers = {"Content-Type": "application/json", "Accept": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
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

def run_live_tests():
    print("=== RUNNING LIVE HTTP AUTHENTICATION API TEST ===")
    
    # 1. Register
    rand = uuid.uuid4().hex[:6]
    email = f"live_shopper_{rand}@visionretail.test"
    password = "LiveSecurePass2026!"
    status, reg_data = make_req("/register", {"email": email, "password": password, "full_name": "Maya Rao"})
    assert status == 201, f"Expected 201, got {status}: {reg_data}"
    token = reg_data["access_token"]
    print(f"[PASS] HTTP POST /register (201 Created) - User ID #{reg_data['user']['id']}")

    # 2. Duplicate registration test
    status_dup, dup_data = make_req("/register", {"email": email, "password": password, "full_name": "Maya Rao"})
    assert status_dup == 400, f"Expected 400, got {status_dup}: {dup_data}"
    print("[PASS] HTTP POST /register Duplicate Email (400 Bad Request)")

    # 3. Login
    status_login, login_data = make_req("/login", {"email": email, "password": password})
    assert status_login == 200, f"Expected 200, got {status_login}: {login_data}"
    print(f"[PASS] HTTP POST /login (200 OK) - Token verified for role '{login_data['user']['role']}'")

    # 4. Protected route /me with token
    status_me, me_data = make_req("/me", token=token, method="GET")
    assert status_me == 200 and me_data["email"] == email, f"Expected 200, got {status_me}"
    print(f"[PASS] HTTP GET /me with Bearer token (200 OK) - Full name: {me_data['full_name']}")

    # 5. Protected route /me without token
    status_unauth, unauth_data = make_req("/me", method="GET")
    assert status_unauth == 401, f"Expected 401, got {status_unauth}"
    print("[PASS] HTTP GET /me without token (401 Unauthorized - Access Blocked)")

    # 6. Guest access
    status_guest, guest_data = make_req("/guest", {"device_label": "Automated Tester"})
    assert status_guest == 200 and guest_data["user"]["role"] == "guest", f"Expected 200 guest, got {status_guest}"
    print(f"[PASS] HTTP POST /guest (200 OK) - Guest ID #{guest_data['user']['id']} (Role: {guest_data['user']['role']})")

    # 7. Logout
    status_logout, logout_data = make_req("/logout", token=token)
    assert status_logout == 200, f"Expected 200, got {status_logout}"
    print("[PASS] HTTP POST /logout (200 OK) - Confirmation received")

    print("\nALL 7 LIVE HTTP AUTHENTICATION TESTS PASSED!")

if __name__ == "__main__":
    run_live_tests()
