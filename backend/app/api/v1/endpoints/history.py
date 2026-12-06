import json
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.api.deps import get_current_user
from backend.app.models.user import User
from backend.app.models.preferences import ScanHistoryRecord
from backend.app.schemas.module9 import (
    ScanHistoryCreate,
    ScanHistoryItemOut,
    ScanHistoryListResponse,
    ScanHistorySaveResponse,
)
from backend.app.schemas.user import MessageResponse
from backend.app.services.preferences_service import get_or_create_user_settings

router = APIRouter()

def _to_history_out(rec: ScanHistoryRecord) -> ScanHistoryItemOut:
    return ScanHistoryItemOut(
        id=rec.id,
        user_id=rec.user_id,
        scan_type=rec.scan_type,
        product_name=rec.product_name,
        category=rec.category,
        summary=rec.summary,
        details=rec.get_details(),
        is_simulated=rec.is_simulated,
        scanned_at=rec.scanned_at,
    )

@router.get("/", response_model=ScanHistoryListResponse)
def list_scan_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Retrieves previously scanned products belonging strictly to the authenticated user.
    """
    prefs = get_or_create_user_settings(db, current_user.id)
    records = (
        db.query(ScanHistoryRecord)
        .filter(ScanHistoryRecord.user_id == current_user.id)
        .order_by(ScanHistoryRecord.scanned_at.desc(), ScanHistoryRecord.id.desc())
        .all()
    )
    return ScanHistoryListResponse(
        total=len(records),
        save_scan_history_enabled=prefs.save_scan_history,
        items=[_to_history_out(r) for r in records],
    )

@router.post("/", response_model=ScanHistorySaveResponse, status_code=status.HTTP_201_CREATED)
def save_scan_history(
    payload: ScanHistoryCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Saves a scanned product record for the authenticated user, honoring their
    privacy preference (`save_scan_history`).
    """
    prefs = get_or_create_user_settings(db, current_user.id)
    if not prefs.save_scan_history:
        return ScanHistorySaveResponse(
            saved=False,
            reason="Scan history saving is disabled in your privacy settings.",
            item=None,
        )

    rec = ScanHistoryRecord(
        user_id=current_user.id,
        scan_type=payload.scan_type,
        product_name=payload.product_name.strip(),
        category=payload.category,
        summary=payload.summary,
        details_json=json.dumps(payload.details or {}),
        is_simulated=payload.is_simulated,
        scanned_at=datetime.now(timezone.utc),
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)

    return ScanHistorySaveResponse(
        saved=True,
        reason=None,
        item=_to_history_out(rec),
    )

@router.get("/{record_id}", response_model=ScanHistoryItemOut)
def get_scan_history_detail(
    record_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Retrieves full scan details for a single history entry owned by the current user.
    Prevents unauthorized cross-user access.
    """
    rec = db.query(ScanHistoryRecord).filter(ScanHistoryRecord.id == record_id).first()
    if not rec:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Scan history record not found.",
        )
    if rec.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to view another user's scan history.",
        )
    return _to_history_out(rec)

@router.delete("/{record_id}", response_model=MessageResponse)
def delete_scan_history_item(
    record_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Deletes a single scan history entry owned by the current user.
    """
    rec = db.query(ScanHistoryRecord).filter(ScanHistoryRecord.id == record_id).first()
    if not rec:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Scan history record not found.",
        )
    if rec.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to delete another user's scan history.",
        )
    db.delete(rec)
    db.commit()
    return MessageResponse(message="Scan history entry deleted successfully.")

@router.delete("/", response_model=MessageResponse)
def clear_all_scan_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Deletes all scan history records belonging strictly to the current user.
    """
    deleted_count = (
        db.query(ScanHistoryRecord)
        .filter(ScanHistoryRecord.user_id == current_user.id)
        .delete()
    )
    db.commit()
    return MessageResponse(
        message=f"Cleared {deleted_count} scan history record(s) for your account."
    )
