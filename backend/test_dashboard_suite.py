import os
import sys
import uuid

# Set PYTHONPATH
sys.path.insert(0, os.path.abspath("."))

from backend.app.core.database import SessionLocal, Base, engine
from backend.app.models.user import User
from backend.app.core.security import hash_password, create_access_token
from backend.app.api.v1.endpoints.dashboard import get_dashboard_summary

def run_dashboard_tests():
    print("=== STARTING BACKEND DASHBOARD TEST SUITE ===")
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
        # Create a test registered user
        rand = uuid.uuid4().hex[:6]
        user_email = f"dashboard_user_{rand}@example.com"
        user = User(
            email=user_email,
            hashed_password=hash_password("Pass123!"),
            full_name="Kavita Sen",
            role="user",
            is_active=True
        )
        db.add(user)

        # Create a test guest user
        guest_email = f"guest_{rand}@visionretail.local"
        guest = User(
            email=guest_email,
            hashed_password=hash_password("GuestPass!"),
            full_name=f"Guest Shopper ({rand[:4].upper()})",
            role="guest",
            is_active=True
        )
        db.add(guest)
        db.commit()

        # Test 1: Registered user dashboard summary
        user_summary = get_dashboard_summary(user)
        assert_test(user_summary.user_name == "Kavita Sen", "Registered user name in dashboard summary")
        assert_test(user_summary.role == "user", "Role reflected correctly as 'user'")
        assert_test(len(user_summary.recent_activities) > 0, "Registered user receives recent activity list")
        assert_test(user_summary.system_status.ai_vision == "ready", "AI Vision module readiness verified")
        assert_test(user_summary.system_status.ocr_engine == "ready", "OCR Engine module readiness verified")
        assert_test(user_summary.system_status.voice_assistant == "ready", "Voice Assistant module readiness verified")

        # Test 2: Guest user dashboard summary (Clean state for empty-state demonstration)
        guest_summary = get_dashboard_summary(guest)
        assert_test(guest_summary.role == "guest", "Guest role reflected correctly in summary")
        assert_test(guest_summary.total_scans == 0, "Fresh guest user has 0 total scans (empty state ready)")
        assert_test(len(guest_summary.recent_activities) == 0, "Fresh guest user has empty recent activities list")

        # Test 3: Recent Activity Item attributes
        first_item = user_summary.recent_activities[0]
        assert_test(bool(first_item.product_name), "Recent activity item contains valid product name")
        assert_test(bool(first_item.expiry_date), "Recent activity item contains detected expiry date")
        assert_test(isinstance(first_item.allergens, list), "Recent activity item contains allergen warnings array")
        assert_test(first_item.confidence is not None and first_item.confidence > 0.9, "Recent activity item contains confidence score")

    finally:
        db.close()

    print(f"\nBACKEND DASHBOARD TEST RESULTS: {passed} passed, {failed} failed")
    if failed > 0:
        sys.exit(1)

if __name__ == "__main__":
    run_dashboard_tests()
