import { useMemo } from "react";
import { Html } from "@react-three/drei";
import { useGraphStore } from "@/stores/graphStore";

export function NodeLabels() {
  const allCaptures = useGraphStore((s) => s.allCaptures);
  const landmarks = useGraphStore((s) => s.landmarks);
  const bridges = useGraphStore((s) => s.bridges);
  const cameraZoom = useGraphStore((s) => s.cameraZoom);
  const hoveredNodeId = useGraphStore((s) => s.hoveredNodeId);

  const labelsToShow = useMemo(() => {
    const labels: { id: string; title: string; position: [number, number]; type: "capture" | "bridge" }[] = [];

    if (cameraZoom < 30) {
      for (const [, cap] of allCaptures) {
        if (cap.title) {
          labels.push({ id: cap.id, title: cap.title, position: cap.position, type: "capture" });
        }
      }
    } else if (cameraZoom < 50) {
      for (const lm of landmarks) {
        if (lm.title) {
          labels.push({ id: lm.id, title: lm.title, position: lm.position, type: "capture" });
        }
      }
    }

    for (const bridge of bridges) {
      labels.push({ id: bridge.id, title: bridge.name, position: bridge.position, type: "bridge" });
    }

    return labels;
  }, [allCaptures, landmarks, bridges, cameraZoom]);

  return (
    <group>
      {labelsToShow.map((label) => (
        <Html
          key={label.id}
          position={[label.position[0], label.position[1], 0.3]}
          center
          distanceFactor={15}
          style={{ pointerEvents: "none" }}
        >
          <div
            className={`
              text-xs whitespace-nowrap max-w-[120px] truncate px-1.5 py-0.5 rounded
              ${label.type === "bridge"
                ? "text-[#D4B85A] font-serif font-medium"
                : "text-lumen-secondary font-sans"
              }
              ${hoveredNodeId === label.id ? "opacity-100 bg-[#1A1610]/80" : "opacity-70"}
            `}
          >
            {label.title}
          </div>
        </Html>
      ))}
    </group>
  );
}
