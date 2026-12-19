import { useCallback, useEffect, useRef } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from 'react';
import type { GraphNode, VisibleGraph } from './graphModel';

export interface NetworkCanvasProps {
  graph: VisibleGraph;
  selectedId: string | null;
  highlightClusterId: string | null;
  onSelect: (id: string | null) => void;
  onHover: (node: GraphNode | null, x: number, y: number) => void;
  resetKey: number;
}

interface ViewState {
  scale: number;
  tx: number;
  ty: number;
}

interface Point {
  x: number;
  y: number;
}

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  moved: boolean;
  nodeId: string | null;
}

const BACKGROUND = '#070B11';
const GRID_SPACING = 44;
const GRID_COLOR = 'rgba(148, 163, 184, 0.045)';
const MIN_SCALE = 0.2;
const MAX_SCALE = 4;
const FIT_FRACTION = 0.78;
const HIT_RADIUS = 10;
const HIT_RADIUS_SQ = HIT_RADIUS * HIT_RADIUS;
const WHEEL_ZOOM_STEP = 1.1;
const KEY_ZOOM_STEP = 1.2;
const DRAG_THRESHOLD = 3;
const ARROW_LENGTH = 7;
const ARROW_HALF_WIDTH = 3.5;
const DASH_PATTERN = [5, 7];
const DASH_PERIOD = 12;
const DASH_SPEED_DIVISOR = 48;
const DIMMED_ALPHA = 0.16;

const ACCENT_LIME = '#C4F135';
const HIGH_COLOR = '#FF4D4D';
const MEDIUM_COLOR = '#F5A623';
const LOW_COLOR = 'rgba(148,163,184,0.42)';
const EDGE_NORMAL = 'rgba(148,163,184,0.12)';
const EDGE_CROSS_BANK = 'rgba(52,211,153,0.34)';
const EDGE_HIGHLIGHT = 'rgba(196,241,53,0.88)';

function clampScale(scale: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
}

function nodeRadius(node: GraphNode): number {
  const base = node.level === 'high' ? 6 : node.level === 'medium' ? 5 : 3;
  return node.isHub ? base + 1.2 : base;
}

function levelColor(node: GraphNode): string {
  if (node.level === 'high') return HIGH_COLOR;
  if (node.level === 'medium') return MEDIUM_COLOR;
  return LOW_COLOR;
}

function fitView(nodes: GraphNode[], width: number, height: number): ViewState {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const n of nodes) {
    if (n.x < minX) minX = n.x;
    if (n.x > maxX) maxX = n.x;
    if (n.y < minY) minY = n.y;
    if (n.y > maxY) maxY = n.y;
  }
  const boxW = Math.max(maxX - minX, 1);
  const boxH = Math.max(maxY - minY, 1);
  const centreX = (minX + maxX) / 2;
  const centreY = (minY + maxY) / 2;
  const scale = clampScale(Math.min((width * FIT_FRACTION) / boxW, (height * FIT_FRACTION) / boxH));
  return {
    scale,
    tx: width / 2 - centreX * scale,
    ty: height / 2 - centreY * scale,
  };
}

function findNodeAt(nodes: GraphNode[], view: ViewState, x: number, y: number): GraphNode | null {
  let best: GraphNode | null = null;
  let bestDistSq = HIT_RADIUS_SQ;
  for (const n of nodes) {
    const sx = n.x * view.scale + view.tx;
    const sy = n.y * view.scale + view.ty;
    const dx = sx - x;
    const dy = sy - y;
    const distSq = dx * dx + dy * dy;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      best = n;
    }
  }
  return best;
}

function drawGrid(ctx: CanvasRenderingContext2D, w: number, h: number, view: ViewState): void {
  const step = GRID_SPACING * Math.max(0.5, Math.min(view.scale, 1.5));
  const offsetX = ((view.tx % step) + step) % step;
  const offsetY = ((view.ty % step) + step) % step;

  ctx.save();
  ctx.strokeStyle = GRID_COLOR;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = offsetX; x < w; x += step) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let y = offsetY; y < h; y += step) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();
  ctx.restore();
}

