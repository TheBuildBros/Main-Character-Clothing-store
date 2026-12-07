import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { useStore } from "@/store/Storefront";

export interface HexagonalVaultProps {
  /** Hexagon circumradius in CSS pixels. Defaults to 112 (~194px wide). */
  cellSize?: number;
  /** Stroke thickness for revealed hexagon borders. Defaults to 2.6. */
  lineWidth?: number;
  /** Cursor hover glow radius in CSS pixels. Defaults to 210. */
  glowRadius?: number;
  /** Render strictly when the active storefront theme uses the white background. */
  onlyOnLight?: boolean;
  className?: string;
}

type HexVertex = {
  x: number;
  y: number;
  neighbors: number[];
  edgeMap: Map<number, number>;
};

type HexEdge = {
  a: number;
  b: number;
  ax: number;
  ay: number;
  bx: number;
  by: number;
  mx: number;
  my: number;
  energy: number;
};

type HexGraph = {
  vertices: HexVertex[];
  edges: HexEdge[];
};

type PulseEdge = {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  hop: number;
  edgeIdx: number;
};

type ClickPulse = {
  startTime: number;
  edges: PulseEdge[];
  maxHop: number;
  speed: number;
};

const SQRT3 = Math.sqrt(3);
const MAX_ACTIVE_PULSES = 8;
const TRAIL_BUCKET_COUNT = 6;
const TRAIL_BUCKET_ALPHAS = [0.08, 0.18, 0.3, 0.45, 0.62, 0.8] as const;

function buildHexGraph(
  width: number,
  height: number,
  radius: number
): HexGraph {
  const vertices: HexVertex[] = [];
  const edges: HexEdge[] = [];
  const vertexMap = new Map<string, number>();
  const edgePairMap = new Map<string, number>();

  const colSpacing = SQRT3 * radius;
  const rowSpacing = 1.5 * radius;
  const cols = Math.ceil(width / colSpacing) + 3;
  const rows = Math.ceil(height / rowSpacing) + 3;

  const getOrCreateVertex = (x: number, y: number): number => {
    const key = `${Math.round(x * 2)},${Math.round(y * 2)}`;
    const existing = vertexMap.get(key);
    if (existing !== undefined) return existing;
    const idx = vertices.length;
    vertices.push({ x, y, neighbors: [], edgeMap: new Map() });
    vertexMap.set(key, idx);
    return idx;
  };

  const getOrCreateEdge = (a: number, b: number) => {
    const lo = a < b ? a : b;
    const hi = a < b ? b : a;
    const key = `${lo}:${hi}`;
    if (edgePairMap.has(key)) return;

    const va = vertices[a];
    const vb = vertices[b];
    const edgeIdx = edges.length;
    edges.push({
      a,
      b,
      ax: va.x,
      ay: va.y,
      bx: vb.x,
      by: vb.y,
      mx: (va.x + vb.x) * 0.5,
      my: (va.y + vb.y) * 0.5,
      energy: 0,
    });
    edgePairMap.set(key, edgeIdx);

    va.neighbors.push(b);
    va.edgeMap.set(b, edgeIdx);
    vb.neighbors.push(a);
    vb.edgeMap.set(a, edgeIdx);
  };

  for (let row = -1; row < rows; row++) {
    const cy = row * rowSpacing;
    const xOffset = (row & 1) === 0 ? 0 : colSpacing * 0.5;

    for (let col = -1; col < cols; col++) {
      const cx = col * colSpacing + xOffset;
      const cornerIndices: number[] = [];

      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 180) * (60 * i - 30);
        const vx = cx + radius * Math.cos(angle);
        const vy = cy + radius * Math.sin(angle);
        cornerIndices.push(getOrCreateVertex(vx, vy));
      }

      for (let i = 0; i < 6; i++) {
        getOrCreateEdge(cornerIndices[i], cornerIndices[(i + 1) % 6]);
      }
    }
  }

  return { vertices, edges };
}

function findNearestVertexIndex(
  vertices: HexVertex[],
  x: number,
  y: number
): number {
  let bestIdx = -1;
  let bestDistSq = Infinity;
  for (let i = 0; i < vertices.length; i++) {
    const dx = vertices[i].x - x;
    const dy = vertices[i].y - y;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function distToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const vx = bx - ax;
  const vy = by - ay;
  const lenSq = vx * vx + vy * vy;
  if (lenSq <= 0.0001) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lenSq));
  const cx = ax + vx * t;
  const cy = ay + vy * t;
  return Math.hypot(px - cx, py - cy);
}

