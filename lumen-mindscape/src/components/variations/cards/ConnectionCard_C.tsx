// Type 2 Variation C — "Minimal"
// Only titles + reasoning. No excerpts. Maximum clarity.
// For users who trust the system and want to decide fast.

interface Props {
  newCapture: string;
  connectedCapture: string;
  connectedTimestamp: string;
  reasoning: string;
  timestamp: string;
  onCommit?: () => void;
  onDismiss?: () => void;
}

const ConnectionCard_C = ({ newCapture, connectedCapture, connectedTimestamp, reasoning, timestamp, onCommit, onDismiss }: Props) => (
  <div className="bg-[hsl(var(--card))] border-l-[3px] border-l-[hsl(var(--amber))] rounded-lg p-3 border-[0.5px] border-[hsl(var(--border))]">
    <div className="flex items-center justify-between mb-2">
      <span className="text-[11px] font-sans text-[hsl(var(--amber))]">Connection</span>
      <span className="text-[11px] font-sans text-[hsl(var(--text-muted))]">{timestamp}</span>
    </div>

    <div className="flex items-center gap-2 mb-2">
      <p className="text-[13px] font-serif text-[hsl(var(--text-primary))] line-clamp-1 flex-1">{newCapture}</p>
      <span className="text-[11px] font-sans text-[hsl(var(--text-muted))] shrink-0">+</span>
      <p className="text-[13px] font-serif text-[hsl(var(--text-secondary))] line-clamp-1 flex-1">{connectedCapture}</p>
    </div>

    <p className="text-[12px] font-serif italic text-[hsl(var(--text-secondary))] leading-relaxed line-clamp-2">{reasoning}</p>

    <div className="flex items-center gap-3 mt-2.5">
      <button onClick={onCommit} className="bg-[hsl(var(--amber))] text-[hsl(var(--primary-foreground))] text-[11px] font-sans font-medium px-2.5 py-1 rounded-md hover:opacity-90 transition-opacity">
        Commit
      </button>
      <button onClick={onDismiss} className="text-[11px] font-sans text-[hsl(var(--text-muted))] hover:text-[hsl(var(--text-secondary))] transition-colors">
        Dismiss
      </button>
    </div>
  </div>
);

export default ConnectionCard_C;
