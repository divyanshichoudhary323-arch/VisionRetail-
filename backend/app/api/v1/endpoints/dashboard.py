from fastapi import APIRouter, Depends
from datetime import datetime, timezone, timedelta
from typing import List

from backend.app.models.user import User
from backend.app.api.deps import get_current_user
from backend.app.schemas.dashboard import DashboardSummaryResponse, RecentActivityItem, SystemStatus

router = APIRouter()

@router.get("/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(current_user: User = Depends(get_current_user)):
    """
    Returns dashboard overview data, personalized welcome information,
    recent scan activity, and system component readiness.
    """
    now = datetime.now(timezone.utc)
    
    # If standard user, provide sample recent activities demonstration;
    # if fresh guest or user with 0 scans, can be populated or empty.
    # We will provide an option to test both empty state and populated state.
    is_guest = current_user.role == "guest"
    
    sample_activities: List[RecentActivityItem] = []
    
    # For registered demo user, include recent scans; guests start clean or with 1 sample
    if not is_guest:
        sample_activities = [
            RecentActivityItem(
                id="scan-001",
                product_name="Organic Oat Milk (Unsweetened)",
                category="Dairy Alternative",
                timestamp=now - timedelta(minutes=24),
                expiry_date="2026-12-18",
                allergens=["Gluten (trace)"],
                price="$3.89",
                confidence=0.96,
                status="verified"
            ),
            RecentActivityItem(
                id="scan-002",
                product_name="Roasted Salted Almonds 200g",
                category="Snacks & Nuts",
                timestamp=now - timedelta(hours=2, minutes=15),
                expiry_date="2027-04-10",
                allergens=["Tree Nuts"],
                price="$4.50",
                confidence=0.98,
                status="warning"
            ),
            RecentActivityItem(
                id="scan-003",
                product_name="Greek Low-Fat Yogurt Plain",
                category="Dairy",
                timestamp=now - timedelta(days=1),
                expiry_date="2026-12-05",
                allergens=["Milk / Lactose"],
                price="$2.29",
                confidence=0.94,
                status="verified"
            ),
        ]

    return DashboardSummaryResponse(
        user_name=current_user.full_name,
        role=current_user.role,
        email=current_user.email,
        total_scans=len(sample_activities),
        saved_favorites=2 if not is_guest else 0,
        dietary_alerts_active=1 if not is_guest else 0,
        system_status=SystemStatus(
            ai_vision="ready",
            ocr_engine="ready",
            voice_assistant="ready",
            database="connected"
        ),
        recent_activities=sample_activities
    )
