import json
from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.api.deps import get_current_user
from backend.app.models.user import User
from backend.app.schemas.module9 import UserSettingsOut, UserSettingsUpdate
from backend.app.services.preferences_service import get_or_create_user_settings

router = APIRouter()

def _build_settings_out(user: User, prefs) -> UserSettingsOut:
    return UserSettingsOut(
        user_id=user.id,
        email=user.email,
        full_name=user.full_name,
        role=user.role,
        language=prefs.language,
        voice_name=prefs.voice_name,
        speech_speed=prefs.speech_speed,
        auto_speak=prefs.auto_speak,
        high_contrast_focus=prefs.high_contrast_focus,
        reduced_motion=prefs.reduced_motion,
        large_text=prefs.large_text,
        save_scan_history=prefs.save_scan_history,
        share_anonymous_diagnostics=prefs.share_anonymous_diagnostics,
        dietary_allergens=prefs.get_allergens(),
        updated_at=prefs.updated_at,
    )

@router.get("/", response_model=UserSettingsOut)
def get_my_settings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Retrieves persisted language, voice, accessibility, account, and privacy settings.
    """
    prefs = get_or_create_user_settings(db, current_user.id)
    return _build_settings_out(current_user, prefs)

@router.put("/", response_model=UserSettingsOut)
def update_my_settings(
    payload: UserSettingsUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Persists updated user preferences and account display name.
    """
    prefs = get_or_create_user_settings(db, current_user.id)

    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    if payload.language is not None:
        prefs.language = payload.language
    if payload.voice_name is not None:
        prefs.voice_name = payload.voice_name
    if payload.speech_speed is not None:
        prefs.speech_speed = payload.speech_speed
    if payload.auto_speak is not None:
        prefs.auto_speak = payload.auto_speak
    if payload.high_contrast_focus is not None:
        prefs.high_contrast_focus = payload.high_contrast_focus
    if payload.reduced_motion is not None:
        prefs.reduced_motion = payload.reduced_motion
    if payload.large_text is not None:
        prefs.large_text = payload.large_text
    if payload.save_scan_history is not None:
        prefs.save_scan_history = payload.save_scan_history
    if payload.share_anonymous_diagnostics is not None:
        prefs.share_anonymous_diagnostics = payload.share_anonymous_diagnostics
    if payload.dietary_allergens is not None:
        prefs.dietary_allergens_json = json.dumps(payload.dietary_allergens)

    prefs.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(prefs)
    db.refresh(current_user)
    return _build_settings_out(current_user, prefs)
