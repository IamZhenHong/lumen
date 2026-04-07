import { useNavigate } from "react-router-dom";
import { Network } from "lucide-react";

interface ConnectionCardProps {
  id?: string;
  sourceCapture: { title?: string; processed_content?: string };
  targetCapture: { title?: string; processed_content?: string };
  reasoning: string;
  timestamp: string;
  connectionType?: string;
  strength?: number;
  committed?: boolean;
  onCommit?: () => void;
  onDismiss?: () => void;
}

const ConnectionCard = ({ id, sourceCapture, targetCapture, reasoning, timestamp, connectionType, strength, committed, onCommit, onDismiss }: ConnectionCardProps) => {
  const navigate = useNavigate();

  return (
  <div className={`bg-card border-l-[3px] rounded-lg p-3.5 border-[0.5px] border-border ${
    committed ? "border-l-lumen-amber/40" : "border-l-lumen-amber"
  }`}>
    <div className="flex items-center justify-between mb-3">
      <div className="flex items-center gap-1.5">
        <span className={`w-[5px] h-[5px] rounded-full ${committed ? "bg-lumen-amber/40" : "bg-lumen-amber"}`} />
        <span className={`text-[11px] ${committed ? "text-lumen-text-muted" : "text-lumen-amber"}`}>
          {committed ? "Connection committed" : "Connection found"}
        </span>
        {connectionType && (
          <span className="text-[10px] font-mono bg-muted text-lumen-text-muted px-1.5 py-0.5 rounded-full ml-1">
            {connectionType}
          </span>
        )}
      </div>
      <div className="flex items-center gap-2">
        {strength !== undefined && (
          <span className="text-[10px] text-lumen-text-muted">{Math.round(strength * 100)}%</span>
        )}
        <span className="text-[11px] text-lumen-text-muted">{timestamp}</span>
      </div>
    </div>

    <p className="text-[13px] font-serif text-lumen-text-primary">{sourceCapture.title || "New capture"}</p>

    <div className="flex items-center justify-center my-2">
      <div className="flex-1 h-[0.5px] bg-border" />
      <span className="px-2 text-[12px] text-lumen-text-muted">&darr;</span>
      <div className="flex-1 h-[0.5px] bg-border" />
    </div>

    <p className="text-[13px] font-serif text-lumen-text-secondary">{targetCapture.title || "Connected capture"}</p>

    <p className="text-[12px] font-serif italic text-lumen-text-secondary mt-3 leading-relaxed">{reasoning}</p>

    {!committed && (
      <div className="flex items-center gap-3 mt-3">
        <button onClick={onCommit} className="bg-primary text-primary-foreground text-[12px] font-medium px-3 py-1.5 rounded-md hover:opacity-90 transition-opacity">
          Commit
        </button>
        <button onClick={onDismiss} className="text-[12px] text-lumen-text-muted hover:text-lumen-text-secondary transition-colors">
          Dismiss
        </button>
      </div>
    )}

    {id && (
      <button
        onClick={() => navigate(`/graph?focus=${id}`)}
        className="text-xs text-lumen-text-muted hover:text-lumen-amber transition-colors flex items-center gap-1 mt-3"
        title="View in graph"
      >
        <Network size={12} />
        View in graph
      </button>
    )}
  </div>
  );
};

export default ConnectionCard;
