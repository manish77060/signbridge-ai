import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from backend.app.database import engine, Base
from backend.app.routes import health, predict, vocabulary, analytics, history, civic

# Initialize database schema
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="SignBridge AI & Jan-Awaaz – Voice-First & ISL Systems",
    description="Real-Time Indian Sign Language & Voice-First Civic Grievance System for India.",
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS Middleware configured via CORS_ORIGINS env var
cors_origins_raw = os.getenv("CORS_ORIGINS", "*").strip()
allow_origins = [o.strip() for o in cors_origins_raw.split(",") if o.strip()] if cors_origins_raw else ["*"]
allow_credentials = "*" not in allow_origins

app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins,
    allow_credentials=allow_credentials,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API Routers
app.include_router(health.router, prefix="/api")
app.include_router(civic.router, prefix="/api")
app.include_router(predict.router, prefix="/api")
app.include_router(vocabulary.router, prefix="/api")
app.include_router(analytics.router, prefix="/api")
app.include_router(history.router, prefix="/api")

# Mount artifacts directory for serving confusion matrix and charts
ARTIFACTS_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "artifacts"))
if os.path.exists(ARTIFACTS_DIR):
    app.mount("/artifacts", StaticFiles(directory=ARTIFACTS_DIR), name="artifacts")

# Mount frontend build & static assets if available
FRONTEND_DIST = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "frontend", "dist"))
PUBLIC_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "frontend", "public"))

# Mount signs directory
signs_dir = os.path.join(FRONTEND_DIST, "signs") if os.path.exists(os.path.join(FRONTEND_DIST, "signs")) else os.path.join(PUBLIC_DIR, "signs")
if os.path.exists(signs_dir):
    app.mount("/signs", StaticFiles(directory=signs_dir), name="signs")

if os.path.exists(FRONTEND_DIST):
    assets_dir = os.path.join(FRONTEND_DIST, "assets")
    if os.path.exists(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="static_assets")

    from fastapi.responses import FileResponse

    def _resolve_chart_path(filename: str) -> str:
        dist_path = os.path.join(FRONTEND_DIST, filename)
        if os.path.isfile(dist_path):
            return dist_path
        artifact_path = os.path.join(ARTIFACTS_DIR, filename)
        if os.path.isfile(artifact_path):
            return artifact_path
        raise HTTPException(status_code=404, detail=f"{filename} not found")

    @app.get("/confusion_matrix.png")
    def serve_cm():
        return FileResponse(_resolve_chart_path("confusion_matrix.png"))

    @app.get("/class_performance.png")
    def serve_cp():
        return FileResponse(_resolve_chart_path("class_performance.png"))

    @app.get("/")
    def serve_frontend_root():
        return FileResponse(os.path.join(FRONTEND_DIST, "index.html"))

    @app.get("/app-info")
    def app_info():
        return {
            "project": "SignBridge AI",
            "description": "Real-Time Indian Sign Language (ISL) Recognition and Translation System",
            "event": "AI Impact Expo 2026 – Galgotias University",
            "department": "Department of Artificial Intelligence & Machine Learning",
            "team": [
                "Manmohan Singh",
                "Manish Yadav",
                "Priyanshu Pandey",
                "Shweta Priya"
            ],
            "api_docs": "/docs",
            "health_check": "/api/health"
        }

    # SPA catch-all fallback for client-side routes
    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        if full_path == "api" or full_path.startswith("api/") or full_path in ("docs", "redoc", "openapi.json"):
            raise HTTPException(status_code=404, detail="Endpoint not found")
        file_path = os.path.abspath(os.path.join(FRONTEND_DIST, full_path))
        if file_path.startswith(FRONTEND_DIST + os.sep) and os.path.isfile(file_path):
            return FileResponse(file_path)
        return FileResponse(os.path.join(FRONTEND_DIST, "index.html"))
else:
    @app.get("/")
    def root():
        return {
            "project": "SignBridge AI",
            "description": "Real-Time Indian Sign Language (ISL) Recognition and Translation System",
            "event": "AI Impact Expo 2026 – Galgotias University",
            "department": "Department of Artificial Intelligence & Machine Learning",
            "team": [
                "Manmohan Singh",
                "Manish Yadav",
                "Priyanshu Pandey",
                "Shweta Priya"
            ],
            "api_docs": "/docs",
            "health_check": "/api/health"
        }

if __name__ == "__main__":
    import uvicorn
    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", "8000"))
    reload_enabled = os.getenv("UVICORN_RELOAD", "false").lower() == "true"
    uvicorn.run("backend.app.main:app", host=host, port=port, reload=reload_enabled)
