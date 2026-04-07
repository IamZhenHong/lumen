import { useState } from "react";
import { MessageCircle, Pin, Trash2, ChevronDown, ChevronUp } from "lucide-react";

interface CaptureCardProps {
  id?: string;
  title: string;
  type: string;
  source: "TEXT" | "URL";
  timestamp: string;
  content?: string;
  rawContent?: string;
  concepts?: string[];
  domain?: string;
  isProcessing?: boolean;
  onDelete?: () => void;
}

const CaptureCard = ({ title, type, source, timestamp, content, rawContent, concepts = [], domain, isProcessing, onDelete }: CaptureCardProps) => {
  const [hovered, setHovered] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const isUrl = source === "URL";

  const displayContent = content || rawContent;
  const hasExpandable = !!rawContent && rawContent !== content;

  return (
    <div
      className={`bg-card rounded-lg p-3.5 transition-colors duration-200 ${
        isUrl ? "border-l-[1px] border-l-lumen-amber-dim" : ""
      } ${isProcessing ? "animate-pulse-amber border border-lumen-amber-dim" : "border-[0.5px] border-border"}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          <TypeBadge label={type} />
          <TypeBadge label={source} />
        </div>
        <span className="text-[11px] text-lumen-text-muted">{timestamp}</span>
      </div>

      <h3 className="font-serif text-sm font-medium text-lumen-text-primary leading-snug">
        {title}
      </h3>

      {/* Processed content (summary) — always visible */}
      {content && (
        <p className="text-[12px] text-lumen-text-secondary mt-1.5 leading-relaxed line-clamp-3">
          {content}
        </p>
      )}

      {/* Expanded: full original input */}
      {expanded && rawContent && rawContent !== content && (
        <div className="mt-2 border-l-[1px] border-lumen-amber-dim pl-2.5">
          <span className="text-[10px] text-lumen-text-muted uppercase tracking-wider">Original input</span>
          <p className="text-[11px] text-lumen-text-muted leading-relaxed mt-0.5 whitespace-pre-wrap">
            {rawContent}
          </p>
        </div>
      )}

      {domain && <p className="text-[11px] text-lumen-text-muted mt-1.5">{domain}</p>}

      {concepts.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {concepts.slice(0, 5).map((c) => (
            <span key={c} className="text-[10px] font-mono bg-muted text-lumen-text-muted px-1.5 py-0.5 rounded-full">
              {c}
            </span>
          ))}
        </div>
      )}

      {/* Action row */}
      <div className={`flex items-center gap-3 mt-2.5 ${hovered || expanded ? "opacity-100" : "opacity-0"} transition-opacity`}>
        {hasExpandable && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-1 text-[11px] text-lumen-text-muted hover:text-lumen-text-secondary transition-colors"
          >
            {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            {expanded ? "Hide original" : "Show original"}
          </button>
        )}
        <div className="flex-1" />
        <button className="text-lumen-text-muted hover:text-lumen-text-secondary transition-colors"><Pin size={13} /></button>
        <button className="text-lumen-text-muted hover:text-lumen-text-secondary transition-colors"><MessageCircle size={13} /></button>
        {onDelete && (
          <button onClick={onDelete} className="text-lumen-text-muted hover:text-destructive transition-colors"><Trash2 size={13} /></button>
        )}
      </div>
    </div>
  );
};

const TypeBadge = ({ label }: { label: string }) => (
  <span className="text-[10px] font-mono bg-muted text-lumen-amber-text px-1.5 py-0.5 rounded-full">
    {label}
  </span>
);

export default CaptureCard;
