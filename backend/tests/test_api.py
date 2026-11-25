import os
import sys
import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))
from backend.app.main import app
from backend.training.generate_isl_dataset import get_base_hand_posture

client = TestClient(app)

def test_api_health():
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] in ["healthy", "degraded"]
    assert data["model_loaded"] is True
    assert data["vocabulary_count"] == 15

def test_api_model_info():
    res = client.get("/api/model/info")
    assert res.status_code == 200
    data = res.json()
    assert data["num_classes"] == 15
    assert data["test_accuracy"] >= 0.90
    assert len(data["classes"]) == 15

def test_api_vocabulary():
    res = client.get("/api/vocabulary")
    assert res.status_code == 200
    items = res.json()
    assert len(items) == 15
    first = items[0]
    assert "sign_name" in first
    assert "display_name" in first
    assert "description" in first
    assert "movement" in first

def test_api_predict_valid():
    peace_coords = get_base_hand_posture("Peace")
    lms = [{"x": float(c[0]), "y": float(c[1]), "z": float(c[2])} for c in peace_coords]
    
    res = client.post("/api/predict", json={
        "landmarks": lms,
        "handedness": "Right",
        "confidence_threshold": 0.5
    })
    assert res.status_code == 200
    data = res.json()
    assert data["sign"] == "Peace"
    assert data["is_valid"] is True
    assert data["confidence"] > 0.5
    assert "latency_ms" in data

def test_api_predict_invalid_landmarks_count():
    res = client.post("/api/predict", json={
        "landmarks": [{"x": 0.1, "y": 0.2, "z": 0.0}] * 10
    })
    assert res.status_code == 400

def test_api_analytics():
    res = client.get("/api/analytics")
    assert res.status_code == 200
    data = res.json()
    assert "total_predictions" in data
    assert "test_set_accuracy" in data
    assert "top_signs" in data

def test_api_history():
    res = client.get("/api/history")
    assert res.status_code == 200
    assert isinstance(res.json(), list)
