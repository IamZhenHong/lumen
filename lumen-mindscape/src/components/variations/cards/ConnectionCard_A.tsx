// Type 2 Variation A — "Split"
// Two items clearly separated, reasoning below.
// Amber left border 3px. Commit amber full. Dismiss text-only.

interface Props {
  newCapture: string;
  connectedCapture: string;
  connectedTimestamp: string;
  reasoning: string;
  timestamp: string;
  onCommit?: () => void;
  onDismiss?: () => void;
}

const ConnectionCard_A = ({ newCapture, connectedCapture, connectedTimestamp, reasoning, timestamp, onCommit, onDismiss }: Props) => (
  <div className="bg-[hsl(var(--card))] border-l-[3px] border-l-[hsl(var(--amber))] rounded-lg p-3.5 border-[0.5px] border-[hsl(var(--border))]">
    <div className="flex items-center justify-between mb-3">
      <div className="flex items-center gap-1.5">
        <span className="w-[5px] h-[5px] rounded-full bg-[hsl(var(--amber))]" />
        <span className="text-[11px] font-sans text-[hsl(var(--amber))]">Connection found</span>
      </div>
      <span className="text-[11px] font-sans text-[hsl(var(--text-muted))]">{timestamp}</span>
    </div>

    <p className="text-[13px] font-serif text-[hsl(var(--text-primary))]">{newCapture}</p>

    <div className="flex items-center justify-center my-2.5">
      <div className="flex-1 h-[0.5px] bg-[hsl(var(--border))]" />
      <span className="px-2 text-[12px] text-[hsl(var(--text-muted))]">connects to</span>
      <div className="flex-1 h-[0.5px] bg-[hsl(var(--border))]" />
    </div>

    <p className="text-[13px] font-serif text-[hsl(var(--text-secondary))]">{connectedCapture}</p>
    <span className="text-[11px] font-sans text-[hsl(var(--text-muted))]">{connectedTimestamp}</span>

    <p className="text-[12px] font-serif italic text-[hsl(var(--text-secondary))] mt-3 leading-relaxed">{reasoning}</p>

    <div className="flex items-center gap-3 mt-3">
      <button onClick={onCommit} className="bg-[hsl(var(--amber))] text-[hsl(var(--primary-foreground))] text-[12px] font-sans font-medium px-3 py-1.5 rounded-md hover:opacity-90 transition-opacity">
        Commit
      </button>
      <button onClick={onDismiss} className="text-[12px] font-sans text-[hsl(var(--text-muted))] hover:text-[hsl(var(--text-secondary))] transition-colors">
        Dismiss
      </button>
    </div>
  </div>
);

export default ConnectionCard_A;
