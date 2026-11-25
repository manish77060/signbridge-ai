import os
import sys
import numpy as np

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))
from backend.training.generate_isl_dataset import get_base_hand_posture, ISL_SIGNS

SIGNS_DIR_PUBLIC = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "frontend", "public", "signs"))
SIGNS_DIR_DIST = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "frontend", "dist", "signs"))
os.makedirs(SIGNS_DIR_PUBLIC, exist_ok=True)
os.makedirs(SIGNS_DIR_DIST, exist_ok=True)

CONNECTIONS = [
    (0, 1), (1, 2), (2, 3), (3, 4),       # Thumb
    (0, 5), (5, 6), (6, 7), (7, 8),       # Index
    (0, 9), (9, 10), (10, 11), (11, 12),   # Middle
    (0, 13), (13, 14), (14, 15), (15, 16), # Ring
    (0, 17), (17, 18), (18, 19), (19, 20), # Pinky
    (5, 9), (9, 13), (13, 17)             # Palm
]

EMOJIS = {
    "Namaste_Hello": "🙏",
    "Thank_You": "🤝",
    "Yes": "✊",
    "No": "🤏",
    "Please": "🤲",
    "Help": "🆘",
    "Good": "👍",
    "Bad": "👎",
    "Water": "💧",
    "Food": "🍽️",
    "Mother": "👩",
    "Father": "👨",
    "I_Love_You": "🤟",
    "Peace": "✌️",
    "Stop": "✋"
}

def generate_svg(sign_name: str, coords: np.ndarray, width: int = 320, height: int = 240) -> str:
    # Scale coordinates to SVG canvas
    # Find bounding box of coords to center gracefully
    min_x, max_x = coords[:, 0].min(), coords[:, 0].max()
    min_y, max_y = coords[:, 1].min(), coords[:, 1].max()

    span_x = max(max_x - min_x, 0.2)
    span_y = max(max_y - min_y, 0.2)
    
    # Target box in SVG
    pad = 32
    target_w = width - pad * 2
    target_h = height - pad * 2
    
    scale = min(target_w / span_x, target_h / span_y) * 0.95
    center_x = (min_x + max_x) / 2.0
    center_y = (min_y + max_y) / 2.0

    svg_coords = []
    for i in range(21):
        sx = (coords[i, 0] - center_x) * scale + (width / 2.0)
        sy = (coords[i, 1] - center_y) * scale + (height / 2.0) + 8
        svg_coords.append((sx, sy))

    # Bone lines
    lines_svg = []
    for s, e in CONNECTIONS:
        p1 = svg_coords[s]
        p2 = svg_coords[e]
        lines_svg.append(f'<line x1="{p1[0]:.1f}" y1="{p1[1]:.1f}" x2="{p2[0]:.1f}" y2="{p2[1]:.1f}" stroke="url(#tealGlow)" stroke-width="4.5" stroke-linecap="round"/>')

    # Palm polygon underlay (Wrist 0, Index MCP 5, Middle MCP 9, Ring MCP 13, Pinky MCP 17)
    palm_pts = f"{svg_coords[0][0]:.1f},{svg_coords[0][1]:.1f} {svg_coords[5][0]:.1f},{svg_coords[5][1]:.1f} {svg_coords[9][0]:.1f},{svg_coords[9][1]:.1f} {svg_coords[13][0]:.1f},{svg_coords[13][1]:.1f} {svg_coords[17][0]:.1f},{svg_coords[17][1]:.1f}"
    palm_polygon = f'<polygon points="{palm_pts}" fill="rgba(20, 184, 166, 0.15)" stroke="rgba(45, 212, 191, 0.3)" stroke-width="1.5" stroke-linejoin="round"/>'

    # Joints circles
    joints_svg = []
    tip_indices = {4, 8, 12, 16, 20}
    for i in range(21):
        p = svg_coords[i]
        is_tip = i in tip_indices
        r = 6.5 if is_tip else 4.5
        fill = "#38bdf8" if is_tip else "#f8fafc"
        outer_r = r + 2.5
        joints_svg.append(f'<circle cx="{p[0]:.1f}" cy="{p[1]:.1f}" r="{outer_r:.1f}" fill="rgba(15, 23, 42, 0.8)"/>')
        joints_svg.append(f'<circle cx="{p[0]:.1f}" cy="{p[1]:.1f}" r="{r:.1f}" fill="{fill}" stroke="#0f172a" stroke-width="1.5"/>')

    emoji = EMOJIS.get(sign_name, "✋")

    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="100%" height="100%">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#04070d"/>
    </linearGradient>
    <linearGradient id="tealGlow" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#2dd4bf"/>
      <stop offset="100%" stop-color="#06b6d4"/>
    </linearGradient>
  </defs>
  <rect width="{width}" height="{height}" rx="16" fill="url(#bgGrad)" stroke="#1e293b" stroke-width="1.5"/>
  <!-- Ambient glow background -->
  <circle cx="{width/2:.1f}" cy="{height/2:.1f}" r="70" fill="rgba(20, 184, 166, 0.08)" filter="blur(20px)"/>
  
  <!-- Palm underlay -->
  {palm_polygon}
  
  <!-- Bones -->
  {''.join(lines_svg)}
  
  <!-- Joints -->
  {''.join(joints_svg)}
  
  <!-- Emoji Badge in top-right -->
  <g transform="translate({width - 44}, 12)">
    <rect width="32" height="32" rx="8" fill="rgba(30, 41, 59, 0.7)" stroke="#334155" stroke-width="1"/>
    <text x="16" y="21" font-size="16" text-anchor="middle" dominant-baseline="middle">{emoji}</text>
  </g>
</svg>'''
    return svg

def main():
    print("Generating hand gesture SVG illustrations for all 15 signs...")
    for sign in ISL_SIGNS:
        coords = get_base_hand_posture(sign)
        svg_content = generate_svg(sign, coords)
        
        fname = f"{sign.lower()}.svg"
        path_pub = os.path.join(SIGNS_DIR_PUBLIC, fname)
        path_dist = os.path.join(SIGNS_DIR_DIST, fname)
        
        with open(path_pub, "w", encoding="utf-8") as f:
            f.write(svg_content)
        with open(path_dist, "w", encoding="utf-8") as f:
            f.write(svg_content)
            
    print(f"Generated {len(ISL_SIGNS)} SVG illustrations in {SIGNS_DIR_PUBLIC} and {SIGNS_DIR_DIST}.")

if __name__ == "__main__":
    main()
