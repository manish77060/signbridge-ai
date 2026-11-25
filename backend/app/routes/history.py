from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
import datetime

from backend.app.database import get_db
from backend.app.models.db_models import PredictionLog
from backend.app.schemas.pydantic_schemas import HistoryCreate, HistoryItem

router = APIRouter(tags=["History & Translations"])

@router.get("/history", response_model=List[HistoryItem])
def get_history(limit: int = 50, db: Session = Depends(get_db)):
    logs = db.query(PredictionLog).order_by(PredictionLog.created_at.desc()).limit(limit).all()
    results = []
    for l in logs:
        results.append(HistoryItem(
            id=l.id,
            sign_name=l.sign_name,
            display_name=l.display_name,
            confidence=round(l.confidence, 4),
            was_valid=l.was_valid,
            sentence_context=l.sentence_context,
            created_at=l.created_at.strftime("%Y-%m-%d %H:%M:%S") if l.created_at else ""
        ))
    return results

@router.post("/history", response_model=HistoryItem)
def add_history_entry(entry: HistoryCreate, db: Session = Depends(get_db)):
    log = PredictionLog(
        sign_name=entry.sign_name,
        display_name=entry.display_name,
        confidence=entry.confidence,
        was_valid=entry.was_valid,
        sentence_context=entry.sentence_context,
        created_at=datetime.datetime.utcnow()
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return HistoryItem(
        id=log.id,
        sign_name=log.sign_name,
        display_name=log.display_name,
        confidence=round(log.confidence, 4),
        was_valid=log.was_valid,
        sentence_context=log.sentence_context,
        created_at=log.created_at.strftime("%Y-%m-%d %H:%M:%S") if log.created_at else ""
    )

@router.delete("/history")
def clear_history(db: Session = Depends(get_db)):
    count = db.query(PredictionLog).delete()
    db.commit()
    return {"message": f"Cleared {count} history records successfully"}
