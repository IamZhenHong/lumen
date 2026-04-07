import { useRef, useMemo, useEffect } from "react";
import * as THREE from "three";
import { useGraphStore } from "@/stores/graphStore";

const COLOR_CONCEPT_BASE = new THREE.Color("#A09080");
const COLOR_RECENT = new THREE.Color("#C9A84C");
const COLOR_FRONTIER_EMISSIVE = new THREE.Color("#C9A84C");
const COLOR_DIM = new THREE.Color("#0D0C0A");
const COLOR_TEMP = new THREE.Color();

const MAX_INSTANCES = 5000;

export function ConceptNodes() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const allConcepts = useGraphStore((s) => s.allConcepts);
  const cameraZoom = useGraphStore((s) => s.cameraZoom);
  const focusHighlight = useGraphStore((s) => s.focusHighlight);
  const focusNodeIds = useGraphStore((s) => s.focusNodeIds);

  const concepts = useMemo(() => Array.from(allConcepts.values()), [allConcepts]);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const visible = cameraZoom < 50;

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh || !visible) {
      if (mesh) mesh.count = 0;
      return;
    }

    for (let i = 0; i < concepts.length && i < MAX_INSTANCES; i++) {
      const concept = concepts[i];

      dummy.position.set(concept.position[0], concept.position[1], 0);
      dummy.scale.setScalar(concept.is_frontier ? 1.3 : 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      COLOR_TEMP.copy(COLOR_CONCEPT_BASE);
      if (concept.is_frontier) {
        COLOR_TEMP.lerp(COLOR_RECENT, 0.6);
      }

      if (focusHighlight && focusNodeIds.size > 0) {
        const conceptInFocus = concept.parent_capture_ids.some((id) =>
          focusNodeIds.has(id)
        );
        if (!conceptInFocus) {
          COLOR_TEMP.lerp(COLOR_DIM, 0.6);
        }
      }

      mesh.setColorAt(i, COLOR_TEMP);
    }

    mesh.count = Math.min(concepts.length, MAX_INSTANCES);
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    const hasFrontier = concepts.some((c) => c.is_frontier);
    const mat = mesh.material as THREE.MeshStandardMaterial;
    mat.emissiveIntensity = hasFrontier ? 0.3 : 0;
  }, [concepts, dummy, visible, focusHighlight, focusNodeIds]);

  if (!visible) return null;

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, MAX_INSTANCES]}>
      <sphereGeometry args={[0.05, 12, 12]} />
      <meshStandardMaterial
        vertexColors
        transparent
        opacity={0.85}
        roughness={0.8}
        emissive={COLOR_FRONTIER_EMISSIVE}
        emissiveIntensity={0}
      />
    </instancedMesh>
  );
}
