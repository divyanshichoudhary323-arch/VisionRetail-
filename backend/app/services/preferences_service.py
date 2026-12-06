import json
from datetime import datetime, timezone
from sqlalchemy.orm import Session

from backend.app.core.config import settings as app_settings
from backend.app.core.security import hash_password
from backend.app.models.user import User
from backend.app.models.preferences import UserSettings, AppErrorReport, UserFeedback

def get_or_create_user_settings(db: Session, user_id: int) -> UserSettings:
    rec = db.query(UserSettings).filter(UserSettings.user_id == user_id).first()
    if not rec:
        rec = UserSettings(
            user_id=user_id,
            language="en-US",
            speech_speed=1.0,
            auto_speak=True,
            high_contrast_focus=True,
            reduced_motion=False,
            large_text=False,
            save_scan_history=True,
            share_anonymous_diagnostics=False,
            dietary_allergens_json=json.dumps([]),
            updated_at=datetime.now(timezone.utc),
        )
        db.add(rec)
        db.commit()
        db.refresh(rec)
    return rec

def ensure_default_admin_and_support_data(db: Session) -> None:
    """
    Seeds a default admin account in development if no admin exists yet,
    and ensures initial diagnostic/feedback items are present if empty.
    Passwords are always stored as PBKDF2 hashes.
    """
    admin_exists = db.query(User).filter(User.role == "admin").first()
    if not admin_exists and app_settings.DEFAULT_ADMIN_EMAIL and app_settings.DEFAULT_ADMIN_PASSWORD:
        existing_by_email = db.query(User).filter(User.email == app_settings.DEFAULT_ADMIN_EMAIL.lower()).first()
        if existing_by_email:
            existing_by_email.role = "admin"
            db.commit()
        else:
            admin_user = User(
                email=app_settings.DEFAULT_ADMIN_EMAIL.lower(),
                hashed_password=hash_password(app_settings.DEFAULT_ADMIN_PASSWORD),
                full_name="VisionRetail System Admin",
                role="admin",
                is_active=True,
                created_at=datetime.now(timezone.utc),
            )
            db.add(admin_user)
            db.commit()

    if db.query(AppErrorReport).count() == 0:
        db.add(
            AppErrorReport(
                module="OCR Smart Label Reader",
                severity="low",
                message="Sample diagnostic log: Tesseract binary not detected in local container; demo fallback active.",
                status="open",
                created_at=datetime.now(timezone.utc),
            )
        )
        db.commit()

    if db.query(UserFeedback).count() == 0:
        db.add(
            UserFeedback(
                user_email="accessibility.tester@visionretail.local",
                category="accessibility",
                subject="Screen reader focus announcement check",
                message="Cyan focus outlines and polite ARIA announcements work smoothly on mobile and desktop.",
                rating=5,
                status="new",
                created_at=datetime.now(timezone.utc),
            )
        )
        db.commit()
