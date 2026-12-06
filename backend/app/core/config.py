from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List, Optional
import os

class Settings(BaseSettings):
    APP_NAME: str = "VisionRetail API"
    VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    SERVE_FRONTEND: bool = False
    API_V1_STR: str = "/api/v1"
    
    # CORS Configuration
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]
    
    # Database Configuration (PostgreSQL default with SQLite fallback)
    DATABASE_URL: str = "sqlite:///./visionretail.db"
    
    # Security & JWT Tokens
    SECRET_KEY: str = "visionretail_super_secret_development_key_change_in_production_123456789"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 # 24 hours
    DEFAULT_ADMIN_EMAIL: str = "admin@visionretail.local"
    DEFAULT_ADMIN_PASSWORD: Optional[str] = None
    
    # AI Service Adapter Configuration (Backend-only secrets)
    AI_MOCK_FALLBACK: bool = True
    YOLO_MODEL_PATH: Optional[str] = None
    VLM_PROVIDER: str = "auto"  # "auto", "gemini", "openai", "placeholder"
    GEMINI_API_KEY: Optional[str] = None
    GEMINI_MODEL: str = "gemini-3.5-flash-lite"
    OPENAI_API_KEY: Optional[str] = None
    OCR_PROVIDER: str = "auto"  # "auto", "tesseract", "ocr_space", "placeholder"
    OCR_API_KEY: Optional[str] = None
    TESSERACT_CMD: Optional[str] = None
    VISION_CONFIDENCE_THRESHOLD: float = 0.60
    MAX_IMAGE_SIZE_MB: int = 10
    
    model_config = SettingsConfigDict(
        env_file=os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), ".env"),
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()

if (
    settings.ENVIRONMENT.lower() == "production"
    and settings.SECRET_KEY == "visionretail_super_secret_development_key_change_in_production_123456789"
):
    raise RuntimeError("Set a unique SECRET_KEY before starting VisionRetail in production.")
