import { useEffect, useRef, useState } from 'react';
import { formatCount } from '../../lib/format';

export interface VortexNode {
  id: string;
  label: string;
  sublabel: string;
  role: 'target' | 'counterparty' | 'bank';
  color: string;
  amount?: string;
  timestamp?: string;
}

export interface RingVortexChartProps {
  centerAccountId: string;
  bankName: string;
  entries: {
    id: string;
    direction: 'in' | 'out';
    counterpartyId: string;
    counterpartyBank: string;
    amount: number;
    timestamp: string;
  }[];
}

function fmt(amount: number): string {
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)}L`;
  return `₹${formatCount(Math.round(amount))}`;
}

export function RingVortexChart({ centerAccountId, bankName, entries }: RingVortexChartProps) {
  const topEntries = entries.slice(0, 4);
  const uniqueBanks = Array.from(new Set(topEntries.map((e) => e.counterpartyBank))).slice(0, 2);

  const orbitNodes: VortexNode[] = [
    ...topEntries.map((e, i) => ({
      id: `${e.counterpartyId}-${i}`,
      label: e.counterpartyId,
      sublabel: e.counterpartyBank,
      role: 'counterparty' as const,
      color: e.direction === 'out' ? '#f5a623' : '#34d399',
      amount: `${e.direction === 'out' ? '−' : '+'}${fmt(e.amount)}`,
      timestamp: e.timestamp,
    })),
    ...uniqueBanks.map((b, i) => ({
      id: `bank-${i}`,
      label: b,
      sublabel: 'BANK',
      role: 'bank' as const,
      color: '#38bdf8',
    })),
  ].slice(0, 6);

  // Continuous 3D orbital angle
  const [angle, setAngle] = useState(0);
  const tiltRef = useRef({ x: 0.48, y: 0 }); // default isometric tilt in radians
  const [tilt, setTilt] = useState({ x: 0.48, y: 0 });

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setAngle((prev) => prev + dt * 0.55); // smooth constant 3D spin
      setTilt((prev) => ({
        x: prev.x + (tiltRef.current.x - prev.x) * 0.08,
        y: prev.y + (tiltRef.current.y - prev.y) * 0.08,
      }));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    tiltRef.current = { x: 0.48 + ny * 0.35, y: nx * 0.35 };
  };

  const handleMouseLeave = () => {
    tiltRef.current = { x: 0.48, y: 0 };
  };

  const cx = 200;
  const cy = 185;
  const radius = 122;
  const focal = 420;

  // Project a 3D point (x, y, z) onto 2D screen coordinates
  const project = (x: number, y: number, z: number) => {
    // Rotate around Y (mouse pan)
    const cosY = Math.cos(tilt.y);
    const sinY = Math.sin(tilt.y);
    const rx = x * cosY - z * sinY;
    const rz1 = x * sinY + z * cosY;

    // Rotate around X (orbital tilt)
    const cosX = Math.cos(tilt.x);
    const sinX = Math.sin(tilt.x);
    const ry = y * cosX - rz1 * sinX;
    const rz = y * sinX + rz1 * cosX;

    const scale = focal / (focal + rz);
    return {
      sx: cx + rx * scale,
      sy: cy + ry * scale,
      z: rz,
      scale,
    };
  };

  // Compute 3D orbital ellipse points for smooth tilted ring tracks
  const buildRingPath = (r: number, tiltOffset = 0, spin = 0) => {
    const pts: string[] = [];
    const segs = 48;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2 + spin;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const y = Math.sin(a + tiltOffset) * r * (tiltOffset === 0 ? 0 : 0.35);
      const p = project(x, y, z);
      pts.push(`${i === 0 ? 'M' : 'L'} ${p.sx.toFixed(1)} ${p.sy.toFixed(1)}`);
    }
    return pts.join(' ');
  };

  // Compute live 3D positions for orbiting nodes
  const projectedNodes = orbitNodes.map((node, idx) => {
    const a = angle + (idx / Math.max(1, orbitNodes.length)) * Math.PI * 2;
    const yWave = Math.sin(angle * 2 + idx * 1.4) * 18;
    const x = Math.cos(a) * radius;
    const z = Math.sin(a) * radius;
    const p = project(x, yWave, z);

    // Mid-point for curved 3D energy arc back to core
    const mid = project(x * 0.5, yWave * 0.5 - 22, z * 0.5);
    // Photon traveling along the arc (0..1)
    const t = (angle * 0.8 + idx * 0.31) % 1;
    const px = (1 - t) * (1 - t) * p.sx + 2 * (1 - t) * t * mid.sx + t * t * cx;
    const py = (1 - t) * (1 - t) * p.sy + 2 * (1 - t) * t * mid.sy + t * t * cy;

    return { ...node, ...p, mid, px, py };
  });

  // Sort back-to-front by Z depth so front nodes overlap rear nodes properly
  const backNodes = projectedNodes.filter((n) => n.z >= 0).sort((a, b) => b.z - a.z);
  const frontNodes = projectedNodes.filter((n) => n.z < 0).sort((a, b) => b.z - a.z);

  const renderNode = (node: (typeof projectedNodes)[number]) => {
    const opacity = Math.max(0.45, Math.min(1, 0.85 - node.z / 300));
    const r = 13 * node.scale;
    const arcD = `M ${node.sx.toFixed(1)} ${node.sy.toFixed(1)} Q ${node.mid.sx.toFixed(1)} ${node.mid.sy.toFixed(1)} ${cx} ${cy}`;

    return (
      <g key={node.id} opacity={opacity}>
        {/* Curved 3D energy tether */}
        <path
          d={arcD}
          fill="none"
          stroke={node.color}
          strokeWidth={1.6 * node.scale}
          strokeOpacity="0.45"
          filter="url(#glow3d)"
        />
        {/* Moving photon dot flowing into the core */}
        <circle cx={node.px} cy={node.py} r={3.2 * node.scale} fill="#ffffff" filter="url(#glow3d)" />

        {/* Node 3D halo */}
        <circle
          cx={node.sx}
          cy={node.sy}
          r={r * 1.45}
          fill={node.color}
          fillOpacity="0.18"
          stroke={node.color}
          strokeWidth={1.3 * node.scale}
          filter="url(#glow3d)"
        />
        {/* Node solid sphere */}
        <circle cx={node.sx} cy={node.sy} r={r * 0.72} fill={node.color} />
        <circle
          cx={node.sx - r * 0.2}
          cy={node.sy - r * 0.2}
          r={r * 0.28}
          fill="#ffffff"
          fillOpacity="0.9"
        />

        {/* Label + amount */}
        <text
          x={node.sx}
          y={node.sy - r * 1.75}
          textAnchor="middle"
          fill="#ffffff"
          fontSize={Math.max(8, 10 * node.scale)}
          fontFamily="JetBrains Mono, ui-monospace, monospace"
          fontWeight="600"
        >
          {node.label.length > 12 ? `${node.label.slice(0, 10)}…` : node.label}
        </text>
        {node.amount && (
          <text
            x={node.sx}
            y={node.sy + r * 2.4}
            textAnchor="middle"
            fill={node.color}
            fontSize={Math.max(8, 9.5 * node.scale)}
            fontFamily="JetBrains Mono, ui-monospace, monospace"
            fontWeight="600"
          >
            {node.amount}
          </text>
        )}
      </g>
    );
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative flex cursor-grab flex-col items-center justify-center overflow-hidden rounded-2xl border border-white/[0.08] bg-[#070e18]/90 p-4 backdrop-blur-xl shadow-[0_12px_40px_rgba(0,0,0,0.45)] active:cursor-grabbing"
    >
      {/* Ambient radial depth glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 50%, rgba(56,189,248,0.16) 0%, rgba(255,77,77,0.09) 38%, transparent 70%)',
        }}
      />

      <svg viewBox="0 0 400 370" className="relative z-10 h-[340px] w-full max-w-[400px]">
        <defs>
          <filter id="glow3d" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <radialGradient id="core3d" cx="35%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#ff9999" />
            <stop offset="45%" stopColor="#ff4d4d" />
            <stop offset="100%" stopColor="#7f1d1d" />
          </radialGradient>
        </defs>

        {/* 3D tilted gyroscope tracks */}
        <path
          d={buildRingPath(radius, 0, angle)}
          fill="none"
          stroke="rgba(56,189,248,0.28)"
          strokeWidth="1.2"
          strokeDasharray="6 8"
        />
        <path
          d={buildRingPath(radius * 0.78, 1.1, -angle * 1.2)}
          fill="none"
          stroke="rgba(196,241,53,0.25)"
          strokeWidth="1"
          strokeDasharray="4 6"
        />
        <path
          d={buildRingPath(radius * 0.56, -1.2, angle * 1.6)}
          fill="none"
          stroke="rgba(255,77,77,0.3)"
          strokeWidth="1"
        />

        {/* Back hemisphere nodes (behind core) */}
        {backNodes.map(renderNode)}

        {/* Central 3D target sphere */}
        <g>
          <circle
            cx={cx}
            cy={cy}
            r="34"
            fill="#ff4d4d"
            fillOpacity="0.16"
            stroke="#ff4d4d"
            strokeWidth="1.6"
            filter="url(#glow3d)"
          />
          <circle cx={cx} cy={cy} r="20" fill="url(#core3d)" filter="url(#glow3d)" />
          <text
            x={cx}
            y={cy + 36}
            textAnchor="middle"
            fill="#ffffff"
            fontSize="10.5"
            fontFamily="JetBrains Mono, ui-monospace, monospace"
            fontWeight="700"
          >
            {centerAccountId}
          </text>
          <text
            x={cx}
            y={cy + 48}
            textAnchor="middle"
            fill="rgba(148,163,184,0.9)"
            fontSize="8.5"
            fontFamily="JetBrains Mono, ui-monospace, monospace"
          >
            {bankName}
          </text>
        </g>

        {/* Front hemisphere nodes (in front of core) */}
        {frontNodes.map(renderNode)}
      </svg>

      <div className="relative z-10 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#c4f135] shadow-[0_0_8px_#c4f135]" />
        <span>Interactive 3D orbital flow · move cursor to tilt</span>
      </div>
    </div>
  );
}