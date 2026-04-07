import { useRef, useMemo, useEffect } from "react";
import * as THREE from "three";
import { useGraphStore } from "@/stores/graphStore";

const COLOR_CAPTURE_BASE = new THREE.Color("#EDE8E0");
const COLOR_RECENT = new THREE.Color("#C9A84C");
const COLOR_DORMANT = new THREE.Color("#605850");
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
  const filters = useGraphStore((s) => s.filters);

  const captures = useMemo(() => {
    const map = new Map<string, { id: string; position: [number, number]; recency_score: number; access_count: number }>();
    for (const lm of landmarks) {
      map.set(lm.id, {
        id: lm.id,
        position: lm.position,
        recency_score: lm.recency_score,
        access_count: lm.access_count,
      });
    }
    for (const [, cap] of allCaptures) {
      map.set(cap.id, {
        id: cap.id,
        position: cap.position,
        recency_score: cap.recency_score,
        access_count: cap.access_count,
      });
    }
    return Array.from(map.values());
  }, [landmarks, allCaptures]);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    for (let i = 0; i < captures.length && i < MAX_INSTANCES; i++) {
      const cap = captures[i];

      dummy.position.set(cap.position[0], cap.position[1], 0);
      const scale = 1 + Math.log1p(cap.access_count) * 0.3;
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      COLOR_TEMP.copy(COLOR_DORMANT).lerp(COLOR_RECENT, cap.recency_score);

      if (focusHighlight && focusNodeIds.size > 0 && !focusNodeIds.has(cap.id)) {
        COLOR_TEMP.lerp(COLOR_DIM, 0.6);
      }

      mesh.setColorAt(i, COLOR_TEMP);
    }

    mesh.count = Math.min(captures.length, MAX_INSTANCES);
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [captures, dummy, focusHighlight, focusNodeIds, selectedNodeId, filters]);

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, MAX_INSTANCES]}>
      <sphereGeometry args={[0.15, 16, 16]} />
      <meshStandardMaterial
        vertexColors
        transparent
        opacity={0.9}
        roughness={0.7}
        metalness={0.1}
      />
    </instancedMesh>
  );
}
