import { useEffect, useRef, useState } from 'react';

export interface NetworkBackgroundProps {
  variant?: 'hero' | 'subtle';
  className?: string;
}

const LIME = '#B6F23B';
const RED_RGB = '255,77,77';
const NEUTRAL_RGB = '244,244,242';
const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';
const LINK_DIST = 140;
const LINK_DIST_SQ = LINK_DIST * LINK_DIST;
const MAX_PULSES = 6;
const RING_EVERY = 8; // seconds between red ring events
const RING_DURATION = 2.9; // seconds: pulse + relax
const RING_PULSE = 0.4; // seconds of brief bump at the start of a ring
const MAX_PARALLAX = 6; // px
const TAU = Math.PI * 2;

interface NetNode {
  x: number;
  y: number;
  vx: number; // px per 60fps frame
  vy: number;
  hub: boolean;
  r: number;
  depth: number; // parallax depth factor
}

interface Pulse {
  a: number;
  b: number;
  t: number; // seconds elapsed
  dur: number; // seconds total
  color: string;
}

interface Ring {
  ids: number[];
  t: number; // seconds elapsed
}

interface SimState {
  w: number;
  h: number;
  calm: boolean;
  nodes: NetNode[];
  pulses: Pulse[];
  ring: Ring | null;
  ringIn: number;
  spawnIn: number;
  px: number; // eased parallax offset (current)
  py: number;
  tx: number; // parallax target
  ty: number;
  last: number; // last rAF timestamp in ms, -1 = none
  raf: number; // 0 = not running
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function randInt(n: number): number {
  return Math.floor(Math.random() * n);
}

function targetCount(w: number): number {
  return w >= 768 ? 70 : 36;
}

function createNode(w: number, h: number, calm: boolean): NetNode {
  const angle = Math.random() * TAU;
  const speed = calm ? 0.03 + Math.random() * 0.05 : 0.05 + Math.random() * 0.1;
  const hub = Math.random() < 0.1;
  return {
    x: Math.random() * w,
    y: Math.random() * h,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    hub,
    r: hub ? 2.6 : 1.4,
    depth: 0.5 + Math.random() * 0.5,
  };
}

function syncNodes(s: SimState): void {
  const target = targetCount(s.w);
  const changed = s.nodes.length !== target;
  if (s.nodes.length > target) s.nodes.length = target;
  while (s.nodes.length < target) s.nodes.push(createNode(s.w, s.h, s.calm));
  for (const n of s.nodes) {
    n.x = clamp(n.x, 0, s.w);
    n.y = clamp(n.y, 0, s.h);
  }
  if (changed) {
    // node indices may have changed meaning; drop index-based effects
    s.pulses = [];
    s.ring = null;
  }
}

function spawnRing(s: SimState): void {
  const nodes = s.nodes;
  if (nodes.length < 6) return;
  const centre = nodes[randInt(nodes.length)];
  const byDist = nodes
    .map((n, i) => ({ i, d: (n.x - centre.x) ** 2 + (n.y - centre.y) ** 2 }))
    .sort((p, q) => p.d - q.d);
  const size = Math.random() < 0.5 ? 5 : 6; // 5 or 6 nearby nodes (centre included)
  const ids = byDist.slice(0, size).map((e) => e.i);

  // order around their centroid so the closed polygon doesn't self-cross
  let cx = 0;
  let cy = 0;
  for (const id of ids) {
    cx += nodes[id].x;
    cy += nodes[id].y;
  }
  cx /= size;
  cy /= size;
  ids.sort(
    (p, q) =>
      Math.atan2(nodes[p].y - cy, nodes[p].x - cx) - Math.atan2(nodes[q].y - cy, nodes[q].x - cx),
  );
  s.ring = { ids, t: 0 };
}

function spawnPulse(s: SimState): void {
  if (s.pulses.length >= MAX_PULSES) return;
  const nodes = s.nodes;
  if (nodes.length < 2) return;
  for (let attempt = 0; attempt < 8; attempt++) {
    const a = randInt(nodes.length);
    const na = nodes[a];
    const candidates: number[] = [];
    for (let j = 0; j < nodes.length; j++) {
      if (j === a) continue;
      const dx = nodes[j].x - na.x;
      const dy = nodes[j].y - na.y;
      if (dx * dx + dy * dy < LINK_DIST_SQ) candidates.push(j);
    }
    if (candidates.length === 0) continue;
    const b = candidates[randInt(candidates.length)];
    s.pulses.push({
      a,
      b,
      t: 0,
      dur: 1.2 + Math.random() * 1.3,
      color: Math.random() < 0.5 ? LIME : '#FFFFFF',
    });
    return;
  }
}

// ring fade: 1 during the bump, then linear relax to 0 at RING_DURATION
function ringFade(t: number): number {
  if (t < RING_PULSE) return 1;
  return clamp(1 - (t - RING_PULSE) / (RING_DURATION - RING_PULSE), 0, 1);
}

// radius bump: 1 at start, decays to 0 over RING_PULSE
function ringPulse(t: number): number {
  return t < RING_PULSE ? 1 - t / RING_PULSE : 0;
}

function step(s: SimState, dt: number): void {
  const k = dt * 60; // frame-equivalents, so speeds stay per-frame at 60fps
  const { nodes } = s;

  for (const n of nodes) {
    n.x += n.vx * k;
    n.y += n.vy * k;
    if (n.x < 0) {
      n.x = 0;
      n.vx = Math.abs(n.vx);
    } else if (n.x > s.w) {
      n.x = s.w;
      n.vx = -Math.abs(n.vx);
    }
    if (n.y < 0) {
      n.y = 0;
      n.vy = Math.abs(n.vy);
    } else if (n.y > s.h) {
      n.y = s.h;
      n.vy = -Math.abs(n.vy);
    }
  }

  // eased parallax (drawn offset only, physics untouched)
  const ease = 1 - Math.pow(0.92, k);
  s.px += (s.tx - s.px) * ease;
  s.py += (s.ty - s.py) * ease;

  // transaction pulses
  for (const p of s.pulses) p.t += dt;
  s.pulses = s.pulses.filter((p) => p.t < p.dur);

  // red ring
  if (s.ring) {
    s.ring.t += dt;
    if (s.ring.t >= RING_DURATION) s.ring = null;
  }
  s.ringIn -= dt;
  if (s.ringIn <= 0) {
    if (!s.ring) spawnRing(s);
    s.ringIn = RING_EVERY;
  }

  s.spawnIn -= dt;
  if (s.spawnIn <= 0) {
    spawnPulse(s);
    s.spawnIn = 0.25 + Math.random() * 0.35;
  }
}

function draw(ctx: CanvasRenderingContext2D, s: SimState): void {
  const { nodes } = s;
  ctx.clearRect(0, 0, s.w, s.h);

  const px = (n: NetNode) => n.x + s.px * n.depth;
  const py = (n: NetNode) => n.y + s.py * n.depth;

  // links
  ctx.lineWidth = 1;
  ctx.strokeStyle = `rgba(${NEUTRAL_RGB},0.08)`;
  ctx.beginPath();
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i];
    const ax = px(a);
    const ay = py(a);
    for (let j = i + 1; j < nodes.length; j++) {
      const b = nodes[j];
      const bx = px(b);
      const by = py(b);
      const dx = bx - ax;
      const dy = by - ay;
      if (dx * dx + dy * dy < LINK_DIST_SQ) {
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
      }
    }
  }
  ctx.stroke();

  // red ring (never spawned in reduced-motion mode, so no ring there)
  const ring = s.ring;
  const ringIds = ring ? ring.ids : [];
  const fade = ring ? ringFade(ring.t) : 0;
  const bump = ring ? ringPulse(ring.t) : 0;
  if (ring && fade > 0 && ringIds.length > 1) {
    ctx.strokeStyle = `rgba(${RED_RGB},${(0.5 * fade).toFixed(3)})`;
    ctx.beginPath();
    for (let k = 0; k < ringIds.length; k++) {
      const a = nodes[ringIds[k]];
      const b = nodes[ringIds[(k + 1) % ringIds.length]];
      ctx.moveTo(px(a), py(a));
      ctx.lineTo(px(b), py(b));
    }
    ctx.stroke();
  }

  // nodes
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    const x = px(n);
    const y = py(n);
    ctx.fillStyle = n.hub ? LIME : `rgba(${NEUTRAL_RGB},0.55)`;
    ctx.beginPath();
    ctx.arc(x, y, n.r, 0, TAU);
    ctx.fill();

    if (fade > 0 && ringIds.indexOf(i) !== -1) {
      ctx.fillStyle = `rgba(${RED_RGB},${fade.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, n.r + 0.6 + 1.6 * bump, 0, TAU);
      ctx.fill();
    }
  }

  // transaction pulses
  for (const p of s.pulses) {
    const a = nodes[p.a];
    const b = nodes[p.b];
    if (!a || !b) continue;
    const t = Math.min(p.t / p.dur, 1);
    const ax = px(a);
    const ay = py(a);
    const x = ax + (px(b) - ax) * t;
    const y = ay + (py(b) - ay) * t;
    ctx.globalAlpha = Math.sin(Math.PI * t) * 0.9;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(x, y, 1.6, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function NetworkBackground({ variant = 'hero', className }: NetworkBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<SimState | null>(null);
  const [reduced, setReduced] = useState<boolean>(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia(REDUCED_QUERY).matches,
  );

  // follow changes to prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia(REDUCED_QUERY);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const s: SimState = {
      w: 0,
      h: 0,
      calm: variant === 'subtle',
      nodes: [],
      pulses: [],
      ring: null,
      ringIn: 4,
      spawnIn: 0.5,
      px: 0,
      py: 0,
      tx: 0,
      ty: 0,
      last: -1,
      raf: 0,
    };
    simRef.current = s;

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = window.devicePixelRatio || 1;
      s.w = w;
      s.h = h;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      syncNodes(s);
      if (reduced) draw(ctx, s); // static frame: redraw only on resize
    };

    const tick = (now: number) => {
      const dt = s.last < 0 ? 0 : clamp((now - s.last) / 1000, 0, 0.05);
      s.last = now;
      step(s, dt);
      draw(ctx, s);
      s.raf = window.requestAnimationFrame(tick);
    };

    const start = () => {
      s.last = -1;
      s.raf = window.requestAnimationFrame(tick);
    };
    const stop = () => {
      if (s.raf) window.cancelAnimationFrame(s.raf);
      s.raf = 0;
    };

    const onVisibility = () => {
      if (document.hidden) stop();
      else if (!reduced && s.raf === 0) start();
    };

    const onPointer = (e: PointerEvent) => {
      const nx = e.clientX / Math.max(s.w, 1) - 0.5;
      const ny = e.clientY / Math.max(s.h, 1) - 0.5;
      s.tx = -nx * 2 * MAX_PARALLAX;
      s.ty = -ny * 2 * MAX_PARALLAX;
    };

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => resize()) : null;
    ro?.observe(canvas);
    window.addEventListener('resize', resize);

    resize(); // sizes canvas, builds nodes, draws a static frame if reduced

    if (!reduced) {
      window.addEventListener('pointermove', onPointer, { passive: true });
      document.addEventListener('visibilitychange', onVisibility);
      if (!document.hidden) start();
    }

    return () => {
      stop();
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointer);
      document.removeEventListener('visibilitychange', onVisibility);
      simRef.current = null;
    };
  }, [variant, reduced]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 0,
        opacity: variant === 'subtle' ? 0.35 : 1,
      }}
    />
  );
}
