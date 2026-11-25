import numpy as np
from typing import List, Union

class HandFeatureExtractor:
    """
    Extracts scale, translation, and rotation-invariant geometric features
    from 21 MediaPipe hand landmarks.
    Total feature dimensions: 79 features
    """

    @staticmethod
    def extract_features(landmarks: Union[List[dict], np.ndarray]) -> np.ndarray:
        """
        Convert 21 landmarks into invariant feature vector.
        Each landmark is expected to have 'x', 'y', 'z' or be a (21, 3) array.
        """
        if isinstance(landmarks, list):
            coords = np.zeros((21, 3), dtype=np.float32)
            for i, lm in enumerate(landmarks):
                if hasattr(lm, "x"):
                    coords[i] = [lm.x, lm.y, lm.z]
                elif isinstance(lm, dict):
                    coords[i] = [lm.get("x", 0.0), lm.get("y", 0.0), lm.get("z", 0.0)]
                elif isinstance(lm, (list, tuple)):
                    coords[i] = lm[:3]
        else:
            coords = np.array(landmarks, dtype=np.float32)

        if coords.shape != (21, 3):
            raise ValueError(f"Expected landmarks with shape (21, 3), got {coords.shape}")

        # 1. Translate relative to wrist (index 0)
        wrist = coords[0]
        rel_coords = coords - wrist  # (21, 3)

        # 2. Canonical Hand Orientation (Left-hand & Mirror Invariance)
        # In canonical space, Pinky MCP (17) is to the right of Index MCP (5).
        # If user shows a left hand or mirrored webcam (Pinky MCP x < Index MCP x),
        # horizontally flip relative X coordinates so features are invariant!
        if rel_coords[17, 0] < rel_coords[5, 0]:
            rel_coords[:, 0] = -rel_coords[:, 0]

        # 3. Scale normalization using palm reference distance (Wrist -> Middle MCP #9)
        ref_distance = np.linalg.norm(coords[9] - coords[0])
        if ref_distance < 1e-4:
            # Fallback to max span if middle MCP is collapsed
            ref_distance = np.max(np.linalg.norm(rel_coords, axis=1)) + 1e-6
        
        norm_coords = rel_coords / ref_distance  # Shape (21, 3)
        coord_features = norm_coords.flatten()   # 63 features

        # 3. Fingertip indices: Thumb=4, Index=8, Middle=12, Ring=16, Pinky=20
        tip_indices = [4, 8, 12, 16, 20]
        pip_indices = [2, 6, 10, 14, 18]

        # Normalized distances from wrist to each fingertip (5 features)
        wrist_to_tip_distances = [
            np.linalg.norm(norm_coords[tip]) for tip in tip_indices
        ]

        # Adjacent fingertip distances (5 features)
        inter_tip_distances = [
            np.linalg.norm(norm_coords[4] - norm_coords[8]),   # Thumb to Index
            np.linalg.norm(norm_coords[8] - norm_coords[12]),  # Index to Middle
            np.linalg.norm(norm_coords[12] - norm_coords[16]), # Middle to Ring
            np.linalg.norm(norm_coords[16] - norm_coords[20]), # Ring to Pinky
            np.linalg.norm(norm_coords[4] - norm_coords[20]),  # Thumb to Pinky span
        ]

        # Finger extension ratios (tip distance / pip distance) (5 features)
        extension_ratios = []
        for tip, pip in zip(tip_indices, pip_indices):
            pip_dist = np.linalg.norm(norm_coords[pip]) + 1e-5
            tip_dist = np.linalg.norm(norm_coords[tip])
            extension_ratios.append(float(tip_dist / pip_dist))

        # Overall hand openness (mean tip distance from middle MCP #9) (1 feature)
        palm_center = norm_coords[9]
        openness = float(np.mean([np.linalg.norm(norm_coords[tip] - palm_center) for tip in tip_indices]))

        # Concatenate all features: 63 + 5 + 5 + 5 + 1 = 79 features
        features = np.concatenate([
            coord_features,
            np.array(wrist_to_tip_distances, dtype=np.float32),
            np.array(inter_tip_distances, dtype=np.float32),
            np.array(extension_ratios, dtype=np.float32),
            np.array([openness], dtype=np.float32)
        ])

        return features
