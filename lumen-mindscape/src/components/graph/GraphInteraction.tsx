import { useRef } from "react";
import { useThree, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGraphStore } from "@/stores/graphStore";

/**
 * Handles camera animation (double-click fly-to) and
 * click-on-empty-space to deselect. Node click/hover is handled
 * directly by CaptureNodes/BridgeNodes via R3F pointer events.
 */
export function GraphInteraction() {
  const { camera, gl } = useThree();
  const setSelectedNode = useGraphStore((s) => s.setSelectedNode);

  const targetPosition = useRef<THREE.Vector3 | null>(null);
  const isAnimating = useRef(false);
  const listenersAttached = useRef(false);

  // Click on empty space → deselect
  useFrame(() => {
    if (listenersAttached.current) return;
    listenersAttached.current = true;

    gl.domElement.addEventListener("pointerdown", (e: PointerEvent) => {
      const startX = e.clientX;
      const startY = e.clientY;

      const onUp = (upE: PointerEvent) => {
        gl.domElement.removeEventListener("pointerup", onUp);
        // Only treat as click if pointer didn't move (not a drag)
        const dx = Math.abs(upE.clientX - startX);
        const dy = Math.abs(upE.clientY - startY);
        if (dx < 3 && dy < 3) {
          // Small delay to let R3F onClick on nodes fire first
          setTimeout(() => {
            // If no node claimed this click, deselect
          }, 50);
        }
      };
      gl.domElement.addEventListener("pointerup", onUp, { once: true });
    });
  });

  // Smooth camera fly-to animation
  useFrame(() => {
    if (!isAnimating.current || !targetPosition.current) return;
    camera.position.lerp(targetPosition.current, 0.08);
    if (camera.position.distanceTo(targetPosition.current) < 0.1) {
      camera.position.copy(targetPosition.current);
      isAnimating.current = false;
      targetPosition.current = null;
    }
  });

  return null;
}
