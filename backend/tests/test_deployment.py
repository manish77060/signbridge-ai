import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))

from fastapi.testclient import TestClient
from backend.app.database import normalize_database_url, DEFAULT_SQLITE_URL
from backend.app.main import app
from backend.training.generate_isl_dataset import get_base_hand_posture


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


def test_predict_returns_xai_feature_telemetry():
    coords = get_base_hand_posture("Namaste_Hello")
    lms = [{"x": float(c[0]), "y": float(c[1]), "z": float(c[2])} for c in coords]

    res = client.post("/api/predict", json={
        "landmarks": lms,
        "handedness": "Right",
        "confidence_threshold": 0.45,
    })
    assert res.status_code == 200
    data = res.json()
    assert data["is_valid"] is True
    telemetry = data["feature_telemetry"]
    assert telemetry is not None
    assert telemetry["feature_dim"] == 79
    assert set(telemetry["finger_extensions"].keys()) == {"Thumb", "Index", "Middle", "Ring", "Pinky"}
    assert "hand_openness" in telemetry
    assert "thumb_index_pinch" in telemetry
    assert "thumb_pinky_span" in telemetry
