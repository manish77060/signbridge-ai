import os
import re
import json
import random
import datetime
from typing import Dict, Any, Optional

class CivicNLPService:
    """
    Intelligent NLP parsing engine for spoken Indic civic grievances.
    Processes Hindi, Hinglish, and Indian English colloquial speech,
    extracting structured government complaint fields.
    Supports optional LLM enrichment (Gemini/Groq) with an offline rule-based fallback.
    """

    DEPARTMENTS = [
        "Electricity & Power Board",
        "Municipal Corporation - Sanitation & Waste",
        "Jal Board - Water Supply & Drainage",
        "Public Works Department (PWD) - Roads & Lighting",
        "Civil Supplies - Ration & Public Distribution",
        "Public Health - Vector Control & Sanitation"
    ]

    INDIAN_CITIES = [
        "Delhi", "New Delhi", "Noida", "Greater Noida", "Gurugram", "Ghaziabad",
        "Faridabad", "Lucknow", "Kanpur", "Varanasi", "Prayagraj", "Patna",
        "Jaipur", "Bhopal", "Indore", "Mumbai", "Pune", "Bengaluru", "Hyderabad",
        "Chennai", "Kolkata", "Chandigarh", "Dehradun", "Ranchi", "Ahmedabad"
    ]

    @classmethod
    async def parse_grievance_transcript(cls, transcript: str, language_code: str = "hi-IN") -> Dict[str, Any]:
        """
        Parses raw spoken transcript into structured civic fields.
        """
        text = transcript.strip()
        if not text:
            return cls._get_empty_form()

        # Check for Gemini API key if available
        gemini_api_key = os.getenv("GEMINI_API_KEY")
        if gemini_api_key:
            try:
                result = await cls._parse_with_gemini(text, language_code, gemini_api_key)
                if result:
                    return result
            except Exception as e:
                print(f"[CivicNLP] Gemini parsing error: {e}, using local rule engine.")

        # Local Indic NLP Parser (deterministic, fast, zero network cost)
        return cls._parse_with_local_rules(text, language_code)

    @classmethod
    def _parse_with_local_rules(cls, text: str, language_code: str) -> Dict[str, Any]:
        lower_text = text.lower()

        # 1. Citizen Name extraction
        name = "Unknown Citizen"
        name_patterns = [
            r"(?:mera\s+naam|mera\s+name|main|hum)\s+([A-Za-z\u0900-\u097F\s]{2,25}?)(?:\s+hai|\s+hu|\s+bol|\s+from|,|\.|$)",
            r"(?:my\s+name\s+is|this\s+is|i\s+am)\s+([A-Za-z\s]{2,25}?)(?:\s+from|,|\.|$)",
            r"([A-Za-z\u0900-\u097F]{2,15}\s+[A-Za-z\u0900-\u097F]{2,15})\s+(?:bol\s+raha|bol\s+rahi|speaking)",
            r"(?:naam|name)\s*[:=\-]\s*([A-Za-z\u0900-\u097F\s]{2,25})"
        ]
        for pat in name_patterns:
            m = re.search(pat, text, re.IGNORECASE)
            if m:
                extracted = m.group(1).strip()
                # filter out false words like "bhaiya", "sir"
                if len(extracted) > 2 and extracted.lower() not in ["bhaiya", "sir", "namaste", "ek", "yeh", "yahan"]:
                    name = extracted.title()
                    break

        if name == "Unknown Citizen":
            # Heuristic check for common Indian names
            common_first_names = ["Manish", "Rajesh", "Amit", "Rahul", "Priya", "Sunita", "Ramesh", "Suresh", "Pooja", "Vikram", "Anjali", "Deepak", "Rohit", "Mohan", "Sanjay"]
            for fn in common_first_names:
                if fn.lower() in lower_text:
                    name = fn
                    break

        # 2. Phone number extraction
        phone = ""
        # 10 digit standard phone
        phone_match = re.search(r"(?:(?:\+91|91|0)[\-\s]?)?([6-9]\d{9})", text)
        if phone_match:
            phone = phone_match.group(1)
        else:
            # Verbal digits search if mixed with spaces
            digit_seq = re.sub(r"[^\d]", "", text)
            if len(digit_seq) == 10 and digit_seq[0] in "6789":
                phone = digit_seq

        # 3. Location extraction
        location = ""
        loc_patterns = [
            r"(?:sector\s*\d+[a-zA-Z]?|sec\s*\d+)",
            r"(?:gali\s+no\.?\s*\d+|ward\s+no\.?\s*\d+|block\s+[a-zA-Z0-9]+)",
            r"(?:near|ke\s+paas|opposite|samne)\s+([A-Za-z0-9\s]{3,30}?)(?:,|\.|\s+me|\s+pe|$)",
            r"(?:nagar|colony|vihar|enclave|puram|road|marg|chowk|bazaar|mohalla)\b"
        ]
        loc_parts = []
        for pat in loc_patterns:
            for match in re.finditer(pat, text, re.IGNORECASE):
                loc_parts.append(match.group(0).strip())

        for city in cls.INDIAN_CITIES:
            if re.search(r"\b" + re.escape(city) + r"\b", text, re.IGNORECASE):
                loc_parts.append(city)

        if loc_parts:
            location = ", ".join(dict.fromkeys(loc_parts))
        else:
            # Extract prepositional location e.g. "me / par"
            m_loc = re.search(r"([A-Za-z0-9\s]{4,30}?)\s+(?:me|mein|par|pe|area\s+me)\b", text, re.IGNORECASE)
            if m_loc and len(m_loc.group(1).strip()) > 3:
                cand = m_loc.group(1).strip()
                if cand.lower() not in ["hamare gaon", "mohalle", "area", "ghar"]:
                    location = cand.title()

        if not location:
            location = "Local Ward / Unspecified Area"

        # 4. Department & Category Classification
        dept = "Municipal Corporation - Sanitation & Waste"
        category = "General Civic Issue"
        sla = 48
        urgency = "Medium"

        # Electricity keywords
        if any(w in lower_text for w in ["bijli", "light", "transformer", "meter", "current", "wire", "power cut", "voltage", "spark", "blackout", "fuse"]):
            dept = "Electricity & Power Board"
            if any(w in lower_text for w in ["transformer", "blast", "phat", "smoke"]):
                category = "Transformer Breakdown & Replacement"
                urgency = "High"
                sla = 24
            elif any(w in lower_text for w in ["current", "wire", "taar", "snapped", "sparking"]):
                category = "Exposed Live Wire / Hazard"
                urgency = "Emergency"
                sla = 12
            elif any(w in lower_text for w in ["meter", "reading", "bill"]):
                category = "Faulty Electric Meter / Spike"
                sla = 48
            else:
                category = "Prolonged Power Outage / Phase Fault"
                sla = 24
                urgency = "High"

        # Water & Sewer keywords
        elif any(w in lower_text for w in ["pani", "water", "pipeline", "leakage", "sewer", "sewage", "nala", "drain", "drainage", "overflow", "ganda pani"]):
            dept = "Jal Board - Water Supply & Drainage"
            if any(w in lower_text for w in ["nala", "sewer", "drain", "overflow", "sadak pe"]):
                category = "Sewer / Drainage Overflow on Street"
                urgency = "High"
                sla = 24
            elif any(w in lower_text for w in ["ganda", "peela", "badbu", "contaminated", "dirty"]):
                category = "Contaminated Drinking Water Supply"
                urgency = "High"
                sla = 24
            elif any(w in lower_text for w in ["leak", "burst", "pipeline"]):
                category = "Main Water Pipeline Burst / Leakage"
                sla = 36
            else:
                category = "No Drinking Water Supply"
                sla = 24

        # Roads & PWD
        elif any(w in lower_text for w in ["sadak", "road", "gaddha", "pothole", "street light", "manhole", "footpath", "divider"]):
            dept = "Public Works Department (PWD) - Roads & Lighting"
            if any(w in lower_text for w in ["manhole", "dhakkan", "khula", "open"]):
                category = "Open Manhole Cover (Safety Hazard)"
                urgency = "Emergency"
                sla = 12
            elif any(w in lower_text for w in ["street light", "pole", "khamba"]):
                category = "Street Lights Inoperative / Dark Spot"
                sla = 48
            else:
                category = "Severe Road Potholes / Damaged Road"
                sla = 72

        # Sanitation & Garbage
        elif any(w in lower_text for w in ["kachra", "garbage", "safai", "gandagi", "dhalo", "dustbin", "dead animal", "sweeper"]):
            dept = "Municipal Corporation - Sanitation & Waste"
            if any(w in lower_text for w in ["dead animal", "jaanwar", "badbu"]):
                category = "Dead Animal Removal & Disinfection"
                urgency = "High"
                sla = 12
            else:
                category = "Unattended Solid Waste / Garbage Dump"
                sla = 24

        # Ration & Civil Supplies
        elif any(w in lower_text for w in ["ration", "kotedar", "quota", "dealer", "gehun", "chawal", "pos machine"]):
            dept = "Civil Supplies - Ration & Public Distribution"
            category = "Fair Price Shop / Ration Dealer Issue"
            sla = 48

        # Health & Vector Control
        elif any(w in lower_text for w in ["dengue", "malaria", "fogging", "macchar", "mosquito", "dispensary"]):
            dept = "Public Health - Vector Control & Sanitation"
            category = "Mosquito Breeding & Fogging Request"
            sla = 36

        # Check urgency markers
        if any(w in lower_text for w in ["emergency", "khatra", "danger", "aag", "current", "hospital", "life"]):
            urgency = "Emergency"
        elif any(w in lower_text for w in ["3 din", "4 din", "hafte", "urgent", "turant", "bachhe"]):
            urgency = "High"

        # Generate Formal English Grievance Description
        formal_description = (
            f"Citizen grievance regarding {category} at {location}. "
            f"Complainant reported: '{text}'. "
            f"Requires on-site inspection and immediate remediation by the {dept} field division."
        )

        # Spoken confirmation in Hindi
        random_code = random.randint(1000, 9999)
        ticket_id = f"JA-2026-{random_code}"
        spoken_response = (
            f"{name} ji, aapki shikayat darj kar li gayi hai. "
            f"Aapka ticket number hai {ticket_id}. "
            f"{dept} ki team {sla} ghante me karyavahi karegi. Dhanyawad."
        )

        return {
            "ticket_id": ticket_id,
            "raw_audio_transcript": text,
            "language_code": language_code,
            "citizen_name": name,
            "phone_number": phone if phone else "98XXXXXXXX",
            "location_address": location,
            "department": dept,
            "category": category,
            "urgency": urgency,
            "sla_hours": sla,
            "formal_description": formal_description,
            "spoken_response": spoken_response,
            "status": "Assigned to Field Division",
            "created_at": datetime.datetime.utcnow().isoformat()
        }

    @classmethod
    async def _parse_with_gemini(cls, text: str, language_code: str, api_key: str) -> Optional[Dict[str, Any]]:
        import httpx
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={api_key}"
        prompt = f"""
You are the AI engine for 'Jan-Awaaz', India's voice-first public service & civic grievance portal.
A citizen has spoken a complaint in Indian Hindi/Hinglish/English:
"{text}"

Extract the following into a valid JSON object:
- citizen_name: (string) Complainant's name if mentioned, otherwise "Citizen"
- phone_number: (string) 10-digit mobile number if mentioned, else "Not provided"
- location_address: (string) Specific street, colony, sector, city, or landmark mentioned
- department: (one of: "Electricity & Power Board", "Municipal Corporation - Sanitation & Waste", "Jal Board - Water Supply & Drainage", "Public Works Department (PWD) - Roads & Lighting", "Civil Supplies - Ration & Public Distribution", "Public Health - Vector Control & Sanitation")
- category: (string) Concise formal issue title (e.g., "Transformer Breakdown", "Sewer Overflow", "Street Light Inoperative")
- urgency: ("Emergency", "High", "Medium", or "Low")
- sla_hours: (integer, 12, 24, 48, or 72)
- formal_description: (string) Formal English complaint statement for government field engineers
- spoken_response: (string) Polite, reassuring 2-sentence confirmation in Hindi addressing the citizen, citing the ticket and SLA.

Return ONLY the raw JSON block without markdown formatting.
"""
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": 0.2, "responseMimeType": "application/json"}
        }

        async with httpx.AsyncClient(timeout=6.0) as client:
            resp = await client.post(url, json=payload)
            if resp.status_code == 200:
                data = resp.json()
                raw_json = data["candidates"][0]["content"]["parts"][0]["text"]
                parsed = json.loads(raw_json)
                ticket_id = f"JA-2026-{random.randint(1000, 9999)}"
                parsed["ticket_id"] = ticket_id
                parsed["raw_audio_transcript"] = text
                parsed["language_code"] = language_code
                parsed["status"] = "Assigned to Field Division"
                parsed["created_at"] = datetime.datetime.utcnow().isoformat()
                return parsed
        return None

    @classmethod
    def _get_empty_form(cls) -> Dict[str, Any]:
        return {
            "ticket_id": f"JA-2026-{random.randint(1000, 9999)}",
            "raw_audio_transcript": "",
            "language_code": "hi-IN",
            "citizen_name": "",
            "phone_number": "",
            "location_address": "",
            "department": "Municipal Corporation - Sanitation & Waste",
            "category": "General Civic Issue",
            "urgency": "Medium",
            "sla_hours": 48,
            "formal_description": "",
            "spoken_response": "Kripya mic dabakar apni shikayat bolein.",
            "status": "Draft",
            "created_at": datetime.datetime.utcnow().isoformat()
        }
