from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import datetime

from backend.app.database import get_db
from backend.app.schemas.pydantic_schemas import PredictRequest, PredictResponse
from backend.app.services.model_service import model_service
from backend.app.models.db_models import PredictionLog, SignStatistic

router = APIRouter(tags=["Real-Time Prediction"])

@router.post("/predict", response_model=PredictResponse)
def predict_gesture(request: PredictRequest, db: Session = Depends(get_db)):
    if len(request.landmarks) != 21:
        raise HTTPException(status_code=400, detail="Exactly 21 landmarks are required.")

    result = model_service.predict(
        landmarks=request.landmarks,
        confidence_threshold=request.confidence_threshold or 0.65
    )

    # Persist log asynchronously / transactionally
    try:
        log = PredictionLog(
            sign_name=result["sign"],
            display_name=result["display_name"],
            confidence=result["confidence"],
            was_valid=result["is_valid"]
        )
        db.add(log)

        if result["is_valid"]:
            stat = db.query(SignStatistic).filter(SignStatistic.sign_name == result["sign"]).first()
            if not stat:
                stat = SignStatistic(
                    sign_name=result["sign"],
                    display_name=result["display_name"],
                    total_count=1,
                    successful_count=1,
                    last_detected_at=datetime.datetime.utcnow()
                )
                db.add(stat)
            else:
                stat.total_count += 1
                stat.successful_count += 1
                stat.last_detected_at = datetime.datetime.utcnow()
        
        db.commit()
    except Exception as e:
        db.rollback()
        # Non-fatal error for logging
        print(f"[Predict Route] Warning logging prediction: {e}")

    return result

@router.post("/predict/reset")
def reset_temporal_smoothing():
    """Resets the rolling prediction buffer for a fresh gesture stream"""
    model_service.reset_smoothing()
    return {"status": "smoothing buffer reset"}
