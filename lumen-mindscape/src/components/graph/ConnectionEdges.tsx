import { useMemo } from "react";
import * as THREE from "three";
import { useGraphStore } from "@/stores/graphStore";

const COLOR_WEAK = new THREE.Color("#252018");
const COLOR_STRONG = new THREE.Color("#7A6530");
const COLOR_ANALOGICAL = new THREE.Color("#B8963E");
const COLOR_TEMP = new THREE.Color();

const ANALOGICAL_TYPES = new Set(["instances_of", "parallel"]);

export function ConnectionEdges() {
  const allConnections = useGraphStore((s) => s.allConnections);
  const allCaptures = useGraphStore((s) => s.allCaptures);
  const landmarks = useGraphStore((s) => s.landmarks);
  const landmarkEdges = useGraphStore((s) => s.landmarkEdges);
  const filters = useGraphStore((s) => s.filters);

  const positionMap = useMemo(() => {
    const map = new Map<string, [number, number]>();
    for (const lm of landmarks) map.set(lm.id, lm.position);
    for (const [id, cap] of allCaptures) map.set(id, cap.position);
    return map;
  }, [landmarks, allCaptures]);

  const edges = useMemo(() => {
    const edgeMap = new Map<string, { source_id: string; target_id: string; connection_type: string; strength: number }>();

    for (const le of landmarkEdges) {
      const key = `${le.source_id}-${le.target_id}`;
      edgeMap.set(key, le);
    }
    for (const conn of allConnections) {
      const key = `${conn.source_id}-${conn.target_id}`;
      edgeMap.set(key, conn);
    }

    let result = Array.from(edgeMap.values());

    if (filters.connectionTypes.length > 0) {
      result = result.filter((e) => filters.connectionTypes.includes(e.connection_type));
    }

    return result;
  }, [landmarkEdges, allConnections, filters.connectionTypes]);

  const { positions, colors } = useMemo(() => {
    const posArray: number[] = [];
    const colorArray: number[] = [];

    for (const edge of edges) {
      const srcPos = positionMap.get(edge.source_id);
      const tgtPos = positionMap.get(edge.target_id);
      if (!srcPos || !tgtPos) continue;

      posArray.push(srcPos[0], srcPos[1], 0);
      posArray.push(tgtPos[0], tgtPos[1], 0);

      if (ANALOGICAL_TYPES.has(edge.connection_type)) {
        COLOR_TEMP.copy(COLOR_ANALOGICAL);
      } else {
        COLOR_TEMP.copy(COLOR_WEAK).lerp(COLOR_STRONG, edge.strength);
      }

      colorArray.push(COLOR_TEMP.r, COLOR_TEMP.g, COLOR_TEMP.b);
      colorArray.push(COLOR_TEMP.r, COLOR_TEMP.g, COLOR_TEMP.b);
    }

    return {
      positions: new Float32Array(posArray),
      colors: new Float32Array(colorArray),
    };
  }, [edges, positionMap]);

  if (positions.length === 0) return null;

  return (
    <lineSegments>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={positions.length / 3}
          array={positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-color"
          count={colors.length / 3}
          array={colors}
          itemSize={3}
        />
      </bufferGeometry>
      <lineBasicMaterial vertexColors transparent opacity={0.6} />
    </lineSegments>
  );
}
