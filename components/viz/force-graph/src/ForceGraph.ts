// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * ForceGraph — A SpecifyJS component that renders force-directed graph layouts as SVG.
 *
 * Supports:
 *  - Physics-based node positioning (repulsion + attraction)
 *  - Animated simulation via requestAnimationFrame
 *  - Directed edges with optional arrowheads
 *  - Node labels
 *  - Configurable forces (repulsion, attraction, damping)
 *  - Edge weights affecting attraction strength
 *  - Fixed (pinned) nodes
 *
 * Zero runtime dependencies — pure SpecifyJS + SVG.
 */

import { createElement } from "../../../../core/src/index";
import { useVizTheme } from "../../theme/src/index";
import {
  createPatternDefs,
  getPatternFill,
} from "../../wrapper/src/colorblind-patterns";
import {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from "../../../../core/src/hooks/index";

// -- Data types ---------------------------------------------------------------

export interface ForceNode {
  id: string;
  label?: string;
  color?: string;
  x?: number;
  y?: number;
  fixed?: boolean;
  /** If true (default), this node cannot overlap other solid nodes.
   *  Collisions produce elastic bounce consistent with Newtonian physics.
   *  Set to false to allow nodes to pass through each other. */
  solid?: boolean;
}

export interface ForceEdge {
  source: string;
  target: string;
  weight?: number;
  color?: string;
}

// -- Props --------------------------------------------------------------------

/** Simulation node state — exported so custom force functions can use it */
export interface ForceSimNode {
  id: string;
  label: string;
  color: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  fixed: boolean;
  /** Whether this node collides with other solid nodes (default: true) */
  solid: boolean;
}

/** Mouse position in viewBox coordinates (null if mouse is outside the SVG) */
export interface MousePosition {
  x: number;
  y: number;
}

/**
 * Custom force function signature.
 * Receives current node states, edges, viewport dimensions, and mouse position.
 * Must return the updated node states (new positions/velocities).
 * Called once per animation frame.
 */
export type CustomForceFunction = (
  nodes: ForceSimNode[],
  edges: ForceEdge[],
  width: number,
  height: number,
  mouse: MousePosition | null,
) => ForceSimNode[];

/** Trail configuration for a specific node */
export interface TrailConfig {
  /** Node ID to trail */
  nodeId: string;
  /** Trail color */
  color?: string;
  /** Max number of trail points (default: 200) */
  maxPoints?: number;
  /** Trail line width (default: 1) */
  width?: number;
  /** Trail opacity (default: 0.5) */
  opacity?: number;
}

export interface ForceGraphProps {
  /** Array of nodes to render */
  nodes: ForceNode[];
  /** Array of edges connecting nodes */
  edges: ForceEdge[];
  /** SVG width in pixels (default: 600) */
  width?: number;
  /** SVG height in pixels (default: 400) */
  height?: number;
  /** Node circle radius in pixels (default: 12) */
  nodeRadius?: number;
  /** Node border stroke width in pixels (default: 2, set to 0 for no border) */
  nodeStrokeWidth?: number;
  /** Show node labels (default: true) */
  showLabels?: boolean;
  /** Show arrowheads on edges (default: false) */
  showArrows?: boolean;
  /** Repulsion force between nodes (default: 300) */
  repulsionForce?: number;
  /** Attraction force along edges (default: 0.01) */
  attractionForce?: number;
  /** Velocity damping factor 0..1 (default: 0.9) */
  damping?: number;
  /** Ideal edge length in pixels (default: 100) */
  edgeLength?: number;
  /** Default edge stroke color (default: '#94a3b8') */
  edgeColor?: string;
  /** Default edge stroke width (default: 1.5) */
  edgeWidth?: number;
  /** Chart title */
  title?: string;
  /** Whether nodes are solid by default — solid nodes cannot overlap and
   *  bounce off each other via elastic collision. Per-node `solid` prop
   *  overrides this. (default: true) */
  solidNodes?: boolean;
  /** Custom force function — replaces the default spring/repulsion physics.
   *  When provided, repulsionForce/attractionForce/damping/edgeLength are ignored.
   *  The function is called once per animation frame and must return updated nodes. */
  customForce?: CustomForceFunction;
  /** Trail configurations — render fading path trails for specific nodes */
  trails?: TrailConfig[];
  /** Show colorblind-accessible pattern overlays on nodes (default: false) */
  colorblindPatterns?: boolean;
}

// -- Internal simulation state uses exported ForceSimNode ---------------------

type SimNode = ForceSimNode;

// -- Default palette ----------------------------------------------------------

const DEFAULT_PALETTE = [
  "#3b82f6",
  "#ef4444",
  "#22c55e",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
  "#f97316",
  "#6366f1",
  "#84cc16",
];

function defaultColor(index: number): string {
  return DEFAULT_PALETTE[index % DEFAULT_PALETTE.length]!;
}

// -- Simulation helpers -------------------------------------------------------

/** Initialize simulation nodes from props. Uses deterministic circular layout for initial positions. */
function initSimNodes(
  nodes: ForceNode[],
  width: number,
  height: number,
): SimNode[] {
  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.min(width, height) * 0.3;
  const count = nodes.length;

  const result: SimNode[] = [];
  for (let i = 0; i < count; i++) {
    const n = nodes[i]!;
    const angle = (2 * Math.PI * i) / Math.max(count, 1);
    result.push({
      id: n.id,
      label: n.label ?? n.id,
      color: n.color ?? defaultColor(i),
      x: n.x ?? cx + radius * Math.cos(angle),
      y: n.y ?? cy + radius * Math.sin(angle),
      vx: 0,
      vy: 0,
      fixed: n.fixed ?? false,
      solid: n.solid ?? true,
    });
  }
  return result;
}

/**
 * Resolve elastic collisions between solid nodes.
 * Two solid nodes whose circles overlap (distance < 2*radius) bounce
 * off each other via 1D elastic collision along the contact normal.
 * Fixed nodes act as immovable walls (infinite mass).
 */
function resolveCollisions(nodes: SimNode[], nodeRadius: number): void {
  const minDist = nodeRadius * 2;
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i]!;
    if (!a.solid) continue;
    for (let j = i + 1; j < nodes.length; j++) {
      const b = nodes[j]!;
      if (!b.solid) continue;

      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distSq = dx * dx + dy * dy;
      if (distSq >= minDist * minDist || distSq < 0.0001) continue;

      const dist = Math.sqrt(distSq);
      const nx = dx / dist; // contact normal
      const ny = dy / dist;

      // Separate overlapping nodes
      const overlap = minDist - dist;
      if (a.fixed && b.fixed) continue;
      if (a.fixed) {
        b.x += nx * overlap;
        b.y += ny * overlap;
      } else if (b.fixed) {
        a.x -= nx * overlap;
        a.y -= ny * overlap;
      } else {
        a.x -= nx * overlap * 0.5;
        a.y -= ny * overlap * 0.5;
        b.x += nx * overlap * 0.5;
        b.y += ny * overlap * 0.5;
      }

      // Elastic collision — exchange velocity components along contact normal
      // For equal mass: v1' = v1 - (v1-v2)·n * n, v2' = v2 - (v2-v1)·n * n
      const dvx = a.vx - b.vx;
      const dvy = a.vy - b.vy;
      const dvDotN = dvx * nx + dvy * ny;
      if (dvDotN <= 0) continue; // already separating

      if (a.fixed) {
        // Bounce b off immovable a (reflect velocity along normal)
        b.vx += dvDotN * nx;
        b.vy += dvDotN * ny;
      } else if (b.fixed) {
        // Bounce a off immovable b
        a.vx -= dvDotN * nx;
        a.vy -= dvDotN * ny;
      } else {
        // Equal mass elastic collision
        a.vx -= dvDotN * nx;
        a.vy -= dvDotN * ny;
        b.vx += dvDotN * nx;
        b.vy += dvDotN * ny;
      }
    }
  }
}

