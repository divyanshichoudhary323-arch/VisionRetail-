from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime

# --- History Schemas ---

class ScanHistoryCreate(BaseModel):
    scan_type: str = Field("recognition", description="recognition | ocr")
    product_name: str = Field(..., min_length=1, max_length=255)
    category: Optional[str] = None
    summary: Optional[str] = None
    details: Optional[Dict[str, Any]] = None
    is_simulated: bool = False

class ScanHistoryItemOut(BaseModel):
    id: int
    user_id: int
    scan_type: str
    product_name: str
    category: Optional[str] = None
    summary: Optional[str] = None
    details: Dict[str, Any] = {}
    is_simulated: bool
    scanned_at: datetime

class ScanHistorySaveResponse(BaseModel):
    saved: bool
    reason: Optional[str] = None
    item: Optional[ScanHistoryItemOut] = None

class ScanHistoryListResponse(BaseModel):
    total: int
    save_scan_history_enabled: bool
    items: List[ScanHistoryItemOut] = []

# --- Settings Schemas ---

class UserSettingsOut(BaseModel):
    user_id: int
    email: str
    full_name: str
    role: str
    language: str
    voice_name: Optional[str] = None
    speech_speed: float
    auto_speak: bool
    high_contrast_focus: bool
    reduced_motion: bool
    large_text: bool
    save_scan_history: bool
    share_anonymous_diagnostics: bool
    dietary_allergens: List[str] = []
    updated_at: Optional[datetime] = None

class UserSettingsUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=255)
    language: Optional[str] = Field(None, pattern=r"^(en-US|en-IN|hi-IN)$")
    voice_name: Optional[str] = None
    speech_speed: Optional[float] = Field(None, ge=0.5, le=2.0)
    auto_speak: Optional[bool] = None
    high_contrast_focus: Optional[bool] = None
    reduced_motion: Optional[bool] = None
    large_text: Optional[bool] = None
    save_scan_history: Optional[bool] = None
    share_anonymous_diagnostics: Optional[bool] = None
    dietary_allergens: Optional[List[str]] = None

# --- Error Reports & Feedback Schemas ---

class ErrorReportCreate(BaseModel):
    module: str = Field(..., min_length=2, max_length=100)
    severity: str = Field("medium", pattern=r"^(low|medium|high|critical)$")
    message: str = Field(..., min_length=3, max_length=2000)

class ErrorReportOut(BaseModel):
    id: int
    user_id: Optional[int] = None
    module: str
    severity: str
    message: str
    status: str
    created_at: datetime

class ErrorReportStatusUpdate(BaseModel):
    status: str = Field(..., pattern=r"^(open|investigating|resolved)$")

class FeedbackCreate(BaseModel):
    category: str = Field("general", pattern=r"^(accessibility|bug|feature|general)$")
    subject: str = Field(..., min_length=2, max_length=255)
    message: str = Field(..., min_length=3, max_length=3000)
    rating: Optional[int] = Field(None, ge=1, le=5)

class FeedbackOut(BaseModel):
    id: int
    user_id: Optional[int] = None
    user_email: Optional[str] = None
    category: str
    subject: str
    message: str
    rating: Optional[int] = None
    status: str
    admin_notes: Optional[str] = None
    created_at: datetime

class FeedbackAdminUpdate(BaseModel):
    status: str = Field(..., pattern=r"^(new|reviewed|resolved)$")
    admin_notes: Optional[str] = None

# --- Admin Dashboard Schemas ---

class AdminUserOut(BaseModel):
    id: int
    email: str
    full_name: str
    role: str
    is_active: bool
    created_at: Optional[datetime] = None
    last_login: Optional[datetime] = None

class AdminUserUpdate(BaseModel):
    role: Optional[str] = Field(None, pattern=r"^(user|guest|admin)$")
    is_active: Optional[bool] = None

class AdminStatsResponse(BaseModel):
    total_users: int
    registered_users: int
    guest_users: int
    admin_users: int
    active_users: int
    total_scan_history: int
    total_catalog_products: int
    open_error_reports: int
    total_error_reports: int
    pending_feedback: int
    total_feedback: int
