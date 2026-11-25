import os
import sys
import json
import joblib
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from sklearn.metrics import (
    classification_report,
    confusion_matrix,
    accuracy_score,
    precision_score,
    recall_score,
    f1_score
)

# Root directory import
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))
from backend.app.services.feature_extractor import HandFeatureExtractor

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DATASET_PATH = os.path.join(BASE_DIR, "dataset", "isl_landmarks.csv")
ARTIFACTS_DIR = os.path.join(BASE_DIR, "artifacts")

def evaluate_isl_model():
    print("Loading model and test dataset for evaluation...")
    model_path = os.path.join(ARTIFACTS_DIR, "signbridge_isl_model.joblib")
    encoder_path = os.path.join(ARTIFACTS_DIR, "label_encoder.joblib")

    if not os.path.exists(model_path) or not os.path.exists(encoder_path):
        raise FileNotFoundError("Model or Label Encoder artifacts not found. Run train_model.py first.")

    model = joblib.load(model_path)
    label_encoder = joblib.load(encoder_path)
    classes = list(label_encoder.classes_)

    df = pd.read_csv(DATASET_PATH)
    test_df = df[df["split"] == "test"].copy()

    coord_cols = []
    for i in range(21):
        coord_cols.extend([f"lm{i}_x", f"lm{i}_y", f"lm{i}_z"])

    raw_coords = test_df[coord_cols].values.reshape(-1, 21, 3)
    num_test = len(test_df)
    X_test = np.zeros((num_test, 79), dtype=np.float32)
    for i in range(num_test):
        X_test[i] = HandFeatureExtractor.extract_features(raw_coords[i])

    y_test = label_encoder.transform(test_df["sign"].values)

    # Predictions
    y_pred = model.predict(X_test)
    y_proba = model.predict_proba(X_test)

    # Overall metrics
    accuracy = float(accuracy_score(y_test, y_pred))
    precision_macro = float(precision_score(y_test, y_pred, average="macro"))
    recall_macro = float(recall_score(y_test, y_pred, average="macro"))
    f1_macro = float(f1_score(y_test, y_pred, average="macro"))

    precision_weighted = float(precision_score(y_test, y_pred, average="weighted"))
    recall_weighted = float(recall_score(y_test, y_pred, average="weighted"))
    f1_weighted = float(f1_score(y_test, y_pred, average="weighted"))

    print("\n" + "="*50)
    print("      SIGNBRIDGE AI – HELD-OUT TEST EVALUATION")
    print("="*50)
    print(f"Test Samples (Signer 5 - Unseen): {num_test}")
    print(f"Overall Test Accuracy:    {accuracy * 100:.2f}%")
    print(f"Precision (Macro):        {precision_macro * 100:.2f}%")
    print(f"Recall (Macro):           {recall_macro * 100:.2f}%")
    print(f"F1-Score (Macro):         {f1_macro * 100:.2f}%")
    print(f"F1-Score (Weighted):      {f1_weighted * 100:.2f}%")
    print("="*50)

    # Per-class report
    clf_report = classification_report(y_test, y_pred, target_names=classes, output_dict=True)
    per_class_metrics = {}
    for cls in classes:
        per_class_metrics[cls] = {
            "precision": round(float(clf_report[cls]["precision"]), 4),
            "recall": round(float(clf_report[cls]["recall"]), 4),
            "f1_score": round(float(clf_report[cls]["f1-score"]), 4),
            "support": int(clf_report[cls]["support"])
        }

    # Confusion Matrix
    cm = confusion_matrix(y_test, y_pred)
    cm_normalized = cm.astype('float') / cm.sum(axis=1)[:, np.newaxis]

    # Generate Confusion Matrix Plot
    plt.figure(figsize=(12, 10))
    plt.imshow(cm_normalized, interpolation='nearest', cmap=plt.cm.Blues)
    plt.title('SignBridge AI – ISL Confusion Matrix (Held-out Signer 5)', fontsize=14, pad=15)
    plt.colorbar()
    tick_marks = np.arange(len(classes))
    plt.xticks(tick_marks, classes, rotation=45, ha='right', fontsize=9)
    plt.yticks(tick_marks, classes, fontsize=9)

    thresh = cm_normalized.max() / 2.
    for i in range(cm.shape[0]):
        for j in range(cm.shape[1]):
            plt.text(j, i, f"{cm[i, j]}",
                     horizontalalignment="center",
                     color="white" if cm_normalized[i, j] > thresh else "black",
                     fontsize=8)

    plt.tight_layout()
    plt.ylabel('Ground Truth Sign', fontsize=11)
    plt.xlabel('Predicted Sign', fontsize=11)
    cm_plot_path = os.path.join(ARTIFACTS_DIR, "confusion_matrix.png")
    plt.savefig(cm_plot_path, dpi=200, bbox_inches='tight')
    plt.close()
    print(f"Saved confusion matrix chart to: {cm_plot_path}")

    # Generate Per-Class Performance Bar Chart
    plt.figure(figsize=(12, 6))
    f1_values = [per_class_metrics[cls]["f1_score"] * 100 for cls in classes]
    bars = plt.bar(classes, f1_values, color='#0d9488', edgecolor='#0f766e', width=0.6)
    plt.title('SignBridge AI – Per-Class F1-Score (%) on Test Set', fontsize=14, pad=15)
    plt.ylabel('F1 Score (%)', fontsize=11)
    plt.xlabel('ISL Gesture', fontsize=11)
    plt.ylim(80, 102)
    plt.xticks(rotation=45, ha='right', fontsize=9)
    plt.grid(axis='y', linestyle='--', alpha=0.5)

    for bar in bars:
        height = bar.get_height()
        plt.text(bar.get_x() + bar.get_width()/2., height + 0.5,
                 f"{height:.1f}%", ha='center', va='bottom', fontsize=8)

    plt.tight_layout()
    perf_plot_path = os.path.join(ARTIFACTS_DIR, "class_performance.png")
    plt.savefig(perf_plot_path, dpi=200, bbox_inches='tight')
    plt.close()
    print(f"Saved class performance chart to: {perf_plot_path}")

    # Save complete evaluation JSON
    eval_results = {
        "evaluation_timestamp": pd.Timestamp.now().isoformat(),
        "total_test_samples": num_test,
        "overall_accuracy": round(accuracy, 4),
        "precision_macro": round(precision_macro, 4),
        "recall_macro": round(recall_macro, 4),
        "f1_macro": round(f1_macro, 4),
        "precision_weighted": round(precision_weighted, 4),
        "recall_weighted": round(recall_weighted, 4),
        "f1_weighted": round(f1_weighted, 4),
        "per_class_metrics": per_class_metrics,
        "confusion_matrix": cm.tolist(),
        "classes": classes
    }

    metrics_path = os.path.join(ARTIFACTS_DIR, "evaluation_metrics.json")
    with open(metrics_path, "w") as f:
        json.dump(eval_results, f, indent=2)
    print(f"Saved metrics summary to: {metrics_path}")

if __name__ == "__main__":
    evaluate_isl_model()
