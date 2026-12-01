/**
 * Shared 21-point MediaPipe hand skeleton renderer for LiveTranslator and LearnISL.
 */
const HAND_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],       // Thumb
  [0, 5], [5, 6], [6, 7], [7, 8],       // Index
  [0, 9], [9, 10], [10, 11], [11, 12],  // Middle
  [0, 13], [13, 14], [14, 15], [15, 16],// Ring
  [0, 17], [17, 18], [18, 19], [19, 20],// Pinky
  [5, 9], [9, 13], [13, 17],            // Palm base
];

const FINGERTIP_INDICES = new Set([4, 8, 12, 16, 20]);

export function drawHandSkeleton(
  ctx: CanvasRenderingContext2D,
  landmarks: { x: number; y: number }[],
  width: number,
  height: number,
  strokeColor: string = '#2dd4bf'
): void {
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = strokeColor;

  for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
    const p1 = landmarks[startIdx];
    const p2 = landmarks[endIdx];
    if (!p1 || !p2) continue;
    ctx.beginPath();
    ctx.moveTo(p1.x * width, p1.y * height);
    ctx.lineTo(p2.x * width, p2.y * height);
    ctx.stroke();
  }

  for (let i = 0; i < landmarks.length; i++) {
    const p = landmarks[i];
    if (!p) continue;
    const x = p.x * width;
    const y = p.y * height;

    ctx.beginPath();
    const isTip = FINGERTIP_INDICES.has(i);
    ctx.arc(x, y, isTip ? 5 : 3.5, 0, 2 * Math.PI);
    ctx.fillStyle = isTip ? '#38bdf8' : '#ffffff';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#0f172a';
    ctx.stroke();
  }
}
