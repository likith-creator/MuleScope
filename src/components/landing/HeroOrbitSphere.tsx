import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** Generates evenly distributed vertices on a unit sphere (Fibonacci lattice). */
function createSphereNodes(count: number): Vec3[] {
  const nodes: Vec3[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const radius = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    nodes.push({
      x: Math.cos(theta) * radius,
      y,
      z: Math.sin(theta) * radius,
    });
  }
  return nodes;
}

/** Precomputes edges between nearby nodes so it forms a geodesic wireframe. */
function createEdges(nodes: Vec3[], maxDist: number): Array<[number, number]> {
  const edges: Array<[number, number]> = [];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const dx = nodes[i].x - nodes[j].x;
      const dy = nodes[i].y - nodes[j].y;
      const dz = nodes[i].z - nodes[j].z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (dist <= maxDist) {
        edges.push([i, j]);
      }
    }
  }
  return edges;
}

const SPHERE_NODES = createSphereNodes(42);
const SPHERE_EDGES = createEdges(SPHERE_NODES, 0.72);
const MULE_NODE_INDICES = new Set([5, 14, 27, 36]);
const LIME_NODE_INDICES = new Set([2, 11, 20, 29, 38]);

export function HeroOrbitSphere() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 460;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const cx = size / 2;
    const cy = size / 2;
    const radius = 148;
    const fov = 520;

    let angleY = 0;
    let angleX = 0.28;
    let rafId = 0;

    const render = () => {
      ctx.clearRect(0, 0, size, size);

      const cosY = Math.cos(angleY);
      const sinY = Math.sin(angleY);
      const cosX = Math.cos(angleX);
      const sinX = Math.sin(angleX);

      // Project 3D nodes to 2D
      const projected = SPHERE_NODES.map((n) => {
        const x1 = n.x * cosY - n.z * sinY;
        const z1 = n.z * cosY + n.x * sinY;
        const y2 = n.y * cosX - z1 * sinX;
        const z2 = z1 * cosX + n.y * sinX;
        const scale = fov / (fov + z2 * radius);
        return {
          x: cx + x1 * radius * scale,
          y: cy + y2 * radius * scale,
          z: z2,
          scale,
        };
      });

      // Soft inner core glow
      const coreGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, radius * 0.92);
      coreGrad.addColorStop(0, 'rgba(34, 211, 238, 0.22)');
      coreGrad.addColorStop(0.55, 'rgba(15, 23, 42, 0.18)');
      coreGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 0.95, 0, Math.PI * 2);
      ctx.fill();

      // Wireframe edges
      ctx.lineWidth = 0.9;
      for (const [a, b] of SPHERE_EDGES) {
        const p1 = projected[a];
        const p2 = projected[b];
        const depth = (p1.z + p2.z) * 0.5;
        const alpha = Math.max(0.06, Math.min(0.45, 0.26 - depth * 0.22));
        const isRiskEdge = MULE_NODE_INDICES.has(a) && MULE_NODE_INDICES.has(b);

        ctx.strokeStyle = isRiskEdge
          ? `rgba(255, 77, 77, ${alpha * 1.4})`
          : `rgba(148, 210, 240, ${alpha})`;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }

      // Glowing ledger nodes
      for (let i = 0; i < projected.length; i++) {
        const p = projected[i];
        const isMule = MULE_NODE_INDICES.has(i);
        const isLime = LIME_NODE_INDICES.has(i);
        const alpha = Math.max(0.2, Math.min(1, 0.72 - p.z * 0.5));
        const r = (isMule ? 3.8 : isLime ? 3.2 : 2.1) * p.scale;

        ctx.fillStyle = isMule
          ? `rgba(255, 77, 77, ${alpha})`
          : isLime
            ? `rgba(182, 242, 59, ${alpha})`
            : `rgba(186, 230, 253, ${alpha})`;

        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();

        if (isMule || isLime) {
          ctx.fillStyle = isMule
            ? `rgba(255, 77, 77, ${alpha * 0.25})`
            : `rgba(182, 242, 59, ${alpha * 0.22})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r * 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!reduceMotion) {
        angleY += 0.0045;
        rafId = requestAnimationFrame(render);
      }
    };

    render();
    return () => cancelAnimationFrame(rafId);
  }, [reduceMotion]);

  return (
    <div
      className="relative flex h-[360px] w-[360px] select-none items-center justify-center sm:h-[440px] sm:w-[440px] lg:h-[480px] lg:w-[480px]"
      aria-hidden="true"
    >
      {/* Ambient background glow */}
      <div
        className="pointer-events-none absolute inset-6 rounded-full opacity-50 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(34,211,238,0.22) 0%, rgba(182,242,59,0.12) 42%, rgba(255,77,77,0.08) 70%, transparent 100%)',
        }}
      />

      {/* Geodesic 3D Canvas */}
      <canvas
        ref={canvasRef}
        className="relative z-10 h-full w-full"
      />

      {/* Glowing tilted SVG orbital rings */}
      <svg
        viewBox="0 0 500 500"
        className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
      >
        <defs>
          <filter id="neonLime" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="neonRed" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Outer Lime Orbit */}
        <motion.g
          style={{ originX: '250px', originY: '250px' }}
          animate={reduceMotion ? undefined : { rotate: 360 }}
          transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
        >
          <ellipse
            cx="250"
            cy="250"
            rx="212"
            ry="76"
            fill="none"
            stroke="#b6f23b"
            strokeWidth="2.2"
            strokeOpacity="0.9"
            filter="url(#neonLime)"
            transform="rotate(-26 250 250)"
          />
          <circle cx="441" cy="157" r="5" fill="#d9ff70" filter="url(#neonLime)" />
          <circle cx="59" cy="343" r="4" fill="#b6f23b" opacity="0.85" />
        </motion.g>

        {/* Crimson Mule-Ring Orbit */}
        <motion.g
          style={{ originX: '250px', originY: '250px' }}
          animate={reduceMotion ? undefined : { rotate: -360 }}
          transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
        >
          <ellipse
            cx="250"
            cy="250"
            rx="192"
            ry="68"
            fill="none"
            stroke="#ff4d4d"
            strokeWidth="2.2"
            strokeOpacity="0.85"
            filter="url(#neonRed)"
            transform="rotate(28 250 250)"
          />
          <circle cx="419" cy="340" r="5" fill="#ff7373" filter="url(#neonRed)" />
        </motion.g>

        {/* Cyan Equatorial Orbit */}
        <motion.g
          style={{ originX: '250px', originY: '250px' }}
          animate={reduceMotion ? undefined : { rotate: 360 }}
          transition={{ duration: 32, repeat: Infinity, ease: 'linear' }}
        >
          <ellipse
            cx="250"
            cy="250"
            rx="224"
            ry="58"
            fill="none"
            stroke="#22d3ee"
            strokeWidth="1.2"
            strokeDasharray="6 6"
            strokeOpacity="0.55"
            transform="rotate(2 250 250)"
          />
          <circle cx="474" cy="258" r="3.5" fill="#67e8f9" />
        </motion.g>
      </svg>
    </div>
  );
}