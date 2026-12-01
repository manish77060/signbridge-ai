from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text
from backend.app.database import get_db
from backend.app.services.model_service import model_service
from backend.app.schemas.pydantic_schemas import ModelInfoResponse

router = APIRouter(tags=["Health & Model Info"])

@router.get("/health")
def check_health(db: Session = Depends(get_db)):
    db_ok = True
    try:
        db.execute(text("SELECT 1"))
    except Exception:
        db_ok = False

    return {
        "status": "healthy" if (model_service.is_loaded and db_ok) else "degraded",
        "service": "SignBridge AI Backend",
        "version": "2.0.0",
        "event": "AI Impact Expo 2026 – Galgotias University",
        "model_loaded": model_service.is_loaded,
        "database_connected": db_ok,
        "vocabulary_count": len(model_service.classes)
    }

@router.get("/model/info", response_model=ModelInfoResponse)
def get_model_info():
    return model_service.get_info()
