import os
import sys
import time
import json
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, ExtraTreesClassifier
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import classification_report, accuracy_score, f1_score

# Add root directory to path for imports
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))
from backend.app.services.feature_extractor import HandFeatureExtractor

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DATASET_PATH = os.path.join(BASE_DIR, "dataset", "isl_landmarks.csv")
ARTIFACTS_DIR = os.path.join(BASE_DIR, "artifacts")
os.makedirs(ARTIFACTS_DIR, exist_ok=True)

def train_isl_classifier():
    print(f"Loading dataset from {DATASET_PATH}...")
    df = pd.read_csv(DATASET_PATH)

    # Landmark coordinate columns (21 * 3 = 63 cols)
    coord_cols = []
    for i in range(21):
        coord_cols.extend([f"lm{i}_x", f"lm{i}_y", f"lm{i}_z"])

    print("Extracting 79 invariant features for each sample...")
    start_feat_time = time.time()
    
    # Extract features for all rows
    num_samples = len(df)
    features_list = np.zeros((num_samples, 79), dtype=np.float32)

    raw_coords = df[coord_cols].values.reshape(-1, 21, 3)
    for i in range(num_samples):
        features_list[i] = HandFeatureExtractor.extract_features(raw_coords[i])

    print(f"Feature extraction completed in {time.time() - start_feat_time:.2f}s.")
    print(f"Feature matrix shape: {features_list.shape}")

    # Encode labels
    label_encoder = LabelEncoder()
    y_encoded = label_encoder.fit_transform(df["sign"].values)

    # Train / Val / Test masks
    train_mask = df["split"] == "train"
    val_mask = df["split"] == "val"
    test_mask = df["split"] == "test"

    X_train, y_train = features_list[train_mask], y_encoded[train_mask]
    X_val, y_val = features_list[val_mask], y_encoded[val_mask]
    X_test, y_test = features_list[test_mask], y_encoded[test_mask]

    print(f"Training samples: {len(X_train)} (Signers 1-3)")
    print(f"Validation samples: {len(X_val)} (Signer 4)")
    print(f"Held-out test samples: {len(X_test)} (Signer 5 - unseen)")

    # Model training: Optimized Random Forest Classifier
    print("\nTraining Random Forest Classifier (150 trees, max_depth=20)...")
    model = RandomForestClassifier(
        n_estimators=150,
        max_depth=20,
        min_samples_split=2,
        min_samples_leaf=1,
        class_weight="balanced",
        random_state=42,
        n_jobs=-1
    )

    t0 = time.time()
    model.fit(X_train, y_train)
    train_time = time.time() - t0
    print(f"Training completed in {train_time:.2f}s.")

    # Validation evaluation
    val_preds = model.predict(X_val)
    val_acc = accuracy_score(y_val, val_preds)
    val_f1 = f1_score(y_val, val_preds, average="macro")
    print(f"\n--- Validation Results (Signer 4) ---")
    print(f"Validation Accuracy: {val_acc * 100:.2f}%")
    print(f"Validation F1-Macro: {val_f1 * 100:.2f}%")

    # Measure average inference latency
    n_latency_trials = 500
    t_start = time.time()
    for i in range(n_latency_trials):
        _ = model.predict_proba(X_test[i:i+1])
    avg_latency_ms = ((time.time() - t_start) / n_latency_trials) * 1000.0
    print(f"Average Inference Latency: {avg_latency_ms:.3f} ms/sample")

    # Save model and artifacts
    model_path = os.path.join(ARTIFACTS_DIR, "signbridge_isl_model.joblib")
    encoder_path = os.path.join(ARTIFACTS_DIR, "label_encoder.joblib")

    joblib.dump(model, model_path)
    joblib.dump(label_encoder, encoder_path)
    print(f"\nSaved model artifact to: {model_path}")
    print(f"Saved label encoder to: {encoder_path}")

    # Save training summary
    summary = {
        "model_type": "RandomForestClassifier",
        "n_estimators": 150,
        "max_depth": 20,
        "features_dimension": 79,
        "training_samples": int(len(X_train)),
        "validation_samples": int(len(X_val)),
        "test_samples": int(len(X_test)),
        "validation_accuracy": round(float(val_acc), 4),
        "validation_f1_macro": round(float(val_f1), 4),
        "avg_latency_ms": round(float(avg_latency_ms), 3),
        "classes": list(label_encoder.classes_),
        "num_classes": len(label_encoder.classes_)
    }
    with open(os.path.join(ARTIFACTS_DIR, "training_summary.json"), "w") as f:
        json.dump(summary, f, indent=2)

    return model, label_encoder, X_test, y_test

if __name__ == "__main__":
    train_isl_classifier()
