#!/usr/bin/env bash
# ==============================================================================
# SignBridge AI – Startup Script
# AI Impact Expo 2026 – Galgotias University
# Team: Manmohan Singh, Manish Yadav, Priyanshu Pandey, Shweta Priya
# ==============================================================================

set -e

echo "================================================================="
echo "   SignBridge AI – Real-Time ISL Recognition & Translation System"
echo "   AI Impact Expo 2026 • Galgotias University"
echo "================================================================="

cd "$(dirname "$0")"

# 1. Verify Model Artifacts
if [ ! -f "backend/artifacts/signbridge_isl_model.joblib" ]; then
    echo "[!] Model artifact missing. Training model now..."
    export MPLCONFIGDIR=/tmp/matplotlib
    python3 backend/training/generate_isl_dataset.py
    python3 backend/training/train_model.py
    python3 backend/training/evaluate_model.py
fi

# 2. Verify Frontend Build
if [ ! -d "frontend/dist" ]; then
    echo "[!] Frontend build missing. Building React frontend..."
    cd frontend
    npm install
    npm run build
    cd ..
fi

echo "[✓] All model artifacts and frontend assets verified."
echo "[*] Launching SignBridge AI on http://localhost:8000..."
echo "Press Ctrl+C to terminate the server."
echo "================================================================="

export MPLCONFIGDIR=/tmp/matplotlib
python3 -m uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --reload
