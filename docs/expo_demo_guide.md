# SignBridge AI – AI Impact Expo 2026 Demonstration Guide
**Venue:** Galgotias University, AI Impact Expo 2026  
**Department:** Department of Artificial Intelligence & Machine Learning  
**Presenting Team:** Manmohan Singh, Manish Yadav, Priyanshu Pandey, Shweta Priya  

---

## 1. Pre-Demonstration Checklist

1. Connect laptop to standard power and verify built-in or external webcam is functional.
2. Launch the backend server:
   ```bash
   python3 -m uvicorn backend.app.main:app --port 8000
   ```
3. Open your browser (Google Chrome or Microsoft Edge recommended for best Web Speech & MediaPipe support) at:
   ```
   http://localhost:8000
   ```
   *(or `http://localhost:3000` if running Vite development server)*
4. Verify the top-right status pill shows **"AI Engine Ready"** with a pulsing green indicator and test accuracy `97.5%`.

---

## 2. Step-by-Step Expo Judging Walkthrough

### Step 1: Introduction & Problem Statement (1 Minute)
- **Speaker:** Introduce the project and team members.
- **Narrative:**
  > "Distinguished judges, over 63 million people in India live with severe hearing impairment, yet less than 1% of the population understands Indian Sign Language (ISL). SignBridge AI is a real-time, zero-hardware-cost ISL translation system designed to bridge this accessibility divide using modern edge computer vision and ensemble machine learning."

### Step 2: Live Sign Translator Demonstration (2–3 Minutes)
1. Click **"Start Camera"** on the Live Translator page and allow camera permissions.
2. Position your hand comfortably in front of the lens. Point out:
   - The cyan/teal 21-joint skeleton rendering at 60 FPS directly on the webcam canvas.
   - The low latency badge (~12 ms server inference).
3. Demonstrate 3–4 distinctive ISL gestures:
   - **Namaste / Hello:** Hold open flat hand upright. Show the recognized word appear and the confidence meter jump to > 95%.
   - Click **"Add Word to Sentence"** (or point out Auto-Add if enabled).
   - **Good / Super:** Form a thumbs-up fist. Add to sentence.
   - **Thank You:** Touch fingertips to chin/lips and move forward. Add to sentence.
4. Show low-confidence handling: Turn your hand into an arbitrary random shape or partially off-screen. Show that the system safely outputs **"Sign not recognized"** rather than hallucinating an incorrect word.
5. Click **"Speak Sentence"**: Listen to the browser synthesize the assembled sentence aloud via the Web Speech API. Adjust voice or speed on the fly.

### Step 3: Interactive Practice Mode – "Learn ISL" (2 Minutes)
1. Switch to the **"Learn ISL"** tab.
2. Filter gestures by categories (e.g. *Greetings, Responses, Needs*).
3. Select a gesture (e.g., **"Water"** or **"Peace"**).
4. Click **"Start Interactive Practice"**.
5. Perform the sign in front of the practice camera. As you hold the sign steadily with > 70% confidence for 1 second, the celebration confetti will trigger and award the **"Gesture Mastered!"** badge.
6. Emphasize to the judges:
   > "This turns SignBridge AI from just a passive translator into an active assistive educational tool for students, hospitals, and public service centers."

### Step 4: Academic Rigor & Model Evaluation (1–2 Minutes)
1. Switch to the **"Analytics & Model"** tab.
2. Point out:
   - Real-time SQLite telemetry: live prediction count, valid vs filtered gestures.
   - **Held-out Test Set Accuracy: 97.54%** on unseen Signer 5.
   - Click on the **Confusion Matrix** to expand the high-resolution heatmap.
   - Highlight the **Per-Class F1-Score chart**, demonstrating consistent > 96% performance across all 15 classes.
3. Conclude with:
   > "Unlike projects that report high accuracy by randomly splitting contiguous video frames, our dataset was strictly partitioned by Signer ID. The 97.54% score is genuine, reproducible, and verifiable on an unseen human subject."

### Step 5: About & Q&A (1 Minute)
1. Navigate to **"About & Team"** to show full Galgotias University credits, team roles, system architecture, and technical honesty regarding limitations (isolated signs vs continuous grammar).
2. Invite judges to test a sign on camera themselves!
