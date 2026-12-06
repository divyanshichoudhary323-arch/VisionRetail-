import os
import sys
import uuid
from fastapi import HTTPException

sys.path.insert(0, os.path.abspath("."))

from backend.app.core.database import SessionLocal, Base, engine
from backend.app.models import user, product, preferences  # noqa: F401
from backend.app.models.user import User
from backend.app.core.security import hash_password
from backend.app.api.deps import require_admin
from backend.app.services.preferences_service import ensure_default_admin_and_support_data
from backend.app.schemas.module9 import (
    ScanHistoryCreate,
    UserSettingsUpdate,
    ErrorReportCreate,
    ErrorReportStatusUpdate,
    FeedbackCreate,
    FeedbackAdminUpdate,
    AdminUserUpdate,
)
from backend.app.api.v1.endpoints.history import (
    save_scan_history,
    list_scan_history,
    get_scan_history_detail,
    delete_scan_history_item,
    clear_all_scan_history,
)
from backend.app.api.v1.endpoints.settings import get_my_settings, update_my_settings
from backend.app.api.v1.endpoints.admin import (
    submit_feedback,
    submit_error_report,
    get_admin_usage_stats,
    list_all_users,
    update_user_account,
    list_error_reports,
    update_error_report_status,
    list_user_feedback,
    update_feedback_status,
)

