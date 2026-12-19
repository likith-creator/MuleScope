import { motion } from 'framer-motion';
import { formatCount } from '../../lib/format';

export interface ConfusionMatrixProps {
  tp: number;
  fp: number;
  fn: number;
  tn: number;
}

export function ConfusionMatrix({ tp, fp, fn, tn }: ConfusionMatrixProps) {
  const total = Math.max(1, tp + fp + fn + tn);
  const pct = (v: number) => `${((v / total) * 100).toFixed(1)}%`;

  // Height of TN cube scales gently with TN proportion
  const tnHeight = Math.max(46, Math.min(88, 36 + (tn / total) * 56));
  const fpHeight = Math.max(14, Math.min(48, 12 + (fp / total) * 120));
  const tpHeight = Math.max(12, Math.min(48, 10 + (tp / total) * 100));
  const fnHeight = Math.max(12, Math.min(48, 10 + (fn / total) * 100));

  // Helper to draw a glowing 3D isometric prism centered at (cx, baseY)
  const renderIsoCube = (
    cx: number,
    baseY: number,
    w: number,
    d: number,
    h: number,
    topColor: string,
    leftColor: string,
    rightColor: string,
    strokeColor: string,
    glowId: string,
  ) => {
    const topY = baseY - h;
    // Diamond base vertices: top, right, bottom, left
    const bt = `${cx},${baseY - d}`;
    const br = `${cx + w},${baseY}`;
    const bb = `${cx},${baseY + d}`;
    const bl = `${cx - w},${baseY}`;

    const tt = `${cx},${topY - d}`;
    const tr = `${cx + w},${topY}`;
    const tb = `${cx},${topY + d}`;
    const tl = `${cx - w},${topY}`;

    return (
      <g filter={`url(#${glowId})`}>
        {/* Floor glow pad */}
        <polygon
          points={`${bt} ${br} ${bb} ${bl}`}
          fill={strokeColor}
          fillOpacity="0.18"
          stroke={strokeColor}
          strokeWidth="1"
          strokeOpacity="0.45"
        />
        {/* Left face */}
        <polygon
          points={`${tl} ${tb} ${bb} ${bl}`}
          fill={leftColor}
          fillOpacity="0.72"
          stroke={strokeColor}
          strokeWidth="1"
          strokeOpacity="0.6"
        />
        {/* Right face */}
        <polygon
          points={`${tr} ${tb} ${bb} ${br}`}
          fill={rightColor}
          fillOpacity="0.85"
          stroke={strokeColor}
          strokeWidth="1"
          strokeOpacity="0.75"
        />
        {/* Top face */}
        <polygon
          points={`${tt} ${tr} ${tb} ${tl}`}
          fill={topColor}
          fillOpacity="0.88"
          stroke={strokeColor}
          strokeWidth="1.2"
        />
      </g>
    );
  };

  return (
    <div className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#070e18]/90 p-5 backdrop-blur-xl shadow-[0_12px_48px_rgba(0,0,0,0.55)]">
      {/* Header */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-lg text-white">Confusion matrix</h3>
          <p className="text-xs text-ink-muted">Live classification split at selected threshold</p>
        </div>
        <span className="rounded-full border border-white/[0.12] bg-white/[0.04] px-3 py-1 font-mono text-[11px] text-ink-muted">
          {`${formatCount(total)} accounts`}
        </span>
      </div>

      {/* Isometric 3D Stage */}
      <div className="relative mt-2 flex flex-1 items-center justify-center">
        {/* Breathing cyan ambient halo behind TN cube */}
        <motion.div
          animate={{ opacity: [0.35, 0.72, 0.35], scale: [0.94, 1.08, 0.94] }}
          transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(circle at 68% 58%, rgba(45,212,191,0.22) 0%, transparent 45%), radial-gradient(circle at 52% 38%, rgba(245,158,11,0.14) 0%, transparent 35%), radial-gradient(circle at 46% 74%, rgba(168,85,247,0.14) 0%, transparent 35%)',
          }}
        />

        <svg viewBox="0 0 560 400" className="relative z-10 h-full w-full max-h-[410px]">
          <defs>
            <filter id="cm-glow-cyan" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="cm-glow-amber" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="4.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="cm-glow-purple" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="4.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="cm-pulse" x="-100%" y="-100%" width="300%" height="300%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Isometric perspective floor grid */}
          <g stroke="rgba(148,163,184,0.1)" strokeWidth="1">
            {[-2, -1, 0, 1, 2].map((i) => (
              <line key={`g1-${i}`} x1={120 + i * 52} y1={280 - i * 26} x2={340 + i * 52} y2={390 - i * 26} />
            ))}
            {[-2, -1, 0, 1, 2].map((i) => (
              <line key={`g2-${i}`} x1={140 + i * 52} y1={310 + i * 26} x2={360 + i * 52} y2={200 + i * 26} />
            ))}
          </g>

          {/* Axis Labels */}
          <text
            x="170"
            y="368"
            fill="rgba(148,163,184,0.75)"
            fontSize="10"
            fontFamily="JetBrains Mono, ui-monospace, monospace"
            transform="rotate(26 170 368)"
          >
            ACTUAL: MULE / LEGIT
          </text>
          <text
            x="345"
            y="376"
            fill="rgba(148,163,184,0.75)"
            fontSize="10"
            fontFamily="JetBrains Mono, ui-monospace, monospace"
            transform="rotate(-26 345 376)"
          >
            PREDICTED: FLAGGED / CLEARED
          </text>

          {/* Continuously glowing energy streams from incoming source cube to all 4 quadrants */}
          {[
            { d: 'M 148 168 C 190 190, 210 185, 250 185', color: '#f5a623', dur: '2.1s' }, // -> FP
            { d: 'M 148 182 C 195 215, 190 250, 200 280', color: '#2dd4bf', dur: '2.5s' }, // -> TP
            { d: 'M 155 188 C 210 218, 235 280, 255 318', color: '#a855f7', dur: '2.8s' }, // -> FN
            { d: 'M 155 178 C 230 205, 280 215, 365 258', color: '#38bdf8', dur: '1.9s' }, // -> TN
          ].map((stream, i) => (
            <g key={i}>
              {/* Base soft neon ribbon */}
              <path
                d={stream.d}
                fill="none"
                stroke={stream.color}
                strokeWidth="3.5"
                strokeOpacity="0.22"
                strokeLinecap="round"
              />
              {/* Continuously flowing light dashes */}
              <motion.path
                d={stream.d}
                fill="none"
                stroke={stream.color}
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeDasharray="18 42"
                animate={{ strokeDashoffset: [60, 0] }}
                transition={{ duration: 1.4 + i * 0.2, repeat: Infinity, ease: 'linear' }}
                filter="url(#cm-pulse)"
              />
              {/* Bright photon dot */}
              <circle r="3" fill="#ffffff" filter="url(#cm-pulse)">
                <animateMotion dur={stream.dur} repeatCount="indefinite" path={stream.d} />
              </circle>
            </g>
          ))}

          {/* Incoming Source Cube (Top-Left) */}
          <motion.g
            animate={{ y: [-3, 3, -3] }}
            transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
          >
            {renderIsoCube(132, 185, 26, 13, 34, '#7dd3fc', '#0ea5e9', '#0369a1', '#38bdf8', 'cm-glow-cyan')}
          </motion.g>

          {/* TP Block (Bottom-Left — Emerald/Teal) */}
          {renderIsoCube(195, 290, 32, 16, tpHeight, '#5eead4', '#0f766e', '#115e59', '#2dd4bf', 'cm-glow-cyan')}

          {/* FP Block (Top-Right — Glowing Amber) */}
          <motion.g
            animate={{ y: [-2, 2, -2] }}
            transition={{ duration: 3.1, repeat: Infinity, ease: 'easeInOut' }}
          >
            {renderIsoCube(280, 198, 34, 17, fpHeight, '#fde047', '#d97706', '#b45309', '#f59e0b', 'cm-glow-amber')}
          </motion.g>

          {/* FN Block (Bottom-Middle — Glowing Purple) */}
          {renderIsoCube(268, 336, 30, 15, fnHeight, '#c084fc', '#7e22ce', '#581c87', '#a855f7', 'cm-glow-purple')}

          {/* TN Tall Hero Cube (Right — Tall Glowing Cyan/Teal) */}
          <motion.g
            animate={{ y: [-2.5, 2.5, -2.5] }}
            transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
          >
            {renderIsoCube(390, 295, 42, 21, tnHeight, '#67e8f9', '#0891b2', '#0e7490', '#22d3ee', 'cm-glow-cyan')}
          </motion.g>

          {/* Callout Labels with leader lines */}
          {/* TP Label */}
          <line x1="158" y1="278" x2="122" y2="256" stroke="rgba(148,163,184,0.45)" strokeWidth="1" />
          <text x="114" y="252" textAnchor="end" fill="#ffffff" fontSize="15" fontFamily="JetBrains Mono, monospace" fontWeight="700">
            {formatCount(tp)}{' '}
            <tspan fontSize="11" fill="#5eead4" fontWeight="500">{`(${pct(tp)})`}</tspan>
          </text>
          <text x="114" y="266" textAnchor="end" fill="#e2e8f0" fontSize="11" fontWeight="600">True Positives</text>
          <text x="114" y="279" textAnchor="end" fill="rgba(148,163,184,0.8)" fontSize="10">Mules caught</text>

          {/* FP Label */}
          <line x1="312" y1="168" x2="342" y2="146" stroke="rgba(245,158,11,0.55)" strokeWidth="1" />
          <text x="348" y="146" fill="#fbbf24" fontSize="15" fontFamily="JetBrains Mono, monospace" fontWeight="700">
            {formatCount(fp)}{' '}
            <tspan fontSize="11" fill="#fde68a" fontWeight="500">{`(${pct(fp)})`}</tspan>
          </text>
          <text x="348" y="161" fill="#e2e8f0" fontSize="11" fontWeight="600">False Positives</text>
          <text x="348" y="174" fill="rgba(148,163,184,0.8)" fontSize="10">False alarms</text>

          {/* FN Label */}
          <line x1="302" y1="330" x2="332" y2="318" stroke="rgba(168,85,247,0.55)" strokeWidth="1" />
          <text x="338" y="318" fill="#e9d5ff" fontSize="15" fontFamily="JetBrains Mono, monospace" fontWeight="700">
            {formatCount(fn)}{' '}
            <tspan fontSize="11" fill="#c084fc" fontWeight="500">{`(${pct(fn)})`}</tspan>
          </text>
          <text x="338" y="332" fill="#e2e8f0" fontSize="11" fontWeight="600">False Negatives</text>
          <text x="338" y="345" fill="rgba(148,163,184,0.8)" fontSize="10">Missed mules</text>

          {/* TN Label */}
          <line x1="432" y1="224" x2="458" y2="206" stroke="rgba(34,211,238,0.6)" strokeWidth="1" />
          <text x="462" y="206" fill="#67e8f9" fontSize="15" fontFamily="JetBrains Mono, monospace" fontWeight="700">
            {formatCount(tn)}{' '}
            <tspan fontSize="11" fill="#a5f3fc" fontWeight="500">{`(${pct(tn)})`}</tspan>
          </text>
          <text x="462" y="220" fill="#e2e8f0" fontSize="11" fontWeight="600">True Negatives</text>
          <text x="462" y="233" fill="rgba(148,163,184,0.8)" fontSize="10">Legit cleared</text>
        </svg>
      </div>
    </div>
  );
}