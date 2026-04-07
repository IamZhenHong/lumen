import { useCallback, useRef } from "react";
import { useThree, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGraphStore } from "@/stores/graphStore";
import { fetchNeighborhood } from "@/lib/api";

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

export function GraphInteraction() {
  const { camera, gl, scene } = useThree();
  const setSelectedNode = useGraphStore((s) => s.setSelectedNode);
  const setHoveredNode = useGraphStore((s) => s.setHoveredNode);
  const mergeNeighborhood = useGraphStore((s) => s.mergeNeighborhood);
  const allCaptures = useGraphStore((s) => s.allCaptures);
  const landmarks = useGraphStore((s) => s.landmarks);

  const lastClickTime = useRef(0);
  const targetPosition = useRef<THREE.Vector3 | null>(null);
  const isAnimating = useRef(false);
  const listenersAttached = useRef(false);

  const getCaptureAtPoint = useCallback(
    (event: PointerEvent | MouseEvent): { id: string; position: [number, number] } | null => {
      const rect = gl.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);

      const intersects = raycaster.intersectObjects(scene.children, true);
      for (const hit of intersects) {
        if (hit.object instanceof THREE.InstancedMesh && hit.instanceId !== undefined) {
          const mesh = hit.object;
          const matrix = new THREE.Matrix4();
          mesh.getMatrixAt(hit.instanceId, matrix);
          const pos = new THREE.Vector3();
          pos.setFromMatrixPosition(matrix);

          const threshold = 0.5;
          for (const lm of landmarks) {
            if (Math.abs(lm.position[0] - pos.x) < threshold &&
                Math.abs(lm.position[1] - pos.y) < threshold) {
              return { id: lm.id, position: lm.position };
            }
          }
          for (const [, cap] of allCaptures) {
            if (Math.abs(cap.position[0] - pos.x) < threshold &&
                Math.abs(cap.position[1] - pos.y) < threshold) {
              return { id: cap.id, position: cap.position };
            }
          }
        }
      }
      return null;
    },
    [camera, gl, scene, landmarks, allCaptures]
  );

  // Attach event listeners once
  useFrame(() => {
    if (listenersAttached.current) return;
    listenersAttached.current = true;

    const el = gl.domElement;

    el.addEventListener("pointermove", (event: PointerEvent) => {
      const hit = getCaptureAtPoint(event);
      if (hit) {
        setHoveredNode(hit.id, "capture");
        el.style.cursor = "pointer";
      } else {
        setHoveredNode(null, null);
        el.style.cursor = "grab";
      }
    });

    el.addEventListener("click", async (event: MouseEvent) => {
      const now = Date.now();
      const isDoubleClick = now - lastClickTime.current < 300;
      lastClickTime.current = now;

      const hit = getCaptureAtPoint(event);
      if (!hit) {
        setSelectedNode(null, null);
        return;
      }

      if (isDoubleClick) {
        targetPosition.current = new THREE.Vector3(hit.position[0], hit.position[1], 15);
        isAnimating.current = true;
      } else {
        setSelectedNode(hit.id, "capture");
        try {
          const data = await fetchNeighborhood(hit.id, "capture", 1);
          mergeNeighborhood(hit.id, data);
        } catch (err) {
          console.error("Failed to load neighborhood:", err);
        }
      }
    });
  });

  // Smooth camera animation for double-click
  useFrame(() => {
    if (!isAnimating.current || !targetPosition.current) return;

    camera.position.lerp(targetPosition.current, 0.08);
    const dist = camera.position.distanceTo(targetPosition.current);
    if (dist < 0.1) {
      camera.position.copy(targetPosition.current);
      isAnimating.current = false;
      targetPosition.current = null;
    }
  });

  return null;
}
