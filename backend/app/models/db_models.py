import datetime
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, Text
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

class CivicGrievance(Base):
    __tablename__ = "civic_grievances"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    ticket_id = Column(String(64), unique=True, index=True, nullable=False)
    raw_audio_transcript = Column(Text, nullable=False)
    language_code = Column(String(16), default="hi-IN")
    citizen_name = Column(String(128), default="Citizen")
    phone_number = Column(String(32), default="")
    location_address = Column(String(256), default="")
    department = Column(String(128), nullable=False)
    category = Column(String(128), nullable=False)
    urgency = Column(String(32), default="High")
    formal_description = Column(Text, nullable=False)
    spoken_response = Column(Text, nullable=False)
    status = Column(String(64), default="Assigned to Field Engineer")
    sla_hours = Column(Integer, default=48)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
