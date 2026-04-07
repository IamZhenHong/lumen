import { useEffect, useState } from "react";
import { X, ExternalLink } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useGraphStore } from "@/stores/graphStore";
import { getCapture } from "@/lib/api";

interface CaptureDetail {
  id: string;
  title: string | null;
  processed_content: string | null;
  category: string | null;
  type: string | null;
  created_at: string;
}

export function GraphDetailPanel() {
  const selectedNodeId = useGraphStore((s) => s.selectedNodeId);
  const setSelectedNode = useGraphStore((s) => s.setSelectedNode);
  const allCaptures = useGraphStore((s) => s.allCaptures);
  const allConcepts = useGraphStore((s) => s.allConcepts);
  const allConnections = useGraphStore((s) => s.allConnections);
  const navigate = useNavigate();

  const [detail, setDetail] = useState<CaptureDetail | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!selectedNodeId) {
      setDetail(null);
      return;
    }
    setLoading(true);
    getCapture(selectedNodeId)
      .then((data: any) => setDetail(data))
      .catch(() => setDetail(null))
      .finally(() => setLoading(false));
  }, [selectedNodeId]);

  if (!selectedNodeId) return null;

  const graphCapture = allCaptures.get(selectedNodeId);

  const relatedConcepts = Array.from(allConcepts.values()).filter((c) =>
    c.parent_capture_ids.includes(selectedNodeId)
  );

  const relatedConnections = allConnections.filter(
    (c) => c.source_id === selectedNodeId || c.target_id === selectedNodeId
  );

  return (
    <div className="absolute top-0 right-0 bottom-0 w-[320px] bg-lumen-secondary border-l border-border
                    z-20 animate-slide-in-right overflow-y-auto">
      <div className="flex items-center justify-between p-4 border-b border-border">
        <span className="text-sm text-lumen-muted font-sans uppercase tracking-wide">
          {graphCapture?.category || "Capture"}
        </span>
        <button
          onClick={() => setSelectedNode(null, null)}
          className="text-lumen-muted hover:text-lumen-primary transition-colors"
        >
          <X size={18} />
        </button>
      </div>

      <div className="p-4 space-y-4">
        {loading ? (
          <div className="text-lumen-muted text-sm animate-pulse-amber">Loading...</div>
        ) : detail ? (
          <>
            <h2 className="font-serif text-lg text-lumen-primary leading-snug">
              {detail.title || "Untitled"}
            </h2>

            <p className="text-sm text-lumen-secondary leading-relaxed line-clamp-[12]">
              {detail.processed_content}
            </p>

            {relatedConcepts.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-xs text-lumen-muted uppercase tracking-wide">Concepts</span>
                <div className="flex flex-wrap gap-1.5">
                  {relatedConcepts.map((c) => (
                    <span
                      key={c.id}
                      className={`text-xs px-2 py-0.5 rounded border ${
                        c.is_frontier
                          ? "border-amber-dim text-amber"
                          : "border-border text-lumen-muted"
                      }`}
                    >
                      {c.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {relatedConnections.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-xs text-lumen-muted uppercase tracking-wide">Connections</span>
                <div className="space-y-2">
                  {relatedConnections.map((conn) => (
                    <div key={conn.id} className="text-xs text-lumen-secondary border-l-2 border-amber-dim pl-2">
                      <span className="text-lumen-muted">{conn.connection_type}</span>
                      {" — "}
                      {conn.reasoning}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-border">
              <button
                onClick={() => navigate("/feed")}
                className="flex items-center gap-1.5 text-xs text-lumen-muted hover:text-amber transition-colors"
              >
                <ExternalLink size={12} />
                Show in feed
              </button>
            </div>
          </>
        ) : (
          <div className="text-lumen-muted text-sm">Could not load capture details.</div>
        )}
      </div>
    </div>
  );
}
