from typing import List, Dict, Optional, Any
from pydantic import BaseModel, Field, ConfigDict

class LandmarkPoint(BaseModel):
    x: float = Field(..., description="Normalized X coordinate (0.0 to 1.0)")
    y: float = Field(..., description="Normalized Y coordinate (0.0 to 1.0)")
    z: float = Field(default=0.0, description="Normalized Z depth coordinate")
    visibility: Optional[float] = Field(default=1.0, description="Landmark visibility score")

class PredictRequest(BaseModel):
    landmarks: List[LandmarkPoint] = Field(
        ..., 
        description="21 MediaPipe hand landmarks in standard order (0=WRIST, 1..4=THUMB, 5..8=INDEX, 9..12=MIDDLE, 13..16=RING, 17..20=PINKY)"
    )
    handedness: Optional[str] = Field(default="Right", description="Right or Left hand")
    confidence_threshold: Optional[float] = Field(default=0.65, ge=0.0, le=1.0, description="Minimum confidence for valid prediction")

class PredictResponse(BaseModel):
    sign: str = Field(..., description="Recognized ISL sign name")
    display_name: str = Field(..., description="Human readable display name")
    confidence: float = Field(..., ge=0.0, le=1.0, description="Prediction probability")
    is_valid: bool = Field(..., description="Whether confidence exceeds threshold")
    status: str = Field(..., description="Status message e.g. 'Recognized', 'Low Confidence', 'No Hand Detected'")
    probabilities: Dict[str, float] = Field(default_factory=dict, description="Top class probabilities")
    latency_ms: float = Field(..., description="Backend inference time in milliseconds")
    feature_telemetry: Optional[Dict[str, Any]] = Field(
        default=None,
        description="Explainable AI telemetry extracted from the 79-D geometric vector"
    )

class VocabularyItem(BaseModel):
    id: str
    sign_name: str
    display_name: str
    category: str
    difficulty: str
    description: str
    hand_shape: str
    movement: str
    usage_example: str
    reference_icon: str

class ModelInfoResponse(BaseModel):
    model_name: str
    model_type: str
    num_classes: int
    classes: List[str]
    feature_dimension: int
    test_accuracy: float
    precision_macro: float
    recall_macro: float
    f1_macro: float
    dataset_samples: int
    signers_count: int
    is_loaded: bool
    status: str

class HistoryCreate(BaseModel):
    sign_name: str
    display_name: str
    confidence: float
    was_valid: bool
    sentence_context: Optional[str] = None

class HistoryItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    sign_name: str
    display_name: str
    confidence: float
    was_valid: bool
    sentence_context: Optional[str] = None
    created_at: str

class AnalyticsResponse(BaseModel):
    total_predictions: int
    successful_predictions: int
    unrecognized_count: int
    live_recognition_rate: float
    test_set_accuracy: float
    average_confidence: float
    top_signs: List[Dict[str, Any]]
    recent_activity: List[Dict[str, Any]]
    model_metadata: Dict[str, Any]
