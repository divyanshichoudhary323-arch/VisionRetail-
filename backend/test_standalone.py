import sys
from backend.app.main import app

print("Successfully imported FastAPI app:", app.title)
from backend.app.core.config import settings
print("Settings loaded. App:", settings.APP_NAME)
from backend.app.core.database import check_db_connection
print("DB connection check:", check_db_connection())
from backend.app.api.v1.endpoints.health import get_health
res = get_health()
print("Health endpoint direct call result:", res.model_dump())
