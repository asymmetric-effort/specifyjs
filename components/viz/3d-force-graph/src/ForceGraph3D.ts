// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * ForceGraph3D -- A SpecifyJS component that renders force-directed graph
 * layouts in 3D space using the 3dSpace engine.
 *
 * - Uses imperative CpuPipeline approach (canvas + RAF loop)
 * - Creates SceneObjects for each node (sphere/polyhedron) and edge (cylinder)
 * - Maintains internal state maps (no userData on SceneObjects)
 * - Exposes imperative API via apiRef
 */

import { createElement } from "specifyjs";
import { useRef, useCallback } from "specifyjs/hooks";
import { useVizTheme } from "../../theme/src/index";
import type { Vec3 } from "../../../math/src/vec";
import type { Quaternion } from "../../../math/src/quaternion";
import type { Color } from "../../3dSpace/src/types";
import { SceneObject } from "../../3dSpace/src/scene-object";
import { SceneGraph } from "../../3dSpace/src/scene-graph";
import { Mesh } from "../../3dSpace/src/mesh";
import { createMaterial } from "../../3dSpace/src/material";
import { createGeomSphere } from "../../3dSpace/src/geom-sphere";
import {
  createGeomPolyhedron,
  cubeGeometry,
  tetrahedronGeometry,
  octahedronGeometry,
  icosahedronGeometry,
} from "../../3dSpace/src/geom-polyhedron";
import { Camera } from "../../3dSpace/src/camera";
import { CpuPipeline } from "../../3dSpace/src/cpu-pipeline";
import { createPipeline } from "../../3dSpace/src/pipeline-factory";
import { FlatShading } from "../../3dSpace/src/lighting-model";
import { Viewport } from "../../3dSpace/src/viewport";
import { screenToRay, pickObjects } from "../../3dSpace/src/raycast";
import { mat4Multiply } from "../../../math/src/mat4";
import type {
  ForceGraph3DNode,
  ForceGraph3DEdge,
  ForceGraph3DProps,
  ForceGraph3DAPI,
} from "./types";
import type { SimNode, SimEdge, SimConfig } from "./force-sim";
import { stepSimulation, computeKineticEnergy } from "./force-sim";

// ---- Internal state types ---------------------------------------------------

/** Internal state for a node, mapping config to SceneObject. */
export interface NodeState {
  config: ForceGraph3DNode;
  sceneObjectId: string;
  labelObjectId?: string;
}

/** Internal state for an edge, mapping config to SceneObject. */
export interface EdgeState {
  config: ForceGraph3DEdge;
  sceneObjectId: string;
}

// ---- Helpers ----------------------------------------------------------------

const DEFAULT_COLOR: Color = { r: 0.23, g: 0.51, b: 0.96, a: 1 };
const DEFAULT_EDGE_COLOR: Color = { r: 0.58, g: 0.64, b: 0.72, a: 1 };
const DEFAULT_BG: Color = { r: 0.06, g: 0.09, b: 0.16, a: 1 };

/** Generate edge key from source+target. */
export function edgeKey(source: string, target: string): string {
  return `${source}::${target}`;
}

/** Auto-compute rest length based on node count. */
export function autoRestLength(nodeCount: number): number {
  return Math.max(3, 5 + Math.sqrt(nodeCount) * 2);
}

/**
 * Compute quaternion that rotates the Y-axis (0,1,0) to the given direction.
 */
export function quaternionFromYAxisTo(dir: Vec3): Quaternion {
  const yAxis: Vec3 = { x: 0, y: 1, z: 0 };

  // dot product
  const dot = yAxis.x * dir.x + yAxis.y * dir.y + yAxis.z * dir.z;

  // If dir is approximately +Y, return identity
  if (dot > 0.9999) {
    return { x: 0, y: 0, z: 0, w: 1 };
  }

  // If dir is approximately -Y, rotate 180 around Z
  if (dot < -0.9999) {
    return { x: 0, y: 0, z: 1, w: 0 };
  }

  // Cross product Y x dir
  const cx = yAxis.y * dir.z - yAxis.z * dir.y;
  const cy = yAxis.z * dir.x - yAxis.x * dir.z;
  const cz = yAxis.x * dir.y - yAxis.y * dir.x;

  // Quaternion: q = (cross, 1 + dot), then normalize
  const w = 1 + dot;
  const len = Math.sqrt(cx * cx + cy * cy + cz * cz + w * w);
  return {
    x: cx / len,
    y: cy / len,
    z: cz / len,
    w: w / len,
  };
}

