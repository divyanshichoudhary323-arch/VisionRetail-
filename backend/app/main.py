from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from backend.app.core.config import settings
from backend.app.core.database import engine, Base, SessionLocal
from backend.app.models import user, product, preferences # noqa: F401
from backend.app.api.v1.router import api_router
from backend.app.services.preferences_service import ensure_default_admin_and_support_data

# Ensure tables are created and default dev admin is initialized
Base.metadata.create_all(bind=engine)
with SessionLocal() as _init_db:
    ensure_default_admin_and_support_data(_init_db)

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.VERSION,
    description="VisionRetail Backend API - AI-Powered Visual Assistant for Visually Impaired Shoppers",
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    docs_url=f"{settings.API_V1_STR}/docs",
    redoc_url=f"{settings.API_V1_STR}/redoc",
)

# Setup CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API v1 Router
app.include_router(api_router, prefix=settings.API_V1_STR)

FRONTEND_DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if settings.SERVE_FRONTEND and (FRONTEND_DIST / "assets").is_dir():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIST / "assets"), name="frontend-assets")

@app.get("/")
def root():
    if settings.SERVE_FRONTEND and (FRONTEND_DIST / "index.html").is_file():
        return FileResponse(FRONTEND_DIST / "index.html")
    return {
        "message": "Welcome to VisionRetail API",
        "docs": f"{settings.API_V1_STR}/docs",
        "health": f"{settings.API_V1_STR}/health"
    }

@app.get("/{full_path:path}", include_in_schema=False)
def serve_frontend(full_path: str):
    """Serve the built React app for browser routes in single-service deployments."""
    if not settings.SERVE_FRONTEND:
        raise HTTPException(status_code=404, detail="Not found")
    if full_path.startswith(("api/", "docs", "redoc", "openapi.json")):
        raise HTTPException(status_code=404, detail="Not found")
    requested = (FRONTEND_DIST / full_path).resolve()
    if FRONTEND_DIST.resolve() not in requested.parents:
        raise HTTPException(status_code=404, detail="Not found")
    if requested.is_file():
        return FileResponse(requested)
    if (FRONTEND_DIST / "index.html").is_file():
        return FileResponse(FRONTEND_DIST / "index.html")
    raise HTTPException(status_code=404, detail="Not found")
