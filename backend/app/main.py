import os
from fastapi import FastAPI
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

# Mount frontend build if available for seamless full-stack deployment
FRONTEND_DIST = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "frontend", "dist"))
if os.path.exists(FRONTEND_DIST):
    app.mount("/assets", StaticFiles(directory=os.path.join(FRONTEND_DIST, "assets")), name="static_assets")
    from fastapi.responses import FileResponse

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
