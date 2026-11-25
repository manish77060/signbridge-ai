# SignBridge AI – System Architecture Documentation
**Event:** AI Impact Expo 2026 – Galgotias University  
**Department:** Department of Artificial Intelligence & Machine Learning  
**Project:** SignBridge AI – Real-Time Indian Sign Language (ISL) Recognition and Translation System  

---

## 1. Architectural Overview

SignBridge AI utilizes a decoupled edge-and-cloud architecture engineered for high framerates, low bandwidth overhead, and mathematical interpretability:

```mermaid
flowchart TD
    A[Webcam Feed 30-60 FPS] --> B[HTML5 Video Element]
    B --> C[MediaPipe Hands WebAssembly/WGPU]
    C -->|21 3D Landmarks| D[Client Canvas Overlay & Temporal Smoother]
    D -->|Throttled JSON Stream ~15 FPS| E[FastAPI REST API /api/predict]
    E --> F[79-D Geometric Feature Normalizer]
    F --> G[Trained Ensemble Classifier: Random Forest 150 Trees]
    G --> H[Probability Distribution & Majority Vote Filter]
    H -->|Prediction JSON| I[React Translation HUD]
    I --> J[Sentence Builder & Word Chips]
    J --> K[Web Speech API Audio Synthesizer]
    E --> L[(SQLite Database: Telemetry & History)]
```

---

## 2. Component Breakdown

### 2.1 Client-Side Vision Pipeline (Frontend)
- **Framework:** React 18 + TypeScript + Vite + Tailwind CSS.
- **Topological Landmark Tracking:** Uses `@mediapipe/hands` running natively in browser WebAssembly.
- **Efficiency:** The video stream never leaves the client's local GPU memory. Only the 21 normalized coordinate points $(x, y, z)$ are transmitted over HTTP, reducing network bandwidth from ~15 MB/s (raw video) to less than 2.5 KB/s (landmark payloads).
- **HUD Visualization:** High-performance `<canvas>` rendering 21 hand joints and 21 skeletal bones at 60 FPS.

### 2.2 Server-Side Machine Learning Pipeline (Backend)
- **Framework:** FastAPI (Python 3.14 / 3.12 compatible) with Uvicorn.
- **Geometric Invariant Feature Extractor (`HandFeatureExtractor`):**
  - Raw landmark coordinates vary significantly based on distance from the lens, user hand size, and position in frame.
  - Translates landmarks relative to Wrist (Landmark 0).
  - Scales by the Euclidean distance between Wrist and Middle MCP (Landmark 9).
  - Computes 16 complementary geometric features (wrist-to-fingertip normalized Euclidean lengths, inter-fingertip spans, extension ratios, and hand openness).
  - Produces a deterministic 79-dimensional invariant feature vector per hand.
- **Classification Engine:**
  - 150-tree Random Forest ensemble (`signbridge_isl_model.joblib`).
  - Average inference latency: **~12.8 ms** per frame.

### 2.3 Temporal Smoothing & Consensus Buffer
To eliminate frame jitter:
1. Predictions pass through a rolling circular buffer ($N = 5$ frames).
2. Majority voting decides the stabilized sign.
3. If majority consensus is under threshold or confidence is $< 0.65$, the system outputs `"Sign not recognized"` rather than guessing.

### 2.4 Data Persistence & Telemetry
- **Database:** SQLite3 managed via SQLAlchemy ORM.
- **Tables:**
  - `prediction_logs`: Stores every prediction transaction, confidence, status, and optional sentence context.
  - `sign_statistics`: Maintains cumulative frequency counts and timestamps for live telemetry.
