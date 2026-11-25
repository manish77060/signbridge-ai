import os
import cv2
import time
import argparse
import numpy as np
import pandas as pd
import mediapipe as mp

mp_hands = mp.solutions.hands
mp_drawing = mp.solutions.drawing_utils

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DATASET_DIR = os.path.join(BASE_DIR, "dataset")
RAW_DATA_PATH = os.path.join(DATASET_DIR, "live_collected_samples.csv")

def collect_sign_samples(sign_name: str, signer_id: int, num_samples: int = 50, camera_id: int = 0):
    """
    Interactively records live camera frames, runs MediaPipe Hand tracking,
    and logs the 21 normalized landmarks to a dataset file.
    """
    print(f"\n==================================================")
    print(f" SignBridge AI – Live Gesture Collection Tool")
    print(f" Target Sign: {sign_name}")
    print(f" Signer ID:   {signer_id}")
    print(f" Target Count: {num_samples} samples")
    print(f"==================================================")
    print("Press 's' to start recording samples.")
    print("Press 'q' to abort anytime.")

    cap = cv2.VideoCapture(camera_id)
    if not cap.isOpened():
        print(f"Error: Unable to access camera device {camera_id}.")
        return

    hands = mp_hands.Hands(
        static_image_mode=False,
        max_num_hands=1,
        min_detection_confidence=0.7,
        min_tracking_confidence=0.7
    )

    collected_rows = []
    recording = False
    count = 0

    while cap.isOpened():
        ret, frame = cap.read()
        if not ret:
            print("Failed to grab frame from camera.")
            break

        frame = cv2.flip(frame, 1) # Mirror preview
        h, w, c = frame.shape
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = hands.process(rgb)

        status_text = f"Sign: {sign_name} | Signer: {signer_id}"
        count_text = f"Collected: {count}/{num_samples}"

        if results.multi_hand_landmarks:
            for hand_landmarks in results.multi_hand_landmarks:
                mp_drawing.draw_landmarks(frame, hand_landmarks, mp_hands.HAND_CONNECTIONS)

                if recording and count < num_samples:
                    row = {
                        "sign": sign_name,
                        "signer_id": signer_id,
                        "session_id": 99,
                        "split": "train",
                    }
                    for i, lm in enumerate(hand_landmarks.landmark):
                        row[f"lm{i}_x"] = lm.x
                        row[f"lm{i}_y"] = lm.y
                        row[f"lm{i}_z"] = lm.z
                    collected_rows.append(row)
                    count += 1
                    time.sleep(0.05) # ~20 fps capture

        # HUD Overlay
        color = (0, 255, 0) if recording else (0, 200, 255)
        cv2.putText(frame, status_text, (20, 35), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (255, 255, 255), 2)
        cv2.putText(frame, count_text, (20, 70), cv2.FONT_HERSHEY_SIMPLEX, 0.8, color, 2)
        if not recording:
            cv2.putText(frame, "Press 's' to Start Recording", (20, 110), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 255), 2)
        else:
            cv2.putText(frame, "RECORDING...", (20, 110), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 0, 255), 2)

        cv2.imshow("SignBridge AI – Data Collector", frame)
        key = cv2.waitKey(1) & 0xFF
        if key == ord('s'):
            recording = True
        elif key == ord('q') or count >= num_samples:
            break

    cap.release()
    cv2.destroyAllWindows()
    hands.close()

    if collected_rows:
        df = pd.DataFrame(collected_rows)
        if os.path.exists(RAW_DATA_PATH):
            df.to_csv(RAW_DATA_PATH, mode='a', header=False, index=False)
        else:
            df.to_csv(RAW_DATA_PATH, index=False)
        print(f"\nSuccessfully saved {len(collected_rows)} samples to {RAW_DATA_PATH}!")
    else:
        print("\nNo samples recorded.")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Live ISL Gesture Data Collector")
    parser.add_argument("--sign", type=str, default="Namaste_Hello", help="Name of gesture")
    parser.add_argument("--signer", type=int, default=1, help="Signer numeric ID")
    parser.add_argument("--samples", type=int, default=40, help="Number of frames to collect")
    parser.add_argument("--camera", type=int, default=0, help="Webcam device index")
    args = parser.parse_args()

    collect_sign_samples(args.sign, args.signer, args.samples, args.camera)
