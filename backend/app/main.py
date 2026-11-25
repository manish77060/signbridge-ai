import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from backend.app.database import engine, Base
from backend.app.routes import health, predict, vocabulary, analytics, history

# Initialize SQLite database schema
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="SignBridge AI – Real-Time ISL Recognition System",
    description="Real-Time Indian Sign Language (ISL) Recognition and Translation REST API for AI Impact Expo 2026, Galgotias University.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS Middleware for modern web frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Allows local React Vite dev server
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API Routers
app.include_router(health.router, prefix="/api")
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

    @app.get("/confusion_matrix.png")
    def serve_cm():
        return FileResponse(os.path.join(FRONTEND_DIST, "confusion_matrix.png"))

    @app.get("/class_performance.png")
    def serve_cp():
        return FileResponse(os.path.join(FRONTEND_DIST, "class_performance.png"))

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

    # SPA catch-all fallback for client-side routes (/learn, /analytics, /about)
    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        if full_path.startswith("api/") or full_path == "docs" or full_path == "openapi.json":
            raise HTTPException(status_code=404, detail="Endpoint not found")
        file_path = os.path.join(FRONTEND_DIST, full_path)
        if os.path.exists(file_path) and os.path.isfile(file_path):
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
    uvicorn.run("backend.app.main:app", host="0.0.0.0", port=8000, reload=True)
