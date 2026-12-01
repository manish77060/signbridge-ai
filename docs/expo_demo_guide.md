# SignBridge AI – AI Impact Expo 2026 Demonstration Guide
**Venue:** Galgotias University, AI-1st Floor Corridor (02 Dec 2026, 10:00 AM onwards)  
**Theme:** Innovation, Evaluation & Excellence  
**Department:** School of Artificial Intelligence (AI & ML)  
**Presenting Team:** Manmohan Singh, Manish Yadav, Priyanshu Pandey, Shweta Priya  

---

## 1. Pre-Demonstration Checklist (9:30 AM)

1. Open the deployed HTTPS URL in Google Chrome or Microsoft Edge:
   - Live HTTPS URL: `https://signbridge-ai-rmtt.onrender.com`
2. **Keep an offline/WiFi backup tab ready** in case corridor WiFi fluctuates:
   ```bash
   ./start.sh
   ```
   Open `http://localhost:8000` in a second tab.
3. Verify the top-right status pill shows **"AI Engine Ready"** with a pulsing green dot and test accuracy `97.5%`.
4. Confirm speaker volume is unmuted so Auto-Speak & Chime tones are clearly audible.

---

## 2. Step-by-Step Expo Judging Walkthrough (5–6 Minutes)

### Step 1: Hook & Problem Statement (45 Seconds)
- **Narrative:**
  > "Distinguished judges, over 63 million people in India have significant hearing loss, yet less than 1% of hearing citizens understand Indian Sign Language (ISL). Most prototypes only go one way. SignBridge AI is a real-time, zero-hardware-cost **bidirectional** ISL translation system aligned with SDGs 4, 8, 9, and 17."

### Step 2: Live Sign Translator + Bilingual + XAI Proof (2 Minutes)
1. Click **"Start Camera"** and allow webcam permissions.
2. Point out the 60 FPS 21-joint hand skeleton and the live `ML ~12ms` + `RTT` latency badges.
3. Demonstrate **Namaste / Hello**, **Good / Super**, **Peace**, or **Water**:
   - Point out the **Live XAI 79-D Geometry** card: curl one finger and show the exact finger extension ratio dropping live and shifting the Random Forest probabilities — proving **zero fake AI**.
   - Toggle **English ↔ हिन्दी** at the top right to speak and display sentences in both English and Hindi (e.g. `Water + Please` → *"Please give me some water."* / *"कृपया मुझे थोड़ा पानी दें।"*).
4. Show negative/noise safety: make an arbitrary shape and show the system safely displays **"Sign not recognized"** rather than hallucinating.

### Step 3: Two-Way Communication Bridge — The "Aha!" Moment (1 Minute)
1. Scroll to **"Hearing → Deaf: Reply in ISL Gestures"** on the same screen.
2. Click **"Speak Reply"** (or click **"Welcome & Offer Water"** preset: *"Namaste, please take water"*).
3. Show the step-by-step animated `HandVisual` sequence playing back visually for the Deaf user — proving true **two-way communication**.

### Step 4: Interactive "Learn ISL" With a Judge (1–2 Minutes)
1. Switch to **"Learn ISL"** and invite a judge to try **Peace** or **Good** in front of the camera.
2. Watch the **Hold Stability (0.9s)** progress bar fill up to 100%, triggering the confetti celebration, chime, and **"Gesture Mastered!"** badge.

### Step 5: Academic Evaluation Rigor & About (1 Minute)
1. Switch to **"Analytics & Model"**:
   - Explain the **Signer-ID split** (`Signers 1–3` train, `Signer 4` val, **`Signer 5` completely unseen → `97.54%` accuracy**), avoiding video-frame leakage.
   - Expand the **Confusion Matrix** and **Per-Class F1-Score** charts.
2. Finish on **"About & Team"** showing SDG alignment, architecture, and honest engineering limitations.
