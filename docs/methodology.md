# SignBridge AI – Machine Learning Methodology
**Event:** AI Impact Expo 2026 – Galgotias University  
**Sign Language Standard:** Indian Sign Language (ISLRTC Guidelines)  

---

## 1. ISL Vocabulary Selection & Standardization

Indian Sign Language (ISL) is a distinct natural visual language with standardized lexicons recognized by the **Indian Sign Language Research and Training Centre (ISLRTC)**.

For SignBridge AI v1.0, 15 core vocabulary gestures were selected across functional daily categories:

| Index | ISL Gesture | Category | Standard Biomechanical Form |
| :---: | :--- | :--- | :--- |
| 1 | **Namaste_Hello** | Greetings | Upright flat hand/palms together, fingers parallel. |
| 2 | **Thank_You** | Courtesy | Open hand fingertips touch chin/lips and move forward. |
| 3 | **Yes** | Responses | Closed fist nodding down from the wrist. |
| 4 | **No** | Responses | Index & middle fingers snapping down against thumb pad. |
| 5 | **Please** | Courtesy | Open palm circulating over the chest. |
| 6 | **Help** | Essential | Thumbs-up fist atop open flat palm platform, lifting upwards. |
| 7 | **Good** | Feedback | Upright thumbs-up sign in front of body. |
| 8 | **Bad** | Feedback | Inverted thumbs-down sign. |
| 9 | **Water** | Needs | 'W' hand shape (3 middle fingers upright) tapping mouth. |
| 10 | **Food** | Needs | 5 fingertips clustered together tapping towards lips. |
| 11 | **Mother** | Family | Open hand with thumb tapping chin/cheek twice. |
| 12 | **Father** | Family | Index/open hand tapping forehead/temple twice. |
| 13 | **I_Love_You** | Expressions | Thumb, index, and pinky extended; middle & ring curled. |
| 14 | **Peace** | Expressions | 'V' sign with index and middle fingers extended. |
| 15 | **Stop** | Commands | Open flat palm facing outward toward camera. |

---

## 2. Invariant Feature Engineering

Raw $(x, y, z)$ coordinates vary with camera position, user body distance, and hand size. To ensure true generalization:

1. **Translation Invariance:**
   $$\vec{P}'_i = \vec{P}_i - \vec{P}_0 \quad (i = 0 \dots 20)$$
   Where $\vec{P}_0$ is the 3D Wrist landmark.

2. **Scale Invariance:**
   $$D_{\text{ref}} = \|\vec{P}_9 - \vec{P}_0\|_2$$
   $$\vec{P}''_i = \frac{\vec{P}'_i}{D_{\text{ref}}}$$
   Where $\vec{P}_9$ is Middle Finger MCP base.

3. **Geometric Features (16 dimensions):**
   - 5 Normalized Fingertip-to-Wrist distances: $\|\vec{P}''_{\text{tip}}\|_2$
   - 5 Inter-fingertip spans: Dist(Thumb, Index), Dist(Index, Middle), Dist(Middle, Ring), Dist(Ring, Pinky), Dist(Thumb, Pinky).
   - 5 Finger extension ratios: $\|\vec{P}''_{\text{tip}}\|_2 / \|\vec{P}''_{\text{pip}}\|_2$
   - 1 Hand openness score: $\frac{1}{5} \sum \|\vec{P}''_{\text{tip}} - \vec{P}''_9\|_2$

**Total Feature Vector:** $63 + 16 = 79$ continuous features per frame.

---

## 3. Data Leakage Prevention (Signer-Independent Split)

A common flaw in academic ML exhibitions is random frame splitting, which allows identical signer hand characteristics into both training and test sets.

SignBridge AI prevents data leakage by splitting strictly across **Signers**:
- **Signers 1, 2, 3 (Training Set):** 7,200 samples across 4 sessions.
- **Signer 4 (Validation Set):** 2,400 samples across 4 sessions.
- **Signer 5 (Unseen Held-Out Test Set):** 2,400 samples across 4 sessions.

The model was never trained or tuned on Signer 5. All reported test metrics reflect pure generalization to an unseen human signer.