export function NetworkCanvas(props: NetworkCanvasProps): JSX.Element {
  const { graph, selectedId, highlightClusterId, onSelect, onHover, resetKey } = props;

  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const propsRef = useRef<NetworkCanvasProps>(props);
  propsRef.current = props;
  const viewRef = useRef<ViewState>({ scale: 1, tx: 0, ty: 0 });
  const sizeRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });
  const needsFitRef = useRef(true);
  const rafRef = useRef<number | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const hoveringRef = useRef(false);

  const drawNow = useCallback((): void => {
    const canvas = canvasRef.current;
    if (canvas === null) return;
    const ctx = canvas.getContext('2d');
    if (ctx === null) return;
    const { w, h } = sizeRef.current;
    if (w <= 0 || h <= 0) return;

    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const current = propsRef.current;
    const currentGraph = current.graph;
    const currentSelected = current.selectedId;
    const currentCluster = current.highlightClusterId;

    if (needsFitRef.current && currentGraph.nodes.length > 0) {
      viewRef.current = fitView(currentGraph.nodes, w, h);
      needsFitRef.current = false;
    }
    const view = viewRef.current;
    const now = performance.now();

    const byId = new Map<string, GraphNode>();
    const screen = new Map<string, Point>();
    for (const n of currentGraph.nodes) {
      byId.set(n.id, n);
      screen.set(n.id, { x: n.x * view.scale + view.tx, y: n.y * view.scale + view.ty });
    }

    let focus: Set<string> | null = null;
    if (currentCluster !== null) {
      const set = new Set<string>();
      for (const n of currentGraph.nodes) {
        if (n.clusterId === currentCluster) set.add(n.id);
      }
      focus = set;
    } else if (currentSelected !== null) {
      const set = new Set<string>([currentSelected]);
      const adj = currentGraph.adjacent.get(currentSelected);
      if (adj !== undefined) {
        for (const id of adj) set.add(id);
      }
      focus = set;
    }

    // Background + subtle ambient center glow
    ctx.globalAlpha = 1;
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
    ctx.fillStyle = BACKGROUND;
    ctx.fillRect(0, 0, w, h);

    const ambient = ctx.createRadialGradient(w * 0.5, h * 0.48, 20, w * 0.5, h * 0.48, Math.max(w, h) * 0.58);
    ambient.addColorStop(0, 'rgba(30, 58, 95, 0.16)');
    ambient.addColorStop(0.55, 'rgba(12, 22, 36, 0.08)');
    ambient.addColorStop(1, 'rgba(7, 11, 17, 0)');
    ctx.fillStyle = ambient;
    ctx.fillRect(0, 0, w, h);

    // Subtle architectural grid
    drawGrid(ctx, w, h, view);

    // 1) Intra-bank & regular edges
    ctx.lineWidth = 1;
    for (const e of currentGraph.edges) {
      const a = byId.get(e.from);
      const b = byId.get(e.to);
      const pa = screen.get(e.from);
      const pb = screen.get(e.to);
      if (a === undefined || b === undefined || pa === undefined || pb === undefined) continue;
      if (currentCluster !== null && a.clusterId === currentCluster && b.clusterId === currentCluster) {
        continue;
      }

      const dim = focus !== null && !(focus.has(a.id) && focus.has(b.id));
      ctx.globalAlpha = dim ? DIMMED_ALPHA : 1;

      if (e.crossBank) {
        // Animated dashed emerald cross-bank flow
        ctx.strokeStyle = EDGE_CROSS_BANK;
        ctx.setLineDash(DASH_PATTERN);
        ctx.lineDashOffset = -((now / DASH_SPEED_DIVISOR) % DASH_PERIOD);
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Traveling glowing light particle along cross-bank edge
        if (!dim) {
          const seed = (a.x * 13 + b.y * 7) % 1000;
          const t = (((now * 0.00028) + seed * 0.001) % 1 + 1) % 1;
          const px = pa.x + (pb.x - pa.x) * t;
          const py = pa.y + (pb.y - pa.y) * t;

          const pGlow = ctx.createRadialGradient(px, py, 0, px, py, 6);
          pGlow.addColorStop(0, 'rgba(110, 231, 183, 0.95)');
          pGlow.addColorStop(1, 'rgba(16, 185, 129, 0)');
          ctx.fillStyle = pGlow;
          ctx.beginPath();
          ctx.arc(px, py, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.strokeStyle = EDGE_NORMAL;
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;

    // 2) Highlighted cluster edges: bright lime marching dashes + arrowheads
    if (currentCluster !== null) {
      ctx.globalAlpha = 1;
      ctx.strokeStyle = EDGE_HIGHLIGHT;
      ctx.fillStyle = EDGE_HIGHLIGHT;
      ctx.lineWidth = 1.6;
      ctx.setLineDash(DASH_PATTERN);
      ctx.lineDashOffset = -((now / (DASH_SPEED_DIVISOR * 0.65)) % DASH_PERIOD);

      for (const e of currentGraph.edges) {
        const a = byId.get(e.from);
        const b = byId.get(e.to);
        const pa = screen.get(e.from);
        const pb = screen.get(e.to);
        if (a === undefined || b === undefined || pa === undefined || pb === undefined) continue;
        if (a.clusterId !== currentCluster || b.clusterId !== currentCluster) continue;

        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();

        const dx = pb.x - pa.x;
        const dy = pb.y - pa.y;
        const len = Math.hypot(dx, dy);
        if (len > 0) {
          const ux = dx / len;
          const uy = dy / len;
          const tipX = pb.x - ux * (nodeRadius(b) + 3);
          const tipY = pb.y - uy * (nodeRadius(b) + 3);
          const baseX = tipX - ux * ARROW_LENGTH;
          const baseY = tipY - uy * ARROW_LENGTH;
          const px = -uy * ARROW_HALF_WIDTH;
          const py = ux * ARROW_HALF_WIDTH;
          ctx.beginPath();
          ctx.moveTo(tipX, tipY);
          ctx.lineTo(baseX + px, baseY + py);
          ctx.lineTo(baseX - px, baseY - py);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.setLineDash([]);
      ctx.lineDashOffset = 0;
    }

    // 3) Nodes with glowing halos and radar pulses
    const pulsePhase = (now * 0.0022) % (Math.PI * 2);
    const pulse = (Math.sin(pulsePhase) + 1) / 2;

    for (const n of currentGraph.nodes) {
      const p = screen.get(n.id);
      if (p === undefined) continue;
      const r = nodeRadius(n);
      const isSelected = n.id === currentSelected;
      const inFocus = focus === null || focus.has(n.id);
      ctx.globalAlpha = inFocus ? 1 : DIMMED_ALPHA;

      // Glowing radial halo for high / medium nodes
      if (n.level === 'high' || n.level === 'medium') {
        const haloRadius =
          n.level === 'high' ? r * (4.6 + pulse * 0.9) : r * (3.2 + pulse * 0.45);
        const halo = ctx.createRadialGradient(p.x, p.y, r * 0.2, p.x, p.y, haloRadius);
        if (n.level === 'high') {
          halo.addColorStop(0, 'rgba(255, 77, 77, 0.55)');
          halo.addColorStop(0.4, 'rgba(255, 77, 77, 0.18)');
          halo.addColorStop(1, 'rgba(255, 77, 77, 0)');
        } else {
          halo.addColorStop(0, 'rgba(245, 166, 35, 0.48)');
          halo.addColorStop(0.45, 'rgba(245, 166, 35, 0.14)');
          halo.addColorStop(1, 'rgba(245, 166, 35, 0)');
        }
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(p.x, p.y, haloRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Protected hub dashed ring
      if (n.isProtected) {
        ctx.save();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = ACCENT_LIME;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Pulsing concentric radar rings for selected node
      if (isSelected) {
        for (let ring = 0; ring < 2; ring++) {
          const t = ((now * 0.00055) + ring * 0.5) % 1;
          const rr = r + 6 + t * 28;
          ctx.save();
          ctx.globalAlpha = (1 - t) * 0.7;
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = n.level === 'high' ? HIGH_COLOR : ACCENT_LIME;
          ctx.beginPath();
          ctx.arc(p.x, p.y, rr, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Core node orb
      ctx.fillStyle = levelColor(n);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();

      // White-hot center dot for high/medium nodes
      if (n.level === 'high' || n.level === 'medium') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }

      // Selected outline & crisp ID label
      if (isSelected) {
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 3.5, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Show crisp monospace labels for selected node & high-risk nodes
      if (isSelected || (n.level === 'high' && inFocus && view.scale >= 0.65)) {
        ctx.font = '500 10px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillStyle = isSelected ? '#FFFFFF' : 'rgba(241, 245, 249, 0.86)';
        ctx.fillText(n.id, p.x + r + 7, p.y + 3);
      }
    }
    ctx.globalAlpha = 1;
  }, []);

  // Continuous 60fps loop for glowing pulses & moving flow particles
  useEffect(() => {
    let active = true;
    const loop = (): void => {
      if (!active) return;
      drawNow();
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      active = false;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [drawNow]);

  const zoomAt = useCallback((mx: number, my: number, factor: number): void => {
    const v = viewRef.current;
    const scale = clampScale(v.scale * factor);
    const ratio = scale / v.scale;
    viewRef.current = {
      scale,
      tx: mx - (mx - v.tx) * ratio,
      ty: my - (my - v.ty) * ratio,
    };
  }, []);

  // Canvas sizing & wheel zoom
  useEffect(() => {
    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;
    if (wrapper === null || canvas === null) return undefined;

    const resize = (): void => {
      const rect = wrapper.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      sizeRef.current = { w: rect.width, h: rect.height };
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
    };

    const onWheel = (e: WheelEvent): void => {
      e.preventDefault();
      if (e.deltaY === 0) return;
      const rect = wrapper.getBoundingClientRect();
      const factor = e.deltaY < 0 ? WHEEL_ZOOM_STEP : 1 / WHEEL_ZOOM_STEP;
      zoomAt(e.clientX - rect.left, e.clientY - rect.top, factor);
    };

    canvas.addEventListener('wheel', onWheel, { passive: false });
    const observer = new ResizeObserver(resize);
    observer.observe(wrapper);
    resize();

    return () => {
      observer.disconnect();
      canvas.removeEventListener('wheel', onWheel);
    };
  }, [zoomAt]);

  useEffect(() => {
    needsFitRef.current = true;
  }, [resetKey]);

  const toLocal = (clientX: number, clientY: number): Point => {
    const rect = wrapperRef.current?.getBoundingClientRect();
    if (rect === undefined) return { x: 0, y: 0 };
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>): void => {
    if (e.button !== 0) return;
    const p = toLocal(e.clientX, e.clientY);
    const hit = findNodeAt(graph.nodes, viewRef.current, p.x, p.y);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: p.x,
      startY: p.y,
      lastX: p.x,
      lastY: p.y,
      moved: false,
      nodeId: hit?.id ?? null,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>): void => {
    const p = toLocal(e.clientX, e.clientY);
    const drag = dragRef.current;
    if (drag !== null && drag.pointerId === e.pointerId) {
      const dx = p.x - drag.lastX;
      const dy = p.y - drag.lastY;
      drag.lastX = p.x;
      drag.lastY = p.y;
      if (!drag.moved && Math.hypot(p.x - drag.startX, p.y - drag.startY) > DRAG_THRESHOLD) {
        drag.moved = true;
      }
      if (drag.moved && drag.nodeId === null) {
        const v = viewRef.current;
        viewRef.current = { scale: v.scale, tx: v.tx + dx, ty: v.ty + dy };
      }
      return;
    }

    const hit = findNodeAt(graph.nodes, viewRef.current, p.x, p.y);
    if (hit !== null) {
      hoveringRef.current = true;
      onHover(hit, p.x, p.y);
    } else if (hoveringRef.current) {
      hoveringRef.current = false;
      onHover(null, 0, 0);
    }
  };

  const endPointer = (e: ReactPointerEvent<HTMLCanvasElement>, commit: boolean): void => {
    const drag = dragRef.current;
    if (drag === null || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (commit && !drag.moved) {
      onSelect(drag.nodeId);
    }
  };

  const handlePointerLeave = (): void => {
    if (hoveringRef.current) {
      hoveringRef.current = false;
      onHover(null, 0, 0);
    }
  };

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLCanvasElement>): void => {
    const { w, h } = sizeRef.current;
    if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      zoomAt(w / 2, h / 2, KEY_ZOOM_STEP);
    } else if (e.key === '-') {
      e.preventDefault();
      zoomAt(w / 2, h / 2, 1 / KEY_ZOOM_STEP);
    } else if (e.key === '0') {
      e.preventDefault();
      needsFitRef.current = true;
    }
  };

  return (
    <div
      ref={wrapperRef}
      style={{ position: 'relative', height: '70vh', minHeight: 540, width: '100%' }}
    >
      <canvas
        ref={canvasRef}
        role="application"
        aria-label="Network graph, drag to pan, scroll to zoom"
        tabIndex={0}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => endPointer(e, true)}
        onPointerCancel={(e) => endPointer(e, false)}
        onPointerLeave={handlePointerLeave}
        onKeyDown={handleKeyDown}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          display: 'block',
          touchAction: 'none',
          cursor: 'grab',
        }}
      />

      {/* Floating bottom-right zoom buttons */}
      <div className="absolute bottom-4 right-4 z-20 flex flex-col gap-1.5">
        <button
          type="button"
          aria-label="Zoom in"
          onClick={() => zoomAt(sizeRef.current.w / 2, sizeRef.current.h / 2, KEY_ZOOM_STEP)}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.12] bg-[#0b1320]/90 font-mono text-base text-ink backdrop-blur-md transition-colors hover:border-[#c4f135]/50 hover:text-white"
        >
          +
        </button>
        <button
          type="button"
          aria-label="Zoom out"
          onClick={() => zoomAt(sizeRef.current.w / 2, sizeRef.current.h / 2, 1 / KEY_ZOOM_STEP)}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.12] bg-[#0b1320]/90 font-mono text-base text-ink backdrop-blur-md transition-colors hover:border-[#c4f135]/50 hover:text-white"
        >
          −
        </button>
      </div>
    </div>
  );
}