import os
import sys
import numpy as np
import pytest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))
from backend.app.services.feature_extractor import HandFeatureExtractor
from backend.app.services.model_service import model_service
from backend.training.generate_isl_dataset import get_base_hand_posture

def test_feature_extractor_shape():
    dummy_landmarks = np.random.rand(21, 3).astype(np.float32)
    features = HandFeatureExtractor.extract_features(dummy_landmarks)
    assert features.shape == (79,)
    assert not np.isnan(features).any()

def test_model_loaded():
    assert model_service.is_loaded is True
    assert len(model_service.classes) == 15

def test_prediction_known_gestures():
    # Test Good gesture
    good_coords = get_base_hand_posture("Good")
    lms = [{"x": float(c[0]), "y": float(c[1]), "z": float(c[2])} for c in good_coords]
    
    # Reset buffer before test
    model_service.reset_smoothing()
    res = model_service.predict(lms, confidence_threshold=0.5)
    assert "sign" in res
    assert "confidence" in res
    assert res["sign"] == "Good"
    assert res["is_valid"] is True

def test_empty_landmarks_handling():
    res = model_service.predict([], confidence_threshold=0.6)
    assert res["sign"] == "NO_HAND"
    assert res["is_valid"] is False
