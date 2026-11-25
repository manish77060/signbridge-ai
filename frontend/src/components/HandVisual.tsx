import React from 'react';
import landmarksData from './signLandmarks.json';

interface HandVisualProps {
  signName: string;
  className?: string;
  showEmoji?: boolean;
}

const CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],       // Thumb
  [0, 5], [5, 6], [6, 7], [7, 8],       // Index
  [0, 9], [9, 10], [10, 11], [11, 12],   // Middle
  [0, 13], [13, 14], [14, 15], [15, 16], // Ring
  [0, 17], [17, 18], [18, 19], [19, 20], // Pinky
  [5, 9], [9, 13], [13, 17]             // Palm base
];

const EMOJIS: Record<string, string> = {
  Namaste_Hello: '🙏',
  Thank_You: '🤝',
  Yes: '✊',
  No: '🤏',
  Please: '🤲',
  Help: '🆘',
  Good: '👍',
  Bad: '👎',
  Water: '💧',
  Food: '🍽️',
  Mother: '👩',
  Father: '👨',
  I_Love_You: '🤟',
  Peace: '✌️',
  Stop: '✋'
};

const TIP_INDICES = new Set([4, 8, 12, 16, 20]);

export const HandVisual: React.FC<HandVisualProps> = ({
  signName,
  className = 'w-full h-36',
  showEmoji = true
}) => {
  const reactId = React.useId().replace(/:/g, '');
  const normalize = (s: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const searchKey = normalize(signName);

  const key = Object.keys(landmarksData).find(
    k => normalize(k) === searchKey
  ) || 'Namaste_Hello';

  const points: [number, number][] = (landmarksData as any)[key] || (landmarksData as any)['Namaste_Hello'];
  const emoji = EMOJIS[key] || '✋';

  const palmPoints = `${points[0][0]},${points[0][1]} ${points[5][0]},${points[5][1]} ${points[9][0]},${points[9][1]} ${points[13][0]},${points[13][1]} ${points[17][0]},${points[17][1]}`;

  // Unique ID prefix to avoid gradient ID collisions across multiple cards
  const idPrefix = `hand-${reactId}`;

  return (
    <div className={`relative rounded-xl overflow-hidden bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm ${className}`}>
      <svg
        viewBox="0 0 320 240"
        className="w-full h-full select-none"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <linearGradient id={`${idPrefix}-bg-light`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#f8fafc" />
          </linearGradient>
          <linearGradient id={`${idPrefix}-glow`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0d9488" />
            <stop offset="100%" stopColor="#0891b2" />
          </linearGradient>
        </defs>

        {/* Card Background */}
        <rect width="320" height="240" rx="12" fill={`url(#${idPrefix}-bg-light)`} />

        {/* Ambient Radial Glow */}
        <circle cx="160" cy="120" r="75" fill="rgba(13, 148, 136, 0.06)" />

        {/* Palm Contour Underlay */}
        <polygon
          points={palmPoints}
          fill="rgba(13, 148, 136, 0.10)"
          stroke="rgba(13, 148, 136, 0.35)"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />

        {/* Anatomical Bone Lines */}
        {CONNECTIONS.map(([startIdx, endIdx], i) => {
          const p1 = points[startIdx];
          const p2 = points[endIdx];
          return (
            <line
              key={i}
              x1={p1[0]}
              y1={p1[1]}
              x2={p2[0]}
              y2={p2[1]}
              stroke={`url(#${idPrefix}-glow)`}
              strokeWidth="4"
              strokeLinecap="round"
            />
          );
        })}

        {/* 21 Hand Joints */}
        {points.map((p, idx) => {
          const isTip = TIP_INDICES.has(idx);
          const r = isTip ? 6 : 4;
          const outerR = r + 2;
          const fill = isTip ? '#0284c7' : '#0d9488';

          return (
            <g key={idx}>
              <circle cx={p[0]} cy={p[1]} r={outerR} fill="rgba(255, 255, 255, 0.9)" />
              <circle
                cx={p[0]}
                cy={p[1]}
                r={r}
                fill={fill}
                stroke="#0f172a"
                strokeWidth="1.2"
              />
            </g>
          );
        })}
      </svg>

      {/* Floating Emoji Badge */}
      {showEmoji && (
        <div className="absolute top-2.5 right-2.5 w-8 h-8 rounded-lg bg-white/90 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700/80 backdrop-blur-sm flex items-center justify-center text-sm shadow-sm pointer-events-none">
          <span>{emoji}</span>
        </div>
      )}
    </div>
  );
};
