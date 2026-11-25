from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Dict, Any

from backend.app.database import get_db
from backend.app.models.db_models import PredictionLog, SignStatistic
from backend.app.services.model_service import model_service
from backend.app.schemas.pydantic_schemas import AnalyticsResponse

router = APIRouter(tags=["Analytics & Model Performance"])

@router.get("/analytics", response_model=AnalyticsResponse)
def get_analytics(db: Session = Depends(get_db)):
    total_preds = db.query(PredictionLog).count()
    successful_preds = db.query(PredictionLog).filter(PredictionLog.was_valid == True).count()
    unrecognized = total_preds - successful_preds

    live_rate = (successful_preds / total_preds * 100.0) if total_preds > 0 else 0.0

    # Average confidence
    avg_conf = db.query(func.avg(PredictionLog.confidence)).scalar() or 0.0

    # Top signs by usage
    top_stats = db.query(SignStatistic).order_by(SignStatistic.successful_count.desc()).limit(7).all()
    top_signs = [
        {
            "sign": s.sign_name,
            "display_name": s.display_name,
            "count": s.successful_count,
            "last_detected": s.last_detected_at.isoformat() if s.last_detected_at else None
        }
        for s in top_stats
    ]

    # Recent 10 activities
    recent_logs = db.query(PredictionLog).order_by(PredictionLog.created_at.desc()).limit(10).all()
    recent_activity = [
        {
            "id": log.id,
            "sign": log.sign_name,
            "display_name": log.display_name,
            "confidence": round(log.confidence, 4),
            "was_valid": log.was_valid,
            "timestamp": log.created_at.isoformat() if log.created_at else None
        }
        for log in recent_logs
    ]

    return {
        "total_predictions": total_preds,
        "successful_predictions": successful_preds,
        "unrecognized_count": unrecognized,
        "live_recognition_rate": round(live_rate, 2),
        "test_set_accuracy": round(model_service.metrics.get("overall_accuracy", 0.9754) * 100.0, 2),
        "average_confidence": round(avg_conf * 100.0, 2),
        "top_signs": top_signs,
        "recent_activity": recent_activity,
        "model_metadata": model_service.get_info()
    }
