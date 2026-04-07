import { useRef, useMemo, useEffect } from "react";
import * as THREE from "three";
import { ThreeEvent } from "@react-three/fiber";
import { useGraphStore } from "@/stores/graphStore";
import { fetchNeighborhood } from "@/lib/api";

const COLOR_RECENT = new THREE.Color("#C9A84C");
const COLOR_DORMANT = new THREE.Color("#605850");
const COLOR_SELECTED = new THREE.Color("#E8D5A0");
const COLOR_DIM = new THREE.Color("#0D0C0A");
const COLOR_TEMP = new THREE.Color();

const MAX_INSTANCES = 2000;

export function CaptureNodes() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const allCaptures = useGraphStore((s) => s.allCaptures);
  const landmarks = useGraphStore((s) => s.landmarks);
  const selectedNodeId = useGraphStore((s) => s.selectedNodeId);
  const focusHighlight = useGraphStore((s) => s.focusHighlight);
  const focusNodeIds = useGraphStore((s) => s.focusNodeIds);
  const setSelectedNode = useGraphStore((s) => s.setSelectedNode);
  const setHoveredNode = useGraphStore((s) => s.setHoveredNode);
  const mergeNeighborhood = useGraphStore((s) => s.mergeNeighborhood);
  const hoveredNodeId = useGraphStore((s) => s.hoveredNodeId);

  // Ordered list so we can map instanceId → capture
  const captures = useMemo(() => {
    const map = new Map<string, { id: string; position: [number, number]; recency_score: number; access_count: number }>();
    for (const lm of landmarks) {
      map.set(lm.id, { id: lm.id, position: lm.position, recency_score: lm.recency_score, access_count: lm.access_count });
    }
    for (const [, cap] of allCaptures) {
      map.set(cap.id, { id: cap.id, position: cap.position, recency_score: cap.recency_score, access_count: cap.access_count });
    }
    return Array.from(map.values());
  }, [landmarks, allCaptures]);

  // Keep a ref so event handlers always see latest
  const capturesRef = useRef(captures);
  capturesRef.current = captures;

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    for (let i = 0; i < captures.length && i < MAX_INSTANCES; i++) {
      const cap = captures[i];
      const isSelected = cap.id === selectedNodeId;
      const isHovered = cap.id === hoveredNodeId;

      dummy.position.set(cap.position[0], cap.position[1], 0);
      // Base scale much larger + engagement bonus + hover/select boost
      let scale = 1.0 + Math.log1p(cap.access_count) * 0.2;
      if (isHovered) scale *= 1.3;
      if (isSelected) scale *= 1.4;
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      // Color
      if (isSelected) {
        COLOR_TEMP.copy(COLOR_SELECTED);
      } else {
        COLOR_TEMP.copy(COLOR_DORMANT).lerp(COLOR_RECENT, cap.recency_score);
      }

      if (isHovered && !isSelected) {
        COLOR_TEMP.lerp(COLOR_RECENT, 0.5);
      }

      if (focusHighlight && focusNodeIds.size > 0 && !focusNodeIds.has(cap.id) && !isSelected && !isHovered) {
        COLOR_TEMP.lerp(COLOR_DIM, 0.5);
      }

      mesh.setColorAt(i, COLOR_TEMP);
    }

    mesh.count = Math.min(captures.length, MAX_INSTANCES);
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [captures, dummy, focusHighlight, focusNodeIds, selectedNodeId, hoveredNodeId]);

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (e.instanceId === undefined) return;
    const cap = capturesRef.current[e.instanceId];
    if (cap) {
      setHoveredNode(cap.id, "capture");
      document.body.style.cursor = "pointer";
    }
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHoveredNode(null, null);
    document.body.style.cursor = "auto";
  };

  const handleClick = async (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.instanceId === undefined) return;
    const cap = capturesRef.current[e.instanceId];
    if (!cap) return;

    setSelectedNode(cap.id, "capture");
    try {
      const data = await fetchNeighborhood(cap.id, "capture", 1);
      mergeNeighborhood(cap.id, data);
    } catch (err) {
      console.error("Failed to load neighborhood:", err);
    }
  };

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, MAX_INSTANCES]}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    >
      <sphereGeometry args={[0.8, 20, 20]} />
      <meshStandardMaterial
        vertexColors
        transparent
        opacity={0.92}
        roughness={0.5}
        metalness={0.15}
      />
    </instancedMesh>
  );
}
