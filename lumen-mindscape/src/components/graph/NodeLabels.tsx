import { useMemo } from "react";
import { Html } from "@react-three/drei";
import { useGraphStore } from "@/stores/graphStore";

export function NodeLabels() {
  const allCaptures = useGraphStore((s) => s.allCaptures);
  const landmarks = useGraphStore((s) => s.landmarks);
  const bridges = useGraphStore((s) => s.bridges);
  const cameraZoom = useGraphStore((s) => s.cameraZoom);
  const hoveredNodeId = useGraphStore((s) => s.hoveredNodeId);
  const selectedNodeId = useGraphStore((s) => s.selectedNodeId);

  const labelsToShow = useMemo(() => {
    const labels: { id: string; title: string; position: [number, number]; type: "capture" | "bridge" }[] = [];

    if (cameraZoom < 30) {
      // Near zoom: show all loaded captures
      for (const [, cap] of allCaptures) {
        if (cap.title) {
          labels.push({ id: cap.id, title: cap.title, position: cap.position, type: "capture" });
        }
      }
    } else {
      // All zoom levels: always show landmarks
      for (const lm of landmarks) {
        if (lm.title) {
          labels.push({ id: lm.id, title: lm.title, position: lm.position, type: "capture" });
        }
      }
    }

    // Always show bridge labels
    for (const bridge of bridges) {
      labels.push({ id: bridge.id, title: bridge.name, position: bridge.position, type: "bridge" });
    }

    return labels;
  }, [allCaptures, landmarks, bridges, cameraZoom]);

  return (
    <group>
      {labelsToShow.map((label) => {
        const isHovered = hoveredNodeId === label.id;
        const isSelected = selectedNodeId === label.id;

        return (
          <Html
            key={label.id}
            position={[label.position[0], label.position[1], 1.2]}
            center
            distanceFactor={12}
            style={{ pointerEvents: "none" }}
          >
            <div
              className={`
                whitespace-nowrap max-w-[160px] truncate px-2 py-1 rounded
                transition-all duration-150
                ${label.type === "bridge"
                  ? "text-xs text-[#D4B85A] font-serif font-medium"
                  : "text-sm text-lumen-primary font-serif"
                }
                ${isSelected
                  ? "opacity-100 bg-[#1A1610]/90 border border-[#C9A84C]/30"
                  : isHovered
                    ? "opacity-100 bg-[#1A1610]/80"
                    : "opacity-80 bg-[#0D0C0A]/50"
                }
              `}
            >
              {label.title}
            </div>
          </Html>
        );
      })}
    </group>
  );
}
