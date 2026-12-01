import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))

from fastapi.testclient import TestClient
from backend.app.database import normalize_database_url, DEFAULT_SQLITE_URL
from backend.app.main import app


client = TestClient(app)


def test_normalize_database_url():
    assert normalize_database_url("") == DEFAULT_SQLITE_URL
    assert normalize_database_url("postgres://user:pass@host:5432/db") == "postgresql+psycopg://user:pass@host:5432/db"
    assert normalize_database_url("postgresql://user:pass@host:5432/db") == "postgresql+psycopg://user:pass@host:5432/db"
    assert normalize_database_url("postgresql+psycopg://user:pass@host:5432/db") == "postgresql+psycopg://user:pass@host:5432/db"
    assert normalize_database_url("postgresql+psycopg2://user:pass@host:5432/db") == "postgresql+psycopg2://user:pass@host:5432/db"
    assert normalize_database_url("sqlite:///custom.db") == "sqlite:///custom.db"


def test_spa_and_api_routing():
    root_res = client.get("/")
    assert root_res.status_code == 200
    assert "text/html" in root_res.headers.get("content-type", "")

    spa_res = client.get("/analytics")
    assert spa_res.status_code == 200
    assert "text/html" in spa_res.headers.get("content-type", "")

    missing_api = client.get("/api/does-not-exist")
    assert missing_api.status_code == 404

    cm_res = client.get("/confusion_matrix.png")
    assert cm_res.status_code == 200


def test_civic_parse_and_samples():
    samples_res = client.get("/api/civic/samples")
    assert samples_res.status_code == 200
    samples = samples_res.json()
    assert len(samples) >= 1

    parse_res = client.post("/api/civic/parse-voice", json={
        "transcript": "Sector 62 Noida me bijli ka transformer kharab hai, mera naam Manish hai",
        "language_code": "hi-IN",
    })
    assert parse_res.status_code == 200
    data = parse_res.json()
    assert data["department"] == "Electricity & Power Board"
    assert "ticket_id" in data
