from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, Float
from datetime import datetime, timezone
import json
from backend.app.core.database import Base

class ScanHistoryRecord(Base):
    """Stores a user's previously scanned products with strict per-user ownership."""
    __tablename__ = "scan_history"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False, index=True)
    scan_type = Column(String(40), nullable=False, default="recognition")  # recognition | ocr
    product_name = Column(String(255), nullable=False)
    category = Column(String(120), nullable=True)
    summary = Column(Text, nullable=True)
    details_json = Column(Text, nullable=True)
    is_simulated = Column(Boolean, default=False, nullable=False)
    scanned_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    def get_details(self):
        if not self.details_json:
            return {}
        try:
            return json.loads(self.details_json)
        except Exception:
            return {}


class UserSettings(Base):
    """Stores per-user language, voice, accessibility, and privacy preferences."""
    __tablename__ = "user_settings"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, unique=True, nullable=False, index=True)
    language = Column(String(20), nullable=False, default="en-US")
    voice_name = Column(String(200), nullable=True)
    speech_speed = Column(Float, nullable=False, default=1.0)
    auto_speak = Column(Boolean, nullable=False, default=True)
    high_contrast_focus = Column(Boolean, nullable=False, default=True)
    reduced_motion = Column(Boolean, nullable=False, default=False)
    large_text = Column(Boolean, nullable=False, default=False)
    save_scan_history = Column(Boolean, nullable=False, default=True)
    share_anonymous_diagnostics = Column(Boolean, nullable=False, default=False)
    dietary_allergens_json = Column(Text, nullable=True)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    def get_allergens(self):
        if not self.dietary_allergens_json:
            return []
        try:
            return json.loads(self.dietary_allergens_json)
        except Exception:
            return []


class AppErrorReport(Base):
    """Stores application error reports for admin review and resolution."""
    __tablename__ = "error_reports"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=True, index=True)
    module = Column(String(100), nullable=False)
    severity = Column(String(30), nullable=False, default="medium")  # low | medium | high | critical
    message = Column(Text, nullable=False)
    status = Column(String(30), nullable=False, default="open")  # open | investigating | resolved
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)


class UserFeedback(Base):
    """Stores shopper feedback and accessibility issue reports for admin management."""
    __tablename__ = "user_feedback"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=True, index=True)
    user_email = Column(String(255), nullable=True)
    category = Column(String(50), nullable=False, default="general")  # accessibility | bug | feature | general
    subject = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    rating = Column(Integer, nullable=True)
    status = Column(String(30), nullable=False, default="new")  # new | reviewed | resolved
    admin_notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