/** Run one tick of the force simulation. Returns new node positions. */
function simulationTick(
  simNodes: SimNode[],
  edges: ForceEdge[],
  width: number,
  height: number,
  repulsion: number,
  attraction: number,
  damping: number,
  idealLength: number,
  nodeRadius: number = 12,
): SimNode[] {
  const count = simNodes.length;
  if (count === 0) return simNodes;

  // Build index for fast lookup
  const indexMap = new Map<string, number>();
  for (let i = 0; i < count; i++) {
    indexMap.set(simNodes[i]!.id, i);
  }

  // Accumulate forces
  const fx = new Float64Array(count);
  const fy = new Float64Array(count);

  // Repulsion: Coulomb-like force between all pairs
  for (let i = 0; i < count; i++) {
    const ni = simNodes[i]!;
    for (let j = i + 1; j < count; j++) {
      const nj = simNodes[j]!;
      let dx = ni.x - nj.x;
      let dy = ni.y - nj.y;
      let distSq = dx * dx + dy * dy;
      if (distSq < 1) distSq = 1;
      const dist = Math.sqrt(distSq);
      const force = repulsion / distSq;
      const forceX = (dx / dist) * force;
      const forceY = (dy / dist) * force;
      fx[i] += forceX;
      fy[i] += forceY;
      fx[j] -= forceX;
      fy[j] -= forceY;
    }
  }

  // Attraction: spring force along edges
  for (let e = 0; e < edges.length; e++) {
    const edge = edges[e]!;
    const si = indexMap.get(edge.source);
    const ti = indexMap.get(edge.target);
    if (si === undefined || ti === undefined) continue;

    const ns = simNodes[si]!;
    const nt = simNodes[ti]!;
    const dx = nt.x - ns.x;
    const dy = nt.y - ns.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 0.1) continue;

    const weight = edge.weight ?? 1;
    const displacement = dist - idealLength;
    const force = attraction * displacement * weight;
    const forceX = (dx / dist) * force;
    const forceY = (dy / dist) * force;

    fx[si] += forceX;
    fy[si] += forceY;
    fx[ti] -= forceX;
    fy[ti] -= forceY;
  }

  // Center gravity — gentle pull toward center
  const cx = width / 2;
  const cy = height / 2;
  const centerForce = 0.001;
  for (let i = 0; i < count; i++) {
    const n = simNodes[i]!;
    fx[i] += (cx - n.x) * centerForce;
    fy[i] += (cy - n.y) * centerForce;
  }

  // Update velocities and positions
  const margin = 20;
  const result: SimNode[] = [];
  for (let i = 0; i < count; i++) {
    const n = simNodes[i]!;
    if (n.fixed) {
      result.push({ ...n, vx: 0, vy: 0 });
      continue;
    }

    let vx = (n.vx + fx[i]) * damping;
    let vy = (n.vy + fy[i]) * damping;

    // Clamp velocity
    const speed = Math.sqrt(vx * vx + vy * vy);
    const maxSpeed = 10;
    if (speed > maxSpeed) {
      vx = (vx / speed) * maxSpeed;
      vy = (vy / speed) * maxSpeed;
    }

    let x = n.x + vx;
    let y = n.y + vy;

    // Keep nodes within bounds
    x = Math.max(margin, Math.min(width - margin, x));
    y = Math.max(margin, Math.min(height - margin, y));

    result.push({ ...n, x, y, vx, vy });
  }

  // Resolve collisions between solid nodes
  resolveCollisions(result, nodeRadius);

  return result;
}