function buildClickPulseEdges(
  graph: HexGraph,
  originIdx: number
): { edges: PulseEdge[]; maxHop: number } {
  const { vertices, edges } = graph;
  const hopDist = new Int32Array(vertices.length);
  hopDist.fill(-1);

  const queue = new Int32Array(vertices.length);
  let head = 0;
  let tail = 0;

  hopDist[originIdx] = 0;
  queue[tail++] = originIdx;

  let maxHop = 0;
  while (head < tail) {
    const u = queue[head++];
    const nextHop = hopDist[u] + 1;
    const neighbors = vertices[u].neighbors;
    for (let i = 0; i < neighbors.length; i++) {
      const v = neighbors[i];
      if (hopDist[v] === -1) {
        hopDist[v] = nextHop;
        if (nextHop > maxHop) maxHop = nextHop;
        queue[tail++] = v;
      }
    }
  }

  const pulseEdges: PulseEdge[] = [];
  for (let i = 0; i < edges.length; i++) {
    const edge = edges[i];
    const ha = hopDist[edge.a];
    const hb = hopDist[edge.b];
    if (ha === -1 || hb === -1) continue;

    if (ha <= hb) {
      pulseEdges.push({
        ax: edge.ax,
        ay: edge.ay,
        bx: edge.bx,
        by: edge.by,
        hop: ha,
        edgeIdx: i,
      });
    } else {
      pulseEdges.push({
        ax: edge.bx,
        ay: edge.by,
        bx: edge.ax,
        by: edge.ay,
        hop: hb,
        edgeIdx: i,
      });
    }
  }

  return { edges: pulseEdges, maxHop };
}

function createElectricBlueGradient(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): CanvasGradient {
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, "#002b99");
  grad.addColorStop(0.22, "#0057ff");
  grad.addColorStop(0.45, "#0094ff");
  grad.addColorStop(0.65, "#38bdf8");
  grad.addColorStop(0.84, "#0057ff");
  grad.addColorStop(1, "#002b99");
  return grad;
}

/**
 * Interactive hover-revealed and full-page click-pulsing hexagonal border lattice,
 * rendered strictly behind white-background storefront sections.
 */
