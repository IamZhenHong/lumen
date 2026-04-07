import { useRef, useMemo, useEffect } from "react";
import * as THREE from "three";
import { useGraphStore } from "@/stores/graphStore";

const COLOR_BRIDGE = new THREE.Color("#D4B85A");
const COLOR_TEMP = new THREE.Color();
const MAX_INSTANCES = 200;

export function BridgeNodes() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const bridges = useGraphStore((s) => s.bridges);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    for (let i = 0; i < bridges.length && i < MAX_INSTANCES; i++) {
      const bridge = bridges[i];

      dummy.position.set(bridge.position[0], bridge.position[1], 0.1);
      const scale = 1 + bridge.bridge_score * 0.8;
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      COLOR_TEMP.copy(COLOR_BRIDGE);
      const brightness = 0.7 + bridge.bridge_score * 0.3;
      COLOR_TEMP.multiplyScalar(brightness);
      mesh.setColorAt(i, COLOR_TEMP);
    }

    mesh.count = Math.min(bridges.length, MAX_INSTANCES);
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [bridges, dummy]);

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, MAX_INSTANCES]}>
      <sphereGeometry args={[0.08, 14, 14]} />
      <meshStandardMaterial
        vertexColors
        transparent
        opacity={0.95}
        roughness={0.5}
        metalness={0.2}
        emissive={COLOR_BRIDGE}
        emissiveIntensity={0.2}
      />
    </instancedMesh>
  );
}