/** Compute total kinetic energy to determine when simulation is settled. */
function kineticEnergy(simNodes: SimNode[]): number {
  let energy = 0;
  for (let i = 0; i < simNodes.length; i++) {
    const n = simNodes[i]!;
    energy += n.vx * n.vx + n.vy * n.vy;
  }
  return energy;
}

// -- Component ----------------------------------------------------------------

export function ForceGraph(props: ForceGraphProps) {
  const theme = useVizTheme();
  const {
    nodes,
    edges,
    width = 600,
    height = 400,
    nodeRadius = 12,
    nodeStrokeWidth = theme.segments.strokeWidth,
    solidNodes = true,
    showLabels = true,
    showArrows = false,
    repulsionForce = 300,
    attractionForce = 0.01,
    damping = 0.9,
    edgeLength = 100,
    edgeColor = "#94a3b8",
    edgeWidth = 1.5,
    title,
    customForce,
    trails,
    colorblindPatterns = false,
  } = props;

  // Handle empty data
  if (!nodes || nodes.length === 0) {
    return createElement(
      "svg",
      {
        width: "100%",
        viewBox: `0 0 ${width} ${height}`,
        preserveAspectRatio: "xMidYMid meet",
        xmlns: "http://www.w3.org/2000/svg",
        role: "img",
        "aria-label": title ?? "Empty force-directed graph",
      },
      title
        ? createElement(
            "text",
            {
              x: String(width / 2),
              y: String(height / 2),
              "text-anchor": "middle",
              "font-size": theme.fontSize.title,
              "font-weight": "bold",
              "font-family": theme.fontFamily,
              fill: "#111827",
            },
            title,
          )
        : createElement(
            "text",
            {
              x: String(width / 2),
              y: String(height / 2),
              "text-anchor": "middle",
              "font-size": theme.fontSize.label,
              "font-family": theme.fontFamily,
              fill: "#6b7280",
            },
            "No data",
          ),
    );
  }

  // ── Animated physics simulation ────────────────────────────────────
  // Simulation state lives in a ref to avoid re-render loops.
  // A tick counter in useState triggers re-renders at animation frame rate.
  const simRef = useRef<SimNode[]>(initSimNodes(nodes, width, height));
  const [tick, setTick] = useState(0);
  const runningRef = useRef(true);
  const settledRef = useRef(false);

  // Store edges/config/customForce in refs so the animation effect has stable deps
  const edgesRef = useRef(edges);
  edgesRef.current = edges;
  const customForceRef = useRef(customForce);
  customForceRef.current = customForce;

  // Track mouse position in viewBox coordinates for custom force functions
  const mousePosRef = useRef<MousePosition | null>(null);
  const configRef = useRef({
    repulsionForce,
    attractionForce,
    damping,
    edgeLength,
    width,
    height,
    nodeRadius,
    solidNodes,
  });
  configRef.current = {
    repulsionForce,
    attractionForce,
    damping,
    edgeLength,
    width,
    height,
    nodeRadius,
    solidNodes,
  };

  // Trail history — stored in ref to avoid re-render loops
  const trailHistoryRef = useRef<Map<string, { x: number; y: number }[]>>(
    new Map(),
  );

  // Re-initialize when nodes change
  useEffect(() => {
    simRef.current = initSimNodes(nodes, width, height);
    settledRef.current = false;
    runningRef.current = true;
    trailHistoryRef.current = new Map();
    setTick((t: number) => t + 1);
  }, [nodes.length]);

  // Animation loop — runs once, reads from refs
  useEffect(() => {
    let frameId = 0;
    const animate = () => {
      if (!runningRef.current) return;
      const cfg = configRef.current;
      const forceFn = customForceRef.current;

      let next: SimNode[];
      if (forceFn) {
        next = forceFn(
          simRef.current,
          edgesRef.current,
          cfg.width,
          cfg.height,
          mousePosRef.current,
        );
        // Apply collision resolution after custom force if solidNodes enabled
        if (cfg.solidNodes) resolveCollisions(next, cfg.nodeRadius);
      } else {
        next = simulationTick(
          simRef.current,
          edgesRef.current,
          cfg.width,
          cfg.height,
          cfg.repulsionForce,
          cfg.attractionForce,
          cfg.damping,
          cfg.edgeLength,
          cfg.nodeRadius,
        );
      }
      simRef.current = next;

      // Record trail positions
      if (trails) {
        for (let t = 0; t < trails.length; t++) {
          const tc = trails[t]!;
          const node = next.find((n) => n.id === tc.nodeId);
          if (!node) continue;
          let history = trailHistoryRef.current.get(tc.nodeId);
          if (!history) {
            history = [];
            trailHistoryRef.current.set(tc.nodeId, history);
          }
          history.push({ x: node.x, y: node.y });
          const maxPts = tc.maxPoints ?? 200;
          if (history.length > maxPts) {
            history.splice(0, history.length - maxPts);
          }
        }
      }

      // Custom force functions never settle (e.g., chaotic systems)
      if (!forceFn && kineticEnergy(next) < 0.01) {
        settledRef.current = true;
        setTick((t: number) => t + 1);
        return;
      }

      setTick((t: number) => t + 1);
      frameId = requestAnimationFrame(animate) as unknown as number;
    };
    frameId = requestAnimationFrame(animate) as unknown as number;
    return () => {
      runningRef.current = false;
      cancelAnimationFrame(frameId);
    };
  }, []);

  // Current snapshot for rendering (read from ref, driven by tick counter)
  const simNodes = simRef.current;
  // Suppress unused variable warning — tick drives re-renders
  void tick;

  // Toggle fixed state on double-click
  const toggleFixed = useCallback((id: string) => {
    simRef.current = simRef.current.map((n) =>
      n.id === id ? { ...n, fixed: !n.fixed, vx: 0, vy: 0 } : n,
    );
    if (settledRef.current) {
      settledRef.current = false;
      runningRef.current = true;
      setTick((t: number) => t + 1);
    }
  }, []);

  // Drag support — use refs to avoid re-render loops
  const draggingIdRef = useRef<string | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const getSvgPoint = useCallback(
    (e: Event): { x: number; y: number } => {
      const me = e as MouseEvent;
      const svg = svgRef.current;
      if (!svg) return { x: me.clientX, y: me.clientY };
      const rect = (svg as unknown as Element).getBoundingClientRect();
      // Scale mouse coords to viewBox space
      const scaleX = width / rect.width;
      const scaleY = height / rect.height;
      return {
        x: (me.clientX - rect.left) * scaleX,
        y: (me.clientY - rect.top) * scaleY,
      };
    },
    [width, height],
  );

  // Track whether the node was already fixed before drag started
  const preDragFixedRef = useRef<boolean>(false);

  const handleNodeMouseDown = useCallback((id: string, e: Event) => {
    e.stopPropagation();
    draggingIdRef.current = id;
    const node = simRef.current.find((n) => n.id === id);
    preDragFixedRef.current = node?.fixed ?? false;
    // Temporarily fix the node during drag
    simRef.current = simRef.current.map((n) =>
      n.id === id ? { ...n, fixed: true, vx: 0, vy: 0 } : n,
    );
  }, []);

  const handleMouseMove = useCallback(
    (e: Event) => {
      const pt = getSvgPoint(e);
      // Always track mouse position for custom force functions
      mousePosRef.current = { x: pt.x, y: pt.y };

      if (!draggingIdRef.current) return;
      const id = draggingIdRef.current;
      const margin = 20;
      simRef.current = simRef.current.map((n) =>
        n.id === id
          ? {
              ...n,
              x: Math.max(margin, Math.min(width - margin, pt.x)),
              y: Math.max(margin, Math.min(height - margin, pt.y)),
            }
          : n,
      );
      // Restart simulation so other nodes react
      if (settledRef.current) {
        settledRef.current = false;
        runningRef.current = true;
      }
      setTick((t: number) => t + 1);
    },
    [width, height, getSvgPoint],
  );

  const handleMouseUp = useCallback(() => {
    // Restore the node's pre-drag fixed state (drag doesn't permanently lock)
    const id = draggingIdRef.current;
    if (id) {
      simRef.current = simRef.current.map((n) =>
        n.id === id ? { ...n, fixed: preDragFixedRef.current } : n,
      );
    }
    draggingIdRef.current = null;
  }, []);

  const handleMouseLeaveGraph = useCallback(() => {
    draggingIdRef.current = null;
    mousePosRef.current = null;
  }, []);

  // Build node index for edge lookups
  const nodeIndex = useMemo(() => {
    const map = new Map<string, SimNode>();
    for (let i = 0; i < simNodes.length; i++) {
      map.set(simNodes[i]!.id, simNodes[i]!);
    }
    return map;
  }, [tick]);

  // ---- Arrow marker defs ----------------------------------------------------

  // Crisp theme: 3D sphere shading on nodes via radial gradients
  const isCrisp = theme.lineCap === "butt";

  const buildDefs = useCallback(() => {
    const defs: ReturnType<typeof createElement>[] = [];

    // Arrow marker
    if (showArrows) {
      defs.push(
        createElement(
          "marker",
          {
            key: "arrowhead",
            id: "arrowhead",
            markerWidth: "10",
            markerHeight: "7",
            refX: String(10 + nodeRadius),
            refY: "3.5",
            orient: "auto",
            markerUnits: "userSpaceOnUse",
          },
          createElement("polygon", {
            key: "arrow-poly",
            points: "0 0, 10 3.5, 0 7",
            fill: edgeColor,
          }),
        ),
      );
    }

    // Crisp theme: radial gradients for 3D sphere effect (upper-left light)
    if (isCrisp) {
      const uniqueColors = new Set(simNodes.map((n) => n.color));
      for (const color of uniqueColors) {
        const safeId = color.replace(/[^a-zA-Z0-9]/g, "");
        defs.push(
          createElement(
            "radialGradient",
            {
              key: `sphere-${safeId}`,
              id: `sphere-${safeId}`,
              cx: "35%",
              cy: "35%",
              r: "65%",
              fx: "30%",
              fy: "30%",
            },
            createElement("stop", {
              key: "s0",
              offset: "0%",
              "stop-color": "#ffffff",
              "stop-opacity": "0.6",
            }),
            createElement("stop", {
              key: "s1",
              offset: "40%",
              "stop-color": color,
              "stop-opacity": "1",
            }),
            createElement("stop", {
              key: "s2",
              offset: "100%",
              "stop-color": "#000000",
              "stop-opacity": "0.3",
            }),
          ),
        );
      }
    }

    if (defs.length === 0) return [];
    return [createElement("defs", { key: "graph-defs" }, ...defs)];
  }, [showArrows, nodeRadius, edgeColor, isCrisp, simNodes]);

  // ---- Build edges ----------------------------------------------------------

  const buildEdges = useCallback(() => {
    const elements: ReturnType<typeof createElement>[] = [];

    for (let i = 0; i < edges.length; i++) {
      const edge = edges[i]!;
      const sourceNode = nodeIndex.get(edge.source);
      const targetNode = nodeIndex.get(edge.target);
      if (!sourceNode || !targetNode) continue;

      // Skip zero-weight edges
      if (edge.weight !== undefined && edge.weight <= 0) continue;

      const strokeWidth = edge.weight
        ? Math.max(0.5, Math.min(6, edgeWidth * edge.weight))
        : edgeWidth;

      const lineProps: Record<string, string> = {
        key: `edge-${i}`,
        x1: String(sourceNode.x),
        y1: String(sourceNode.y),
        x2: String(targetNode.x),
        y2: String(targetNode.y),
        stroke: edge.color ?? edgeColor,
        "stroke-width": String(strokeWidth),
        "stroke-opacity": "0.6",
      };

      if (showArrows) {
        lineProps["marker-end"] = "url(#arrowhead)";
      }

      elements.push(createElement("line", lineProps));
    }

    return elements;
  }, [tick, edgeColor, edgeWidth, showArrows]);

  // ---- Build nodes ----------------------------------------------------------

  const buildNodes = useCallback(() => {
    const elements: ReturnType<typeof createElement>[] = [];

    for (let i = 0; i < simNodes.length; i++) {
      const n = simNodes[i]!;

      // Node circle — drag to move, double-click to lock/unlock
      const safeColorId = n.color.replace(/[^a-zA-Z0-9]/g, "");
      const nodeFill = isCrisp ? `url(#sphere-${safeColorId})` : n.color;
      elements.push(
        createElement("circle", {
          key: `node-${n.id}`,
          cx: String(n.x),
          cy: String(n.y),
          r: String(nodeRadius),
          fill: nodeFill,
          stroke: nodeStrokeWidth > 0 ? (n.fixed ? "#0f172a" : "#fff") : "none",
          "stroke-width": n.fixed
            ? "3"
            : nodeStrokeWidth > 0
              ? String(nodeStrokeWidth)
              : undefined,
          style: {
            cursor: draggingIdRef.current === n.id ? "grabbing" : "grab",
          },
          onMouseDown: (e: Event) => handleNodeMouseDown(n.id, e),
          onDblClick: () => toggleFixed(n.id),
          role: "button",
          tabIndex: 0,
          "aria-label": `Node: ${n.label}${n.fixed ? " (locked)" : ""} — drag to move, double-click to lock`,
        }),
      );

      // Colorblind pattern overlay (opt-in)
      if (colorblindPatterns) {
        elements.push(
          createElement("circle", {
            key: `node-pattern-${n.id}`,
            cx: String(n.x),
            cy: String(n.y),
            r: String(nodeRadius),
            fill: getPatternFill(i),
            "pointer-events": "none",
          }),
        );
      }

      // Label
      if (showLabels) {
        elements.push(
          createElement(
            "text",
            {
              key: `label-${n.id}`,
              x: String(n.x),
              y: String(n.y + nodeRadius + 14),
              "text-anchor": "middle",
              "font-size": theme.fontSize.label,
              "font-family": theme.fontFamily,
              fill: "#374151",
              "pointer-events": "none",
            },
            n.label,
          ),
        );
      }
    }

    return elements;
  }, [tick, nodeRadius, showLabels, toggleFixed]);

  // ---- Title ----------------------------------------------------------------

  const buildTitle = useCallback(() => {
    if (!title) return [];
    return [
      createElement(
        "text",
        {
          key: "title",
          x: String(width / 2),
          y: "24",
          "text-anchor": "middle",
          "font-size": theme.fontSize.title,
          "font-weight": "bold",
          "font-family": theme.fontFamily,
          fill: "#111827",
        },
        title,
      ),
    ];
  }, [title, width]);

  // ---- Build trails ----------------------------------------------------------

  const buildTrails = useCallback(() => {
    if (!trails || trails.length === 0) return [];
    const elements: ReturnType<typeof createElement>[] = [];

    for (let t = 0; t < trails.length; t++) {
      const tc = trails[t]!;
      const history = trailHistoryRef.current.get(tc.nodeId);
      if (!history || history.length < 2) continue;

      const pathParts: string[] = [];
      for (let i = 0; i < history.length; i++) {
        const pt = history[i]!;
        pathParts.push(
          `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`,
        );
      }

      elements.push(
        createElement("path", {
          key: `trail-${tc.nodeId}`,
          d: pathParts.join(" "),
          fill: "none",
          stroke: tc.color ?? "#3b82f6",
          "stroke-width": String(tc.width ?? 1),
          opacity: String(tc.opacity ?? 0.5),
          "stroke-linecap": theme.lineCap,
          "stroke-linejoin": "round",
        }),
      );
    }

    return elements;
  }, [tick, trails]);

  // ---- Assemble SVG ---------------------------------------------------------

  const defs = buildDefs();
  const trailElements = buildTrails();
  const edgeElements = buildEdges();
  const nodeElements = buildNodes();
  const titleEl = buildTitle();

  return createElement(
    "svg",
    {
      ref: svgRef,
      width: "100%",
      viewBox: `0 0 ${width} ${height}`,
      preserveAspectRatio: "xMidYMid meet",
      xmlns: "http://www.w3.org/2000/svg",
      role: "img",
      "aria-label":
        title ??
        "Force-directed graph — drag nodes to move, double-click to lock",
      style: {
        fontFamily: theme.fontFamily,
        cursor: draggingIdRef.current ? "grabbing" : "default",
      },
      onMouseMove: handleMouseMove,
      onMouseUp: handleMouseUp,
      onMouseLeave: handleMouseLeaveGraph,
    },
    ...defs,
    ...(colorblindPatterns
      ? [createPatternDefs() as ReturnType<typeof createElement>]
      : []),
    ...titleEl,
    ...trailElements,
    ...edgeElements,
    ...nodeElements,
  );
}
