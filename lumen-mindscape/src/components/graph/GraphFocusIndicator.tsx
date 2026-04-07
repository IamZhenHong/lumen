import { Eye, EyeOff } from "lucide-react";
import { useGraphStore } from "@/stores/graphStore";

export function GraphFocusIndicator() {
  const focusHighlight = useGraphStore((s) => s.focusHighlight);
  const focusNodeIds = useGraphStore((s) => s.focusNodeIds);
  const toggleFocusHighlight = useGraphStore((s) => s.toggleFocusHighlight);

  if (focusNodeIds.size === 0) return null;

  return (
    <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
      <button
        onClick={toggleFocusHighlight}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-lumen-secondary/80
                   backdrop-blur border border-border text-sm transition-colors"
      >
        {focusHighlight ? (
          <>
            <Eye size={14} className="text-amber" />
            <span className="text-lumen-secondary">Focus active</span>
          </>
        ) : (
          <>
            <EyeOff size={14} className="text-lumen-muted" />
            <span className="text-lumen-muted">Show all</span>
          </>
        )}
      </button>
    </div>
  );
}