/** Create a SceneObject for a node based on its shape config. */
export function createNodeSceneObject(
  nodeId: string,
  node: ForceGraph3DNode,
  position: Vec3,
): SceneObject {
  const color = node.color ?? DEFAULT_COLOR;
  const size = Math.max(0.01, node.size ?? 1.0);
  const shape = node.shape ?? "sphere";
  const sceneId = `node-${nodeId}`;

  if (shape === "sphere") {
    return createGeomSphere(sceneId, position, {
      radius: size,
      surfaceColor: color,
      label: node.label,
      textColor: node.textColor,
    });
  }

  // For polyhedra, map shape to geometry
  let geometry;
  switch (shape) {
    case "cube":
      geometry = cubeGeometry();
      break;
    case "tetrahedron":
      geometry = tetrahedronGeometry();
      break;
    case "octahedron":
      geometry = octahedronGeometry();
      break;
    case "icosahedron":
      geometry = icosahedronGeometry();
      break;
    case "custom":
      if (node.customGeometry) {
        geometry = node.customGeometry;
      } else {
        geometry = cubeGeometry(); // fallback
      }
      break;
    default:
      geometry = cubeGeometry();
      break;
  }

  return createGeomPolyhedron(sceneId, position, {
    geometry,
    scale: size,
    surfaceColor: color,
    label: node.label,
    textColor: node.textColor,
  });
}

/** Create a SceneObject for an edge (unit cylinder). */
export function createEdgeSceneObject(
  source: string,
  target: string,
  edge: ForceGraph3DEdge,
): SceneObject {
  const style = edge.style ?? "cylinder-solid";
  const color = edge.color ?? DEFAULT_EDGE_COLOR;
  const sceneId = `edge-${source}-${target}`;

  const obj = new SceneObject(sceneId);

  if (style === "cylinder-mesh") {
    obj.mesh = Mesh.createCylinderMesh(1, 1, {
      radialSegments: 8,
      heightSegments: 1,
    });
    obj.renderMode = "lines";
  } else {
    // cylinder-solid or line (we use thin cylinder for line)
    obj.mesh = Mesh.createCylinderSolid(1, 1, { radialSegments: 8 });
  }

  obj.material = createMaterial(color);
  return obj;
}

/** Update edge SceneObject transform to connect source and target positions. */
export function updateEdgeTransform(
  edgeObj: SceneObject,
  sourcePos: Vec3,
  targetPos: Vec3,
  thickness: number,
): void {
  const dx = targetPos.x - sourcePos.x;
  const dy = targetPos.y - sourcePos.y;
  const dz = targetPos.z - sourcePos.z;
  const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

  if (dist < 0.0001) {
    edgeObj.visible = false;
    return;
  }
  edgeObj.visible = true;

  // Midpoint
  const mid: Vec3 = {
    x: (sourcePos.x + targetPos.x) / 2,
    y: (sourcePos.y + targetPos.y) / 2,
    z: (sourcePos.z + targetPos.z) / 2,
  };

  // Direction (normalized)
  const dir: Vec3 = { x: dx / dist, y: dy / dist, z: dz / dist };

  // Quaternion from Y-axis to direction
  const quat = quaternionFromYAxisTo(dir);

  edgeObj.position = mid;
  edgeObj.scale = { x: thickness, y: dist, z: thickness };
  edgeObj.rotation = quat;
}

// ---- Component --------------------------------------------------------------

