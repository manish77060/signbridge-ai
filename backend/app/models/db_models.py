import datetime
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime
from backend.app.database import Base

class PredictionLog(Base):
    __tablename__ = "prediction_logs"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    sign_name = Column(String(64), index=True, nullable=False)
    display_name = Column(String(64), nullable=False)
    confidence = Column(Float, nullable=False)
    was_valid = Column(Boolean, default=True)
    sentence_context = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class SignStatistic(Base):
    __tablename__ = "sign_statistics"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    sign_name = Column(String(64), unique=True, index=True, nullable=False)
    display_name = Column(String(64), nullable=False)
    total_count = Column(Integer, default=0)
    successful_count = Column(Integer, default=0)
    last_detected_at = Column(DateTime, default=datetime.datetime.utcnow)
