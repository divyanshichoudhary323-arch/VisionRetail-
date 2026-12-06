from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.api.deps import get_current_user, require_admin
from backend.app.models.user import User
from backend.app.models.product import ScannedProduct
from backend.app.models.preferences import ScanHistoryRecord, AppErrorReport, UserFeedback
from backend.app.schemas.module9 import (
    AdminStatsResponse,
    AdminUserOut,
    AdminUserUpdate,
    ErrorReportCreate,
    ErrorReportOut,
    ErrorReportStatusUpdate,
    FeedbackCreate,
    FeedbackOut,
    FeedbackAdminUpdate,
)
from backend.app.services.preferences_service import ensure_default_admin_and_support_data

router = APIRouter()
support_router = APIRouter()

# --- User / Shopper Support Submission Endpoints ---

@support_router.post("/feedback", response_model=FeedbackOut, status_code=status.HTTP_201_CREATED)
def submit_feedback(
    payload: FeedbackCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Allows an authenticated user or guest to submit accessibility or product feedback."""
    rec = UserFeedback(
        user_id=current_user.id,
        user_email=current_user.email,
        category=payload.category,
        subject=payload.subject.strip(),
        message=payload.message.strip(),
        rating=payload.rating,
        status="new",
        created_at=datetime.now(timezone.utc),
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return FeedbackOut(
        id=rec.id,
        user_id=rec.user_id,
        user_email=rec.user_email,
        category=rec.category,
        subject=rec.subject,
        message=rec.message,
        rating=rec.rating,
        status=rec.status,
        admin_notes=rec.admin_notes,
        created_at=rec.created_at,
    )

@support_router.post("/error-report", response_model=ErrorReportOut, status_code=status.HTTP_201_CREATED)
def submit_error_report(
    payload: ErrorReportCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Allows reporting an application error for admin diagnostics."""
    rec = AppErrorReport(
        user_id=current_user.id,
        module=payload.module.strip(),
        severity=payload.severity,
        message=payload.message.strip(),
        status="open",
        created_at=datetime.now(timezone.utc),
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return ErrorReportOut(
        id=rec.id,
        user_id=rec.user_id,
        module=rec.module,
        severity=rec.severity,
        message=rec.message,
        status=rec.status,
        created_at=rec.created_at,
    )

# --- Admin-Only Dashboard Endpoints (Strict require_admin Enforcement) ---

@router.get("/stats", response_model=AdminStatsResponse)
def get_admin_usage_stats(
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    ensure_default_admin_and_support_data(db)
    total_users = db.query(User).count()
    reg_users = db.query(User).filter(User.role == "user").count()
    guest_users = db.query(User).filter(User.role == "guest").count()
    admin_users = db.query(User).filter(User.role == "admin").count()
    active_users = db.query(User).filter(User.is_active == True).count()  # noqa: E712

    total_history = db.query(ScanHistoryRecord).count()
    total_products = db.query(ScannedProduct).count()
    total_errors = db.query(AppErrorReport).count()
    open_errors = db.query(AppErrorReport).filter(AppErrorReport.status != "resolved").count()
    total_fb = db.query(UserFeedback).count()
    pending_fb = db.query(UserFeedback).filter(UserFeedback.status != "resolved").count()

    return AdminStatsResponse(
        total_users=total_users,
        registered_users=reg_users,
        guest_users=guest_users,
        admin_users=admin_users,
        active_users=active_users,
        total_scan_history=total_history,
        total_catalog_products=total_products,
        open_error_reports=open_errors,
        total_error_reports=total_errors,
        pending_feedback=pending_fb,
        total_feedback=total_fb,
    )

@router.get("/users", response_model=List[AdminUserOut])
def list_all_users(
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    users = db.query(User).order_by(User.id.desc()).all()
    return [
        AdminUserOut(
            id=u.id,
            email=u.email,
            full_name=u.full_name,
            role=u.role,
            is_active=u.is_active,
            created_at=u.created_at,
            last_login=u.last_login,
        )
        for u in users
    ]

@router.patch("/users/{user_id}", response_model=AdminUserOut)
def update_user_account(
    user_id: int,
    payload: AdminUserUpdate,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    target = db.query(User).filter(User.id == user_id).first()
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    if target.id == admin_user.id:
        if payload.is_active is False:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Administrators cannot deactivate their own active account.",
            )
        if payload.role and payload.role != "admin":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Administrators cannot demote their own admin role.",
            )

    if payload.role is not None:
        target.role = payload.role
    if payload.is_active is not None:
        target.is_active = payload.is_active

    db.commit()
    db.refresh(target)
    return AdminUserOut(
        id=target.id,
        email=target.email,
        full_name=target.full_name,
        role=target.role,
        is_active=target.is_active,
        created_at=target.created_at,
        last_login=target.last_login,
    )

@router.get("/errors", response_model=List[ErrorReportOut])
def list_error_reports(
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    ensure_default_admin_and_support_data(db)
    rows = db.query(AppErrorReport).order_by(AppErrorReport.id.desc()).all()
    return [
        ErrorReportOut(
            id=r.id,
            user_id=r.user_id,
            module=r.module,
            severity=r.severity,
            message=r.message,
            status=r.status,
            created_at=r.created_at,
        )
        for r in rows
    ]

@router.patch("/errors/{error_id}", response_model=ErrorReportOut)
def update_error_report_status(
    error_id: int,
    payload: ErrorReportStatusUpdate,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    rec = db.query(AppErrorReport).filter(AppErrorReport.id == error_id).first()
    if not rec:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Error report not found.")
    rec.status = payload.status
    db.commit()
    db.refresh(rec)
    return ErrorReportOut(
        id=rec.id,
        user_id=rec.user_id,
        module=rec.module,
        severity=rec.severity,
        message=rec.message,
        status=rec.status,
        created_at=rec.created_at,
    )

@router.get("/feedback", response_model=List[FeedbackOut])
def list_user_feedback(
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    ensure_default_admin_and_support_data(db)
    rows = db.query(UserFeedback).order_by(UserFeedback.id.desc()).all()
    return [
        FeedbackOut(
            id=f.id,
            user_id=f.user_id,
            user_email=f.user_email,
            category=f.category,
            subject=f.subject,
            message=f.message,
            rating=f.rating,
            status=f.status,
            admin_notes=f.admin_notes,
            created_at=f.created_at,
        )
        for f in rows
    ]

@router.patch("/feedback/{feedback_id}", response_model=FeedbackOut)
def update_feedback_status(
    feedback_id: int,
    payload: FeedbackAdminUpdate,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    rec = db.query(UserFeedback).filter(UserFeedback.id == feedback_id).first()
    if not rec:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Feedback item not found.")
    rec.status = payload.status
    if payload.admin_notes is not None:
        rec.admin_notes = payload.admin_notes.strip()
    db.commit()
    db.refresh(rec)
    return FeedbackOut(
        id=rec.id,
        user_id=rec.user_id,
        user_email=rec.user_email,
        category=rec.category,
        subject=rec.subject,
        message=rec.message,
        rating=rec.rating,
        status=rec.status,
        admin_notes=rec.admin_notes,
        created_at=rec.created_at,
    )