/** ForceGraph3D component. */
export function ForceGraph3D(props: ForceGraph3DProps) {
  const theme = useVizTheme();
  const isCrisp = theme.lineCap === "butt";
  void isCrisp;
  // Theme is consumed by future 3D label/overlay theming; suppress unused warning
  void theme;
  const {
    width,
    height,
    nodes,
    edges,
    bounds,
    repulsionStrength = 100,
    attractionStrength = 0.1,
    damping = 0.9,
    centerGravity = 0.01,
    running = true,
    timeStep = 0.016,
    cameraDistance,
    apiRef,
    backgroundColor = DEFAULT_BG,
    collisionEnabled = true,
    restitution = 0.8,
    onNodeClick,
    onNodeDoubleClick,
    onNodeRightClick,
    onNodeMouseDown,
    onNodeMouseUp,
    onNodeHover,
    onEdgeClick,
    onEdgeHover,
  } = props;

  const defaultBounds = bounds ?? {
    min: { x: -50, y: -50, z: -50 },
    max: { x: 50, y: 50, z: 50 },
  };

  // Internal state maps
  const nodeStatesRef = useRef<Map<string, NodeState>>(new Map());
  const edgeStatesRef = useRef<Map<string, EdgeState>>(new Map());
  const simNodesRef = useRef<Map<string, SimNode>>(new Map());
  const simEdgesRef = useRef<SimEdge[]>([]);
  const objectMapRef = useRef<Map<string, SceneObject>>(new Map());
  const runningRef = useRef<boolean>(running);
  const initializedRef = useRef<boolean>(false);
  const cleanupRef = useRef<(() => void) | null>(null);
  const simConfigRef = useRef<SimConfig>({
    repulsionStrength,
    attractionStrength,
    damping,
    centerGravity,
    timeStep,
    bounds: defaultBounds,
    collisionEnabled,
    restitution,
  });

  // Keep running state in sync
  runningRef.current = running;
  simConfigRef.current = {
    repulsionStrength,
    attractionStrength,
    damping,
    centerGravity,
    timeStep,
    bounds: defaultBounds,
    collisionEnabled,
    restitution,
  };

  // ---- Node/Edge CRUD helpers -----------------------------------------------

  const addNodeInternal = useCallback(
    (node: ForceGraph3DNode, scene: SceneGraph) => {
      const ns = nodeStatesRef.current;
      const simNodes = simNodesRef.current;

      if (ns.has(node.id)) return; // duplicate

      // Initial position
      const pos: Vec3 = node.position ?? {
        x: (Math.random() - 0.5) * 20,
        y: (Math.random() - 0.5) * 20,
        z: (Math.random() - 0.5) * 20,
      };

      // Simulation node
      const nodeSize = Math.max(0.01, node.size ?? 1.0);
      const simNode: SimNode = {
        id: node.id,
        position: { x: pos.x, y: pos.y, z: pos.z },
        velocity: { x: 0, y: 0, z: 0 },
        mass: Math.max(0.001, node.mass ?? 1.0),
        fixed: node.fixed ?? false,
        collisionRadius: node.collisionRadius ?? nodeSize,
      };
      simNodes.set(node.id, simNode);

      // Scene object
      const obj = createNodeSceneObject(node.id, node, pos);
      obj.boundingRadius = nodeSize;
      scene.register(obj);
      objectMapRef.current.set(obj.id, obj);

      const state: NodeState = {
        config: node,
        sceneObjectId: obj.id,
      };
      ns.set(node.id, state);
    },
    [],
  );

  const removeNodeInternal = useCallback(
    (nodeId: string, scene: SceneGraph) => {
      const ns = nodeStatesRef.current;
      const simNodes = simNodesRef.current;
      const es = edgeStatesRef.current;

      const state = ns.get(nodeId);
      if (!state) return;

      // Remove scene object
      scene.unregister(state.sceneObjectId);

      // Remove connected edges
      const edgesToRemove: string[] = [];
      for (const [key, edgeState] of es.entries()) {
        if (
          edgeState.config.source === nodeId ||
          edgeState.config.target === nodeId
        ) {
          edgesToRemove.push(key);
        }
      }
      for (const key of edgesToRemove) {
        const edgeState = es.get(key);
        if (edgeState) {
          scene.unregister(edgeState.sceneObjectId);
          es.delete(key);
        }
      }
      // Remove from sim edges
      simEdgesRef.current = simEdgesRef.current.filter(
        (e) => e.source !== nodeId && e.target !== nodeId,
      );

      // Remove from maps
      ns.delete(nodeId);
      simNodes.delete(nodeId);
    },
    [],
  );

  const addEdgeInternal = useCallback(
    (edge: ForceGraph3DEdge, scene: SceneGraph) => {
      const es = edgeStatesRef.current;
      const ns = nodeStatesRef.current;
      const key = edgeKey(edge.source, edge.target);

      // Validate endpoints exist
      if (!ns.has(edge.source) || !ns.has(edge.target)) return;
      // Skip self-loops
      if (edge.source === edge.target) return;
      // Skip duplicates
      if (es.has(key)) return;

      const restLen = edge.length ?? autoRestLength(nodeStatesRef.current.size);
      const stiffness = edge.stiffness ?? 0.1;

      // Simulation edge
      const simEdge: SimEdge = {
        source: edge.source,
        target: edge.target,
        restLength: restLen,
        stiffness,
      };
      simEdgesRef.current.push(simEdge);

      // Scene object
      const obj = createEdgeSceneObject(edge.source, edge.target, edge);
      scene.register(obj);
      objectMapRef.current.set(obj.id, obj);

      const state: EdgeState = {
        config: edge,
        sceneObjectId: obj.id,
      };
      es.set(key, state);
    },
    [],
  );

  const removeEdgeInternal = useCallback(
    (source: string, target: string, scene: SceneGraph) => {
      const es = edgeStatesRef.current;
      const key = edgeKey(source, target);
      const state = es.get(key);
      if (!state) return;

      scene.unregister(state.sceneObjectId);
      es.delete(key);
      simEdgesRef.current = simEdgesRef.current.filter(
        (e) => !(e.source === source && e.target === target),
      );
    },
    [],
  );

  // ---- Camera helpers -------------------------------------------------------

  const computeCameraDistance = useCallback((): number => {
    if (cameraDistance !== undefined) return cameraDistance;

    // Auto-fit: compute bounding sphere of nodes
    const simNodes = simNodesRef.current;
    if (simNodes.size === 0) return 30;

    let maxDist = 0;
    for (const node of simNodes.values()) {
      const d = Math.sqrt(
        node.position.x * node.position.x +
          node.position.y * node.position.y +
          node.position.z * node.position.z,
      );
      if (d > maxDist) maxDist = d;
    }
    return Math.max(30, maxDist * 2.5);
  }, [cameraDistance]);

  // ---- Ref callback: imperative setup ---------------------------------------

  const containerCallback = useCallback((node: HTMLDivElement | null) => {
    if (!node || initializedRef.current) return;
    initializedRef.current = true;

    const W = width;
    const H = height;

    // 1. Create canvas, append to container
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    canvas.style.display = "block";
    node.appendChild(canvas);

    // 2. Create scene, pipeline, camera, viewport, lighting
    const scene = new SceneGraph();
    // Start with CPU pipeline immediately; async-upgrade to GPU if available
    let activePipeline: import("../../3dSpace/src/render-pipeline").RenderPipeline =
      new CpuPipeline();
    activePipeline.initialize(canvas);
    createPipeline(canvas)
      .then((gpuPipeline) => {
        if (gpuPipeline.name !== "cpu") {
          activePipeline.dispose();
          activePipeline = gpuPipeline;
        }
      })
      .catch(() => {
        /* keep CPU */
      });
    const lighting = new FlatShading();

    const dist = computeCameraDistance();
    const cam = new Camera({
      position: { x: 0, y: dist * 0.3, z: dist },
      fov: Math.PI / 4,
      aspect: W / H,
      near: 0.1,
      far: 1000,
    });
    cam.lookAt({ x: 0, y: 0, z: 0 });

    const vp = new Viewport({
      x: 0,
      y: 0,
      width: W,
      height: H,
      camera: cam,
      clearColor: backgroundColor,
    });

    // 3. Add all nodes
    for (const n of nodes) {
      addNodeInternal(n, scene);
    }

    // 4. Add all edges
    for (const e of edges) {
      addEdgeInternal(e, scene);
    }

    // 5. Expose imperative API
    if (apiRef) {
      const api: ForceGraph3DAPI = {
        addNode: (n: ForceGraph3DNode) => {
          addNodeInternal(n, scene);
        },
        removeNode: (nodeId: string) => {
          removeNodeInternal(nodeId, scene);
        },
        addEdge: (e: ForceGraph3DEdge) => {
          addEdgeInternal(e, scene);
        },
        removeEdge: (source: string, target: string) => {
          removeEdgeInternal(source, target, scene);
        },
        updateNode: (nodeId: string, updates: Partial<ForceGraph3DNode>) => {
          const ns = nodeStatesRef.current;
          const state = ns.get(nodeId);
          if (!state) return;

          const newConfig = { ...state.config, ...updates };
          state.config = newConfig;

          const simNode = simNodesRef.current.get(nodeId);
          if (simNode) {
            if (updates.mass !== undefined)
              simNode.mass = Math.max(0.001, updates.mass);
            if (updates.fixed !== undefined) simNode.fixed = updates.fixed;
            if (updates.position !== undefined) {
              (simNode.position as { x: number; y: number; z: number }).x =
                updates.position.x;
              (simNode.position as { x: number; y: number; z: number }).y =
                updates.position.y;
              (simNode.position as { x: number; y: number; z: number }).z =
                updates.position.z;
            }
          }
        },
        updateEdge: (
          source: string,
          target: string,
          updates: Partial<ForceGraph3DEdge>,
        ) => {
          const es = edgeStatesRef.current;
          const key = edgeKey(source, target);
          const state = es.get(key);
          if (!state) return;

          state.config = { ...state.config, ...updates };

          const simEdge = simEdgesRef.current.find(
            (e) => e.source === source && e.target === target,
          );
          if (simEdge) {
            if (updates.length !== undefined)
              simEdge.restLength = updates.length;
            if (updates.stiffness !== undefined)
              simEdge.stiffness = updates.stiffness;
          }
        },
        getNodePositions: (): Map<string, Vec3> => {
          const result = new Map<string, Vec3>();
          for (const [id, simNode] of simNodesRef.current) {
            result.set(id, {
              x: simNode.position.x,
              y: simNode.position.y,
              z: simNode.position.z,
            });
          }
          return result;
        },
        setRunning: (r: boolean) => {
          runningRef.current = r;
        },
        resetPositions: () => {
          for (const [nodeId, state] of nodeStatesRef.current) {
            const simNode = simNodesRef.current.get(nodeId);
            if (!simNode) continue;
            const pos = state.config.position ?? {
              x: (Math.random() - 0.5) * 20,
              y: (Math.random() - 0.5) * 20,
              z: (Math.random() - 0.5) * 20,
            };
            (simNode.position as { x: number; y: number; z: number }).x = pos.x;
            (simNode.position as { x: number; y: number; z: number }).y = pos.y;
            (simNode.position as { x: number; y: number; z: number }).z = pos.z;
            (simNode.velocity as { x: number; y: number; z: number }).x = 0;
            (simNode.velocity as { x: number; y: number; z: number }).y = 0;
            (simNode.velocity as { x: number; y: number; z: number }).z = 0;
          }
          runningRef.current = true;
        },
        fitCamera: () => {
          const d = computeCameraDistance();
          cam.position = { x: 0, y: d * 0.3, z: d };
          cam.lookAt({ x: 0, y: 0, z: 0 });
        },
        loadGraph: (graph: {
          nodes: ForceGraph3DNode[];
          edges: ForceGraph3DEdge[];
        }) => {
          // Clear everything
          for (const [, ns] of nodeStatesRef.current) {
            scene.unregister(ns.sceneObjectId);
          }
          for (const [, es] of edgeStatesRef.current) {
            scene.unregister(es.sceneObjectId);
          }
          nodeStatesRef.current.clear();
          edgeStatesRef.current.clear();
          simNodesRef.current.clear();
          simEdgesRef.current = [];
          objectMapRef.current.clear();

          // Re-add
          for (const n of graph.nodes) {
            addNodeInternal(n, scene);
          }
          for (const e of graph.edges) {
            addEdgeInternal(e, scene);
          }
          runningRef.current = true;
        },
        getSceneGraph: () => scene,
      };

      apiRef(api);
    }

    // 6. Start RAF loop
    let raf = 0;
    let orbitAngle = 0;
    const orbitSpeed = 0.15; // radians per second

    const frame = (timestamp: number) => {
      const dt =
        timestamp > 0
          ? (timestamp - (frame as any)._last || timestamp) / 1000
          : 0.016;
      (frame as any)._last = timestamp;

      if (runningRef.current) {
        const simNodes = simNodesRef.current;
        const simEdges = simEdgesRef.current;
        const config = simConfigRef.current;
        const objectMap = objectMapRef.current;

        // Step simulation
        stepSimulation(simNodes, simEdges, config);

        // Update node positions
        for (const [nodeId, state] of nodeStatesRef.current) {
          const simNode = simNodes.get(nodeId);
          if (!simNode) continue;
          const obj = objectMap.get(state.sceneObjectId);
          if (obj) {
            obj.position = {
              x: simNode.position.x,
              y: simNode.position.y,
              z: simNode.position.z,
            };
          }
        }

        // Update edge transforms
        for (const [, edgeState] of edgeStatesRef.current) {
          const sourceNode = simNodes.get(edgeState.config.source);
          const targetNode = simNodes.get(edgeState.config.target);
          if (!sourceNode || !targetNode) continue;
          const thickness = edgeState.config.thickness ?? 0.1;
          const obj = objectMap.get(edgeState.sceneObjectId);
          if (obj) {
            updateEdgeTransform(
              obj,
              sourceNode.position,
              targetNode.position,
              thickness,
            );
          }
        }

        // Check convergence
        const energy = computeKineticEnergy(simNodes);
        if (energy < 0.001) {
          runningRef.current = false;
        }
      }

      // Compute live bounding sphere from current node positions
      let maxNodeDist = 0;
      for (const sn of simNodesRef.current.values()) {
        const d = Math.sqrt(
          sn.position.x * sn.position.x +
            sn.position.y * sn.position.y +
            sn.position.z * sn.position.z,
        );
        if (d > maxNodeDist) maxNodeDist = d;
      }
      const liveDist = Math.max(30, maxNodeDist * 2.5);

      // Orbit camera around the graph (stays well outside bounding sphere)
      orbitAngle += orbitSpeed * dt;
      const orbitRadius = liveDist * 1.8;
      cam.position = {
        x: Math.sin(orbitAngle) * orbitRadius,
        y: liveDist * 0.5,
        z: Math.cos(orbitAngle) * orbitRadius,
      };
      cam.lookAt({ x: 0, y: 0, z: 0 });

      // Render 3D scene
      activePipeline.render(scene, cam, vp, lighting);

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    // 7. Mouse event wiring (raycasting hit test)
    let hoveredNodeId: string | null = null;
    let hoveredEdgeKey: string | null = null;

    const hitTest = (
      e: MouseEvent,
    ): { nodeId: string; node: ForceGraph3DNode } | null => {
      const rect = canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;

      const viewMat = cam.getViewMatrix();
      const projMat = cam.getProjectionMatrix();
      const vpMat = mat4Multiply(projMat, viewMat);

      const ray = screenToRay(sx, sy, W, H, vpMat);
      const allObjects = scene
        .getVisibleObjects()
        .filter((o) => o.boundingRadius !== undefined && o.boundingRadius > 0);
      const hit = pickObjects(ray, allObjects);
      if (!hit) return null;

      // Resolve SceneObject id back to node id
      const objId = hit.object.id;
      for (const [nodeId, state] of nodeStatesRef.current) {
        if (state.sceneObjectId === objId) {
          return { nodeId, node: state.config };
        }
      }
      return null;
    };

    const onMouseClick = (e: MouseEvent) => {
      const result = hitTest(e);
      if (result && onNodeClick) onNodeClick(result.nodeId, result.node, e);
    };
    const onMouseDblClick = (e: MouseEvent) => {
      const result = hitTest(e);
      if (result && onNodeDoubleClick)
        onNodeDoubleClick(result.nodeId, result.node, e);
    };
    const onMouseContextMenu = (e: MouseEvent) => {
      const result = hitTest(e);
      if (result && onNodeRightClick) {
        e.preventDefault();
        onNodeRightClick(result.nodeId, result.node, e);
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      const result = hitTest(e);
      if (result && onNodeMouseDown)
        onNodeMouseDown(result.nodeId, result.node, e);
    };
    const onMouseUp = (e: MouseEvent) => {
      const result = hitTest(e);
      if (result && onNodeMouseUp) onNodeMouseUp(result.nodeId, result.node, e);
    };
    const onMouseMove = (e: MouseEvent) => {
      const result = hitTest(e);
      const newHoveredId = result ? result.nodeId : null;
      if (newHoveredId !== hoveredNodeId) {
        hoveredNodeId = newHoveredId;
        if (onNodeHover)
          onNodeHover(newHoveredId, result ? result.node : null, e);
      }
    };

    if (onNodeClick) canvas.addEventListener("click", onMouseClick);
    if (onNodeDoubleClick) canvas.addEventListener("dblclick", onMouseDblClick);
    if (onNodeRightClick)
      canvas.addEventListener("contextmenu", onMouseContextMenu);
    if (onNodeMouseDown) canvas.addEventListener("mousedown", onMouseDown);
    if (onNodeMouseUp) canvas.addEventListener("mouseup", onMouseUp);
    if (onNodeHover) canvas.addEventListener("mousemove", onMouseMove);

    // 8. Store cleanup
    cleanupRef.current = () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("click", onMouseClick);
      canvas.removeEventListener("dblclick", onMouseDblClick);
      canvas.removeEventListener("contextmenu", onMouseContextMenu);
      canvas.removeEventListener("mousedown", onMouseDown);
      canvas.removeEventListener("mouseup", onMouseUp);
      canvas.removeEventListener("mousemove", onMouseMove);
      if (canvas.parentNode) {
        canvas.parentNode.removeChild(canvas);
      }
    };
  }, []);

  // ---- Render ---------------------------------------------------------------

  return createElement("div", {
    ref: containerCallback,
    style: { width: `${width}px`, height: `${height}px` },
  });
}
