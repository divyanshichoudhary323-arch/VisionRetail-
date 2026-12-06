from fastapi import APIRouter
from datetime import datetime, timezone
from backend.app.core.config import settings
from backend.app.core.database import check_db_connection
from backend.app.schemas.health import HealthResponse

router = APIRouter()

@router.get("/health", response_model=HealthResponse, tags=["Health"])
def get_health():
    """
    Health check endpoint verifying system responsiveness, version, and database status.
    """
    db_ok = check_db_connection()
    return HealthResponse(
        status="healthy",
        app_name=settings.APP_NAME,
        version=settings.VERSION,
        environment=settings.ENVIRONMENT,
        timestamp=datetime.now(timezone.utc),
        module="Module 1: Project Setup and Design System",
        database_status="connected" if db_ok else "unreachable"
    )
