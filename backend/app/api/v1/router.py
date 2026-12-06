from fastapi import APIRouter
from backend.app.api.v1.endpoints import (
    health,
    auth,
    dashboard,
    voice,
    recognition,
    ocr,
    products,
    history,
    settings,
    admin,
)

api_router = APIRouter()
api_router.include_router(health.router, prefix="", tags=["Health"])
api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["Dashboard"])
api_router.include_router(voice.router, prefix="/voice", tags=["Voice Assistant"])
api_router.include_router(recognition.router, prefix="/recognition", tags=["Product Recognition"])
api_router.include_router(ocr.router, prefix="/ocr", tags=["OCR Smart Label Reader"])
api_router.include_router(products.router, prefix="/products", tags=["Product Search & Comparison"])
api_router.include_router(history.router, prefix="/history", tags=["Scan History"])
api_router.include_router(settings.router, prefix="/settings", tags=["User Settings & Privacy"])
api_router.include_router(admin.router, prefix="/admin", tags=["Admin Dashboard"])
api_router.include_router(admin.support_router, prefix="/support", tags=["Feedback & Error Reports"])
