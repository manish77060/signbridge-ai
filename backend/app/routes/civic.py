import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.models.db_models import CivicGrievance
from backend.app.services.civic_nlp_service import CivicNLPService

router = APIRouter(prefix="/civic", tags=["Civic Grievances (Round 2)"])

class VoiceParseRequest(BaseModel):
    transcript: str = Field(..., description="Raw spoken transcript in Hindi, Hinglish, or English")
    language_code: str = Field(default="hi-IN", description="Speech recognition language code")

class GrievanceSubmitRequest(BaseModel):
    ticket_id: str
    raw_audio_transcript: str
    language_code: str = "hi-IN"
    citizen_name: str
    phone_number: str
    location_address: str
    department: str
    category: str
    urgency: str = "High"
    formal_description: str
    spoken_response: str
    sla_hours: int = 48

@router.post("/parse-voice")
async def parse_voice_transcript(req: VoiceParseRequest):
    """
    Parses natural spoken speech into a structured government civic grievance.
    """
    if not req.transcript.strip():
        raise HTTPException(status_code=400, detail="Transcript cannot be empty.")
    
    parsed = await CivicNLPService.parse_grievance_transcript(req.transcript, req.language_code)
    return parsed

@router.post("/submit")
def submit_grievance(req: GrievanceSubmitRequest, db: Session = Depends(get_db)):
    """
    Persists a confirmed voice grievance into the official registry.
    """
    existing = db.query(CivicGrievance).filter(CivicGrievance.ticket_id == req.ticket_id).first()
    if existing:
        # Update existing
        existing.citizen_name = req.citizen_name
        existing.phone_number = req.phone_number
        existing.location_address = req.location_address
        existing.department = req.department
        existing.category = req.category
        existing.urgency = req.urgency
        existing.formal_description = req.formal_description
        existing.spoken_response = req.spoken_response
        existing.sla_hours = req.sla_hours
        db.commit()
        db.refresh(existing)
        record = existing
    else:
        record = CivicGrievance(
            ticket_id=req.ticket_id,
            raw_audio_transcript=req.raw_audio_transcript,
            language_code=req.language_code,
            citizen_name=req.citizen_name,
            phone_number=req.phone_number,
            location_address=req.location_address,
            department=req.department,
            category=req.category,
            urgency=req.urgency,
            formal_description=req.formal_description,
            spoken_response=req.spoken_response,
            status="Assigned to Field Engineer",
            sla_hours=req.sla_hours,
            created_at=datetime.datetime.utcnow()
        )
        db.add(record)
        db.commit()
        db.refresh(record)

    return {
        "status": "success",
        "ticket_id": record.ticket_id,
        "message": "Grievance registered and dispatched to field engineer.",
        "record": {
            "id": record.id,
            "ticket_id": record.ticket_id,
            "citizen_name": record.citizen_name,
            "department": record.department,
            "category": record.category,
            "location_address": record.location_address,
            "urgency": record.urgency,
            "sla_hours": record.sla_hours,
            "formal_description": record.formal_description,
            "spoken_response": record.spoken_response,
            "created_at": record.created_at.isoformat()
        }
    }

@router.get("/tickets")
def list_tickets(db: Session = Depends(get_db)):
    """
    Returns recent civic grievances sorted by newest first.
    """
    tickets = db.query(CivicGrievance).order_by(CivicGrievance.created_at.desc()).limit(20).all()
    return [
        {
            "id": t.id,
            "ticket_id": t.ticket_id,
            "citizen_name": t.citizen_name,
            "phone_number": t.phone_number,
            "location_address": t.location_address,
            "department": t.department,
            "category": t.category,
            "urgency": t.urgency,
            "status": t.status,
            "sla_hours": t.sla_hours,
            "formal_description": t.formal_description,
            "raw_audio_transcript": t.raw_audio_transcript,
            "created_at": t.created_at.isoformat()
        }
        for t in tickets
    ]

@router.get("/samples")
def get_sample_scenarios():
    """
    Provides sample voice inputs for evaluation testing across Indic accents & languages.
    """
    return [
        {
            "title": "⚡ Transformer Failure & Blackout (Hindi)",
            "lang": "hi-IN",
            "lang_label": "हिन्दी",
            "transcript": "Namaste bhaiya, hamare Sector 62 Noida me gali number 4 me bijli ka transformer phat gaya hai aur 2 din se light nahi hai. Mera naam Manish Yadav hai, phone number 9876543210.",
            "expected_dept": "Electricity & Power Board",
            "urgency": "High"
        },
        {
            "title": "🚰 Contaminated Drinking Water (Hinglish)",
            "lang": "hi-IN",
            "lang_label": "Hinglish",
            "transcript": "Hello sir, Laxmi Nagar Block D mein pichle teen din se peela ganda pani aa raha hai tap water se, log bimar pad rahe hain. Main Sunita Sharma bol rahi hu.",
            "expected_dept": "Jal Board - Water Supply & Drainage",
            "urgency": "High"
        },
        {
            "title": "🛣️ Dangerous Open Manhole (Emergency)",
            "lang": "en-IN",
            "lang_label": "English (IN)",
            "transcript": "Urgent alert! Near Shiv Mandir main road in Jaipur, a sewer manhole is completely open without any lid. Small school children are crossing, high danger of falling. My name is Rajesh Verma, call me on 9811223344.",
            "expected_dept": "Public Works Department (PWD) - Roads & Lighting",
            "urgency": "Emergency"
        },
        {
            "title": "🗑️ Unattended Garbage Dump (Hindi)",
            "lang": "hi-IN",
            "lang_label": "हिन्दी",
            "transcript": "Mera naam Rahul Singh hai, Ward number 14 Gomti Nagar Lucknow me koodadaan se kachra sadak par fail gaya hai aur safai karmi ek hafte se nahi aaye hain.",
            "expected_dept": "Municipal Corporation - Sanitation & Waste",
            "urgency": "High"
        }
    ]