def run_module9_tests():
    print("=== STARTING BACKEND MODULE 9 TEST SUITE (HISTORY, SETTINGS, ADMIN) ===")
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    ensure_default_admin_and_support_data(db)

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
        rand = uuid.uuid4().hex[:6]
        user_a = User(email=f"m9_a_{rand}@test.local", hashed_password=hash_password("Pass123!"), full_name="Shopper A", role="user", is_active=True)
        user_b = User(email=f"m9_b_{rand}@test.local", hashed_password=hash_password("Pass123!"), full_name="Shopper B", role="user", is_active=True)
        guest_u = User(email=f"m9_g_{rand}@test.local", hashed_password=hash_password("Pass123!"), full_name="Guest Shopper", role="guest", is_active=True)
        db.add_all([user_a, user_b, guest_u])
        db.commit()
        db.refresh(user_a)
        db.refresh(user_b)
        db.refresh(guest_u)

        admin_u = db.query(User).filter(User.role == "admin").first()
        assert_test(admin_u is not None and admin_u.role == "admin", "Seeded admin account exists")

        # 1. History saving & retrieval
        save_res = save_scan_history(
            ScanHistoryCreate(
                scan_type="ocr",
                product_name="Organic Almond Milk",
                category="Plant-Based Beverage",
                summary="Expiry 2027-06-18, Price $3.49",
                details={"price": "$3.49", "allergens": ["Tree Nuts"]},
                is_simulated=True,
            ),
            current_user=user_a,
            db=db,
        )
        assert_test(save_res.saved is True and save_res.item is not None, "Saves scan history when enabled")
        rec_id = save_res.item.id

        list_a = list_scan_history(current_user=user_a, db=db)
        assert_test(list_a.total == 1 and list_a.items[0].product_name == "Organic Almond Milk", "Retrieves user's scan history")

        detail_a = get_scan_history_detail(rec_id, current_user=user_a, db=db)
        assert_test(detail_a.details.get("price") == "$3.49", "Retrieves full scan details")

        # 2. Cross-user privacy/authorization guard (User B cannot access or delete User A's scan)
        cross_view_blocked = False
        try:
            get_scan_history_detail(rec_id, current_user=user_b, db=db)
        except HTTPException as exc:
            cross_view_blocked = exc.status_code == 403
        assert_test(cross_view_blocked, "Blocks unauthorized user from viewing another user's scan history (403)")

        cross_del_blocked = False
        try:
            delete_scan_history_item(rec_id, current_user=user_b, db=db)
        except HTTPException as exc:
            cross_del_blocked = exc.status_code == 403
        assert_test(cross_del_blocked, "Blocks unauthorized user from deleting another user's scan history (403)")

        # 3. Settings persistence & Language selection
        updated_prefs = update_my_settings(
            UserSettingsUpdate(
                full_name="Shopper A Updated",
                language="hi-IN",
                speech_speed=1.25,
                large_text=True,
                reduced_motion=True,
                save_scan_history=False,
                dietary_allergens=["Peanuts", "Milk"],
            ),
            current_user=user_a,
            db=db,
        )
        reloaded = get_my_settings(current_user=user_a, db=db)
        assert_test(
            reloaded.language == "hi-IN"
            and reloaded.speech_speed == 1.25
            and reloaded.large_text is True
            and reloaded.reduced_motion is True
            and reloaded.save_scan_history is False
            and reloaded.full_name == "Shopper A Updated"
            and "Peanuts" in reloaded.dietary_allergens,
            "Settings, language selection, accessibility, account name, and privacy controls persist"
        )

        # 4. Privacy control: save_scan_history=False blocks saving new scans
        blocked_save = save_scan_history(
            ScanHistoryCreate(scan_type="recognition", product_name="Secret Item"),
            current_user=user_a,
            db=db,
        )
        assert_test(blocked_save.saved is False and "disabled" in (blocked_save.reason or "").lower(),
                    "Privacy control disables saving new scan history when turned off")

        # 5. Delete single item and clear history
        del_msg = delete_scan_history_item(rec_id, current_user=user_a, db=db)
        assert_test("deleted" in del_msg.message.lower(), "Deletes single scan history record")
        save_scan_history(ScanHistoryCreate(scan_type="ocr", product_name="Temp"), current_user=user_b, db=db)
        clear_all_scan_history(current_user=user_b, db=db)
        assert_test(list_scan_history(current_user=user_b, db=db).total == 0, "Clears all history for owning user")

        # 6. Admin authorization check
        user_blocked = False
        try:
            require_admin(user_a)
        except HTTPException as exc:
            user_blocked = exc.status_code == 403
        guest_blocked = False
        try:
            require_admin(guest_u)
        except HTTPException as exc:
            guest_blocked = exc.status_code == 403
        assert_test(user_blocked and guest_blocked, "Blocks non-admin user and guest from admin resources (403)")
        assert_test(require_admin(admin_u).role == "admin", "Allows verified admin user")

        # 7. Support feedback & error reporting + Admin management
        fb = submit_feedback(
            FeedbackCreate(category="accessibility", subject="Contrast check", message="Great focus ring!", rating=5),
            current_user=user_a,
            db=db,
        )
        err = submit_error_report(
            ErrorReportCreate(module="OCR", severity="medium", message="Camera timeout during test"),
            current_user=user_a,
            db=db,
        )
        stats = get_admin_usage_stats(admin_user=admin_u, db=db)
        assert_test(stats.total_users >= 4 and stats.total_feedback >= 1 and stats.total_error_reports >= 1,
                    "Admin usage statistics reflect real database counts")

        all_users = list_all_users(admin_user=admin_u, db=db)
        assert_test(any(u.email == user_b.email for u in all_users), "Admin can list user accounts")

        toggled = update_user_account(user_b.id, AdminUserUpdate(is_active=False), admin_user=admin_u, db=db)
        assert_test(toggled.is_active is False, "Admin can deactivate user account")

        fb_upd = update_feedback_status(fb.id, FeedbackAdminUpdate(status="resolved", admin_notes="Verified"), admin_user=admin_u, db=db)
        err_upd = update_error_report_status(err.id, ErrorReportStatusUpdate(status="resolved"), admin_user=admin_u, db=db)
        assert_test(fb_upd.status == "resolved" and fb_upd.admin_notes == "Verified" and err_upd.status == "resolved",
                    "Admin can manage and resolve feedback and error reports")

    finally:
        db.close()

    print(f"\nBACKEND MODULE 9 TEST RESULTS: {passed} passed, {failed} failed")
    if failed > 0:
        sys.exit(1)

if __name__ == "__main__":
    run_module9_tests()
