from pydantic import BaseModel
from datetime import datetime

class HealthResponse(BaseModel):
    status: str
    app_name: str
    version: str
    environment: str
    timestamp: datetime
    module: str
    database_status: str
