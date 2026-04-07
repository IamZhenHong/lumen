import { useMemo } from "react";
import * as THREE from "three";
import { useGraphStore } from "@/stores/graphStore";

const COLOR_CONCEPT_EDGE = new THREE.Color("#252018");
const COLOR_ANALOGICAL = new THREE.Color("#B8963E");
const COLOR_TEMP = new THREE.Color();

const ANALOGICAL_TYPES = new Set(["instances_of", "parallel"]);

export function ConceptEdges() {
  const allConceptEdges = useGraphStore((s) => s.allConceptEdges);
  const allConcepts = useGraphStore((s) => s.allConcepts);
  const cameraZoom = useGraphStore((s) => s.cameraZoom);

  const visible = cameraZoom < 30;

  const { positions, colors } = useMemo(() => {
    if (!visible) return { positions: new Float32Array(0), colors: new Float32Array(0) };

    const posArray: number[] = [];
    const colorArray: number[] = [];

    for (const edge of allConceptEdges) {
      const src = allConcepts.get(edge.source_concept_id);
      const tgt = allConcepts.get(edge.target_concept_id);
      if (!src || !tgt) continue;

      posArray.push(src.position[0], src.position[1], 0);
      posArray.push(tgt.position[0], tgt.position[1], 0);

      const isAnalogical = edge.edge_types.some((t) => ANALOGICAL_TYPES.has(t));
      COLOR_TEMP.copy(isAnalogical ? COLOR_ANALOGICAL : COLOR_CONCEPT_EDGE);

      colorArray.push(COLOR_TEMP.r, COLOR_TEMP.g, COLOR_TEMP.b);
      colorArray.push(COLOR_TEMP.r, COLOR_TEMP.g, COLOR_TEMP.b);
    }

    return {
      positions: new Float32Array(posArray),
      colors: new Float32Array(colorArray),
    };
  }, [allConceptEdges, allConcepts, visible]);

  if (!visible || positions.length === 0) return null;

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
      <lineBasicMaterial vertexColors transparent opacity={0.3} />
    </lineSegments>
  );
}
