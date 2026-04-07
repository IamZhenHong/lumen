interface AISynthesisCardProps {
  id?: string;
  content: string;
  type: string;
  committed?: boolean;
  onCommit?: () => void;
  onDismiss?: () => void;
}

const AISynthesisCard = ({ content, type, committed, onCommit, onDismiss }: AISynthesisCardProps) => (
  <div
    className={`bg-card rounded-lg p-3.5 ${
      committed
        ? "border-[0.5px] border-border"
        : "border-[0.5px] border-dashed border-lumen-amber-dim opacity-70"
    }`}
  >
    <div className="flex items-center justify-between mb-2">
      <span className="text-[11px] text-lumen-text-muted">AI {type}</span>
      {!committed && (
        <div className="flex items-center gap-3">
          <button onClick={onCommit} className="text-[11px] text-lumen-amber hover:opacity-80 transition-opacity">
            Commit
          </button>
          <button onClick={onDismiss} className="text-[11px] text-lumen-text-muted hover:text-lumen-text-secondary transition-opacity">
            Dismiss
          </button>
        </div>
      )}
    </div>
    <p className="text-[13px] font-serif text-lumen-text-secondary leading-relaxed whitespace-pre-wrap">{content}</p>
  </div>
);

export default AISynthesisCard;
