from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

class RecentActivityItem(BaseModel):
    id: str
    product_name: str
    category: str
    timestamp: datetime
    expiry_date: Optional[str] = None
    allergens: List[str] = []
    price: Optional[str] = None
    confidence: Optional[float] = None
    status: str = "verified" # verified, warning, low_confidence

class SystemStatus(BaseModel):
    ai_vision: str = "ready"
    ocr_engine: str = "ready"
    voice_assistant: str = "ready"
    database: str = "connected"

class DashboardSummaryResponse(BaseModel):
    user_name: str
    role: str
    email: str
    total_scans: int
    saved_favorites: int
    dietary_alerts_active: int
    system_status: SystemStatus
    recent_activities: List[RecentActivityItem] = []
