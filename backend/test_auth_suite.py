import os
import sys
import uuid

# Set PYTHONPATH
sys.path.insert(0, os.path.abspath("."))

from backend.app.core.database import SessionLocal, Base, engine
from backend.app.models.user import User
from backend.app.core.security import hash_password, verify_password, create_access_token, decode_access_token
from backend.app.api.v1.endpoints.auth import register, login, create_guest_access, forgot_password, reset_password, get_current_user_profile, logout
from backend.app.schemas.user import UserRegister, UserLogin, ForgotPasswordRequest, ResetPasswordRequest
from fastapi import HTTPException

def run_auth_tests():
    print("=== STARTING BACKEND AUTHENTICATION TEST SUITE ===")
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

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

    try:
        # Test 1: Password hashing & verification
        test_pw = "SecureShopping2026!"
        hashed = hash_password(test_pw)
        assert_test(hashed.startswith("pbkdf2_sha256$100000$"), "PBKDF2-HMAC-SHA256 password hashing format")
        assert_test(verify_password(test_pw, hashed), "Password verification with correct plain text")
        assert_test(not verify_password("WrongPassword!", hashed), "Password verification rejects incorrect password")

        # Test 2: JWT token creation & decoding
        payload = {"sub": "123", "role": "user", "email": "shopper@test.local"}
        token = create_access_token(payload)
        decoded = decode_access_token(token)
        assert_test(decoded is not None and decoded.get("sub") == "123" and decoded.get("role") == "user", "JWT token encoding and signature validation")

        # Test 3: Successful registration
        random_suffix = uuid.uuid4().hex[:6]
        test_email = f"shopper_{random_suffix}@example.com"
        reg_input = UserRegister(email=test_email, password=test_pw, full_name="Aarav Sharma")
        reg_response = register(reg_input, db)
        assert_test(reg_response.access_token is not None and reg_response.user.email == test_email, "Successful user registration")

        # Test 4: Duplicate email rejection
        duplicate_caught = False
        try:
            register(reg_input, db)
        except HTTPException as e:
            if e.status_code == 400:
                duplicate_caught = True
        assert_test(duplicate_caught, "Duplicate email rejection (HTTP 400 Bad Request)")

        # Test 5: Correct login
        login_input = UserLogin(email=test_email, password=test_pw)
        login_response = login(login_input, db)
        assert_test(login_response.access_token is not None and login_response.user.role == "user", "Successful login with valid credentials")

        # Test 6: Incorrect password rejection
        wrong_pw_caught = False
        try:
            login(UserLogin(email=test_email, password="BadPassword999!"), db)
        except HTTPException as e:
            if e.status_code == 401:
                wrong_pw_caught = True
        assert_test(wrong_pw_caught, "Incorrect password rejection (HTTP 401 Unauthorized)")

        # Test 7: Guest access creation
        guest_response = create_guest_access(None, db)
        assert_test(
            guest_response.user.role == "guest" and "guest_" in guest_response.user.email and guest_response.access_token is not None,
            "Instant Guest access creation with guest role and token"
        )

        # Test 8: Protected route with authenticated user
        reg_user = db.query(User).filter(User.email == test_email).first()
        profile = get_current_user_profile(reg_user)
        assert_test(profile.email == test_email and profile.full_name == "Aarav Sharma", "Protected route /me user profile access")

        # Test 9: Forgot password token generation
        forgot_res = forgot_password(ForgotPasswordRequest(email=test_email), db)
        assert_test(forgot_res.reset_token is not None, "Forgot password reset token generation")

        # Test 10: Reset password with token
        new_pw = "NewVisionRetailPass2026!"
        reset_res = reset_password(ResetPasswordRequest(token=forgot_res.reset_token, new_password=new_pw), db)
        assert_test("successfully" in reset_res.message, "Password reset with valid token")

        # Verify login with new password
        new_login = login(UserLogin(email=test_email, password=new_pw), db)
        assert_test(new_login.access_token is not None, "Login with newly updated password")

        # Test 11: Logout confirmation
        logout_res = logout(reg_user)
        assert_test("logged out" in logout_res.message, "Logout confirmation response")

    finally:
        db.close()

    print(f"\nBACKEND AUTH TEST RESULTS: {passed} passed, {failed} failed")
    if failed > 0:
        sys.exit(1)

if __name__ == "__main__":
    run_auth_tests()
