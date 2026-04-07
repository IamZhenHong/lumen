import { useEffect, useState } from "react";
import { X, ExternalLink, Sparkles } from "lucide-react";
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
  const selectedNodeType = useGraphStore((s) => s.selectedNodeType);
  const setSelectedNode = useGraphStore((s) => s.setSelectedNode);
  const allCaptures = useGraphStore((s) => s.allCaptures);
  const allConcepts = useGraphStore((s) => s.allConcepts);
  const allConnections = useGraphStore((s) => s.allConnections);
  const navigate = useNavigate();

  const [detail, setDetail] = useState<CaptureDetail | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!selectedNodeId || selectedNodeType !== "capture") {
      setDetail(null);
      return;
    }
    setLoading(true);
    getCapture(selectedNodeId)
      .then((data: any) => setDetail(data))
      .catch(() => setDetail(null))
      .finally(() => setLoading(false));
  }, [selectedNodeId, selectedNodeType]);

  if (!selectedNodeId) return null;

  const graphCapture = allCaptures.get(selectedNodeId);

  const relatedConcepts = Array.from(allConcepts.values()).filter((c) =>
    c.parent_capture_ids.includes(selectedNodeId)
  );

  const relatedConnections = allConnections.filter(
    (c) => c.source_id === selectedNodeId || c.target_id === selectedNodeId
  );

  // For concept nodes, show a simpler panel
  if (selectedNodeType === "concept") {
    const concept = allConcepts.get(selectedNodeId);
    return (
      <div className="h-full bg-[#0D0C0A]/95 backdrop-blur-xl border-l border-[#252018] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-[#252018]">
          <span className="text-xs text-[#A09080] font-sans uppercase tracking-widest">Concept</span>
          <button
            onClick={() => setSelectedNode(null, null)}
            className="p-1.5 rounded-lg text-[#605850] hover:text-[#EDE8E0] transition-colors
                       hover:bg-[#1A1610]"
          >
            <X size={16} />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <h2 className="font-serif text-xl text-[#EDE8E0] leading-snug">
            {concept?.name || "Unknown Concept"}
          </h2>
          {concept && (
            <div className="text-xs text-[#A09080]">
              Appears in {concept.occurrence_count} capture{concept.occurrence_count !== 1 ? "s" : ""}
              {concept.is_frontier && (
                <span className="ml-2 px-1.5 py-0.5 rounded bg-[#C9A84C]/10 text-[#C9A84C] border border-[#C9A84C]/20">
                  frontier
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full bg-[#0D0C0A]/95 backdrop-blur-xl border-l border-[#252018] overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between p-5 border-b border-[#252018]">
        <span className="text-xs text-[#A09080] font-sans uppercase tracking-widest">
          {graphCapture?.category || detail?.category || "Capture"}
        </span>
        <button
          onClick={() => setSelectedNode(null, null)}
          className="p-1.5 rounded-lg text-[#605850] hover:text-[#EDE8E0] transition-colors
                     hover:bg-[#1A1610]"
        >
          <X size={16} />
        </button>
      </div>

      {/* Content */}
      <div className="p-5 space-y-5">
        {loading ? (
          <div className="flex items-center gap-2 text-[#A09080] text-sm py-8 justify-center">
            <Sparkles size={14} className="animate-pulse-amber" />
            <span className="font-serif">Loading...</span>
          </div>
        ) : detail ? (
          <>
            <h2 className="font-serif text-xl text-[#EDE8E0] leading-snug">
              {detail.title || "Untitled"}
            </h2>

            <p className="text-sm text-[#A09080] leading-relaxed">
              {detail.processed_content}
            </p>

            {/* Concepts */}
            {relatedConcepts.length > 0 && (
              <div className="space-y-2">
                <span className="text-[10px] text-[#605850] font-sans uppercase tracking-widest">
                  Concepts
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {relatedConcepts.map((c) => (
                    <span
                      key={c.id}
                      className={`text-xs px-2.5 py-1 rounded-full transition-colors cursor-pointer
                        ${c.is_frontier
                          ? "bg-[#C9A84C]/10 text-[#C9A84C] border border-[#C9A84C]/20 hover:bg-[#C9A84C]/20"
                          : "bg-[#1A1610] text-[#A09080] border border-[#252018] hover:border-[#605850]"
                        }`}
                      onClick={() => setSelectedNode(c.id, "concept")}
                    >
                      {c.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Connections */}
            {relatedConnections.length > 0 && (
              <div className="space-y-2">
                <span className="text-[10px] text-[#605850] font-sans uppercase tracking-widest">
                  Connections
                </span>
                <div className="space-y-2">
                  {relatedConnections.map((conn) => (
                    <div
                      key={conn.id}
                      className="p-3 rounded-lg bg-[#1A1610]/50 border border-[#252018]
                                 hover:border-[#7A6530] transition-colors"
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#7A6530]/20 text-[#7A6530] uppercase">
                          {conn.connection_type}
                        </span>
                        <span className="text-[10px] text-[#605850]">
                          {Math.round(conn.strength * 100)}% strength
                        </span>
                      </div>
                      <p className="text-xs text-[#A09080] leading-relaxed">
                        {conn.reasoning}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="pt-3 border-t border-[#252018]">
              <button
                onClick={() => navigate("/feed")}
                className="flex items-center gap-2 text-xs text-[#605850] hover:text-[#C9A84C] transition-colors"
              >
                <ExternalLink size={12} />
                Show in feed
              </button>
            </div>
          </>
        ) : (
          <div className="text-[#605850] text-sm text-center py-8">
            Could not load capture details.
          </div>
        )}
      </div>
    </div>
  );
}