export function HexagonalVault({
  cellSize = 112,
  lineWidth = 2.6,
  glowRadius = 210,
  onlyOnLight = true,
  className = "",
}: HexagonalVaultProps) {
  const { theme } = useStore();
  const prefersReducedMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const isVisible = (!onlyOnLight || theme === "light") && !prefersReducedMotion;

  useEffect(() => {
    if (!isVisible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let graph = buildHexGraph(width, height, cellSize);
    let cachedGradient = createElectricBlueGradient(ctx, width, height);

    const resizeCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      graph = buildHexGraph(width, height, cellSize);
      cachedGradient = createElectricBlueGradient(ctx, width, height);
      pulses = [];
    };

    let lightX = width * 0.5;
    let lightY = height * 0.5;
    let velX = 0;
    let velY = 0;
    let pointerX = lightX;
    let pointerY = lightY;
    let pointerActive = false;
    let hoverStrength = 0;
    let motionBoost = 0;
    let hasEnteredOnce = false;
    let pulses: ClickPulse[] = [];

    // Pre-allocated bucket arrays for zero-allocation frame batching
    const trailBuckets: number[][] = Array.from(
      { length: TRAIL_BUCKET_COUNT },
      () => []
    );

    resizeCanvas();

    let resizeRaf: number | null = null;
    const onResize = () => {
      if (resizeRaf !== null) return;
      resizeRaf = window.requestAnimationFrame(() => {
        resizeRaf = null;
        resizeCanvas();
      });
    };

    const syncPointerEntry = (x: number, y: number) => {
      pointerX = x;
      pointerY = y;
      if (!pointerActive || !hasEnteredOnce) {
        lightX = x;
        lightY = y;
        velX = 0;
        velY = 0;
        hasEnteredOnce = true;
      }
      pointerActive = true;
    };

    const onPointerMove = (e: PointerEvent) => {
      syncPointerEntry(e.clientX, e.clientY);
    };

    const onPointerOut = (e: PointerEvent) => {
      if (e.relatedTarget === null) {
        pointerActive = false;
      }
    };

    const onDocumentMouseLeave = () => {
      pointerActive = false;
    };

    const onWindowBlur = () => {
      pointerActive = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      syncPointerEntry(e.clientX, e.clientY);

      const { vertices } = graph;
      if (vertices.length === 0) return;

      const originIdx = findNearestVertexIndex(vertices, e.clientX, e.clientY);
      if (originIdx === -1) return;

      const { edges: pulseEdges, maxHop } = buildClickPulseEdges(
        graph,
        originIdx
      );

      pulses.push({
        startTime: performance.now(),
        edges: pulseEdges,
        maxHop,
        speed: 16,
      });

      if (pulses.length > MAX_ACTIVE_PULSES) {
        pulses = pulses.slice(-MAX_ACTIVE_PULSES);
      }
    };

    let rafId: number | null = null;
    let lastFrameTime = performance.now();
    let isPaused = document.hidden;

    const tick = (now: number) => {
      if (isPaused) {
        rafId = null;
        return;
      }

      const dt = Math.min((now - lastFrameTime) / 1000, 0.05);
      lastFrameTime = now;

      const targetHover = pointerActive ? 1 : 0;
      hoverStrength += (targetHover - hoverStrength) * Math.min(1, dt * 8.5);

      // Fixed micro-step spring integration for consistent 60-144Hz smoothness
      if (pointerActive) {
        const subSteps = Math.max(1, Math.ceil(dt / 0.004));
        const subDt = dt / subSteps;
        const stiffness = 110;
        const damping = 14;
        for (let s = 0; s < subSteps; s++) {
          const ax = (pointerX - lightX) * stiffness - velX * damping;
          const ay = (pointerY - lightY) * stiffness - velY * damping;
          velX += ax * subDt;
          velY += ay * subDt;
          lightX += velX * subDt;
          lightY += velY * subDt;
        }
      } else {
        const velDecay = Math.exp(-dt * 8);
        velX *= velDecay;
        velY *= velDecay;
      }

      const moveSpeed = Math.hypot(velX, velY);
      const targetMotionBoost = pointerActive
        ? Math.min(1, moveSpeed / 550)
        : 0;
      motionBoost +=
        (targetMotionBoost - motionBoost) *
        Math.min(1, dt * (targetMotionBoost > motionBoost ? 10 : 3.5));
      const lightIntensity = (0.55 + motionBoost * 0.45) * hoverStrength;

      const { edges } = graph;
      const hoverDecay = Math.exp(-dt * 2.2);
      const trailRadius = glowRadius * 0.95;

      // Update decaying lattice afterglow & stamp hover trail energy
      for (let i = 0; i < edges.length; i++) {
        const edge = edges[i];
        edge.energy *= hoverDecay;

        if (lightIntensity > 0.01) {
          const dx = edge.mx - lightX;
          const dy = edge.my - lightY;
          if (Math.abs(dx) <= trailRadius + cellSize && Math.abs(dy) <= trailRadius + cellSize) {
            const dist = distToSegment(
              lightX,
              lightY,
              edge.ax,
              edge.ay,
              edge.bx,
              edge.by
            );
            if (dist < trailRadius) {
              const eVal =
                Math.pow(1 - dist / trailRadius, 1.45) * lightIntensity * 0.72;
              if (eVal > edge.energy) {
                edge.energy = eVal;
              }
            }
          }
        }
      }

      // Advance full-page BFS click pulses & stack afterglow along traversed edges
      const activePulses: ClickPulse[] = [];
      const sparkHeads: number[] = [];
      const sparkSegments: number[] = [];

      for (let p = 0; p < pulses.length; p++) {
        const pulse = pulses[p];
        const waveHop = ((now - pulse.startTime) / 1000) * pulse.speed;
        if (waveHop > pulse.maxHop + 5) continue;

        activePulses.push(pulse);
        const pEdges = pulse.edges;
        const hopFalloffSpan = pulse.maxHop + 3;

        for (let i = 0; i < pEdges.length; i++) {
          const pe = pEdges[i];
          const localT = waveHop - pe.hop;
          if (localT < 0 || localT > 1.35) continue;

          const distFade = Math.max(
            0.32,
            1 - (pe.hop / hopFalloffSpan) * 0.58
          );

          // Stack bright afterglow onto lattice edges as wave passes
          const edge = edges[pe.edgeIdx];
          if (edge) {
            const boost = (localT <= 1 ? dt * 10.5 : dt * 3.2) * distFade;
            edge.energy = Math.min(1.2, edge.energy + boost);
          }

          if (localT <= 1.25) {
            const headT = Math.min(1, localT);
            const tailT = Math.max(0, localT - 0.85);
            if (headT > tailT) {
              const vx = pe.bx - pe.ax;
              const vy = pe.by - pe.ay;
              sparkSegments.push(
                pe.ax + vx * tailT,
                pe.ay + vy * tailT,
                pe.ax + vx * headT,
                pe.ay + vy * headT
              );
              if (localT <= 1) {
                sparkHeads.push(pe.ax + vx * headT, pe.ay + vy * headT);
              }
            }
          }
        }
      }
      pulses = activePulses;

      ctx.clearRect(0, 0, width, height);

      // Layer A: Batched fading afterglow & stacked pulse border lattice
      for (let b = 0; b < TRAIL_BUCKET_COUNT; b++) {
        trailBuckets[b].length = 0;
      }

      for (let i = 0; i < edges.length; i++) {
        const energy = edges[i].energy;
        if (energy <= 0.018) continue;
        const bucketIdx = Math.min(
          TRAIL_BUCKET_COUNT - 1,
          Math.floor((Math.min(1, energy) / 1.0001) * TRAIL_BUCKET_COUNT)
        );
        trailBuckets[bucketIdx].push(i);
      }

      ctx.strokeStyle = cachedGradient;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = "round";

      for (let b = 0; b < TRAIL_BUCKET_COUNT; b++) {
        const bucket = trailBuckets[b];
        if (bucket.length === 0) continue;
        ctx.globalAlpha = TRAIL_BUCKET_ALPHAS[b];
        ctx.beginPath();
        for (let k = 0; k < bucket.length; k++) {
          const edge = edges[bucket[k]];
          ctx.moveTo(edge.ax, edge.ay);
          ctx.lineTo(edge.bx, edge.by);
        }
        ctx.stroke();
      }

      // Layer B: Sub-pixel smooth radial hover border glow (zero edge popping)
      if (lightIntensity > 0.01) {
        const hoverGrad = ctx.createRadialGradient(
          lightX,
          lightY,
          0,
          lightX,
          lightY,
          glowRadius
        );
        hoverGrad.addColorStop(
          0,
          `rgba(56, 189, 248, ${(0.95 * lightIntensity).toFixed(4)})`
        );
        hoverGrad.addColorStop(
          0.38,
          `rgba(0, 148, 255, ${(0.82 * lightIntensity).toFixed(4)})`
        );
        hoverGrad.addColorStop(
          0.72,
          `rgba(0, 87, 255, ${(0.52 * lightIntensity).toFixed(4)})`
        );
        hoverGrad.addColorStop(1, "rgba(0, 43, 153, 0)");

        const bound = glowRadius + cellSize;
        ctx.globalAlpha = 1;
        ctx.strokeStyle = hoverGrad;
        ctx.lineWidth = lineWidth + motionBoost * 0.65;
        ctx.lineCap = "round";
        ctx.beginPath();

        for (let i = 0; i < edges.length; i++) {
          const edge = edges[i];
          if (
            Math.abs(edge.mx - lightX) <= bound &&
            Math.abs(edge.my - lightY) <= bound
          ) {
            ctx.moveTo(edge.ax, edge.ay);
            ctx.lineTo(edge.bx, edge.by);
          }
        }
        ctx.stroke();
      }

      // Layer C: Batched full-page racing pulse sparks & bright tips
      if (sparkSegments.length > 0) {
        ctx.globalAlpha = 0.92;
        ctx.strokeStyle = cachedGradient;
        ctx.lineWidth = lineWidth * 1.45;
        ctx.lineCap = "round";
        ctx.beginPath();
        for (let i = 0; i < sparkSegments.length; i += 4) {
          ctx.moveTo(sparkSegments[i], sparkSegments[i + 1]);
          ctx.lineTo(sparkSegments[i + 2], sparkSegments[i + 3]);
        }
        ctx.stroke();
      }

      if (sparkHeads.length > 0) {
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        for (let i = 0; i < sparkHeads.length; i += 2) {
          const hx = sparkHeads[i];
          const hy = sparkHeads[i + 1];
          ctx.moveTo(hx + 2.7, hy);
          ctx.arc(hx, hy, 2.7, 0, Math.PI * 2);
        }
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(tick);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        isPaused = true;
        pointerActive = false;
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
      } else {
        isPaused = false;
        lastFrameTime = performance.now();
        if (rafId === null) {
          rafId = window.requestAnimationFrame(tick);
        }
      }
    };

    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerout", onPointerOut, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("blur", onWindowBlur);
    document.addEventListener("mouseleave", onDocumentMouseLeave);
    document.addEventListener("visibilitychange", onVisibilityChange);

    if (!isPaused) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerout", onPointerOut);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("blur", onWindowBlur);
      document.removeEventListener("mouseleave", onDocumentMouseLeave);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (resizeRaf !== null) window.cancelAnimationFrame(resizeRaf);
    };
  }, [isVisible, cellSize, lineWidth, glowRadius]);

  if (!isVisible) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-0 pointer-events-none overflow-hidden select-none ${className}`}
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}
