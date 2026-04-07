// Type 2 Variation B — "Narrative"
// Written as a sentence. Conversational. The connection feels like
// something a thoughtful person noticed.

interface Props {
  newCapture: string;
  connectedCapture: string;
  connectedTimestamp: string;
  reasoning: string;
  timestamp: string;
  onCommit?: () => void;
  onDismiss?: () => void;
}

const ConnectionCard_B = ({ newCapture, connectedCapture, connectedTimestamp, reasoning, timestamp, onCommit, onDismiss }: Props) => (
  <div className="bg-[hsl(var(--card))] border-l-[3px] border-l-[hsl(var(--amber))] rounded-lg p-3.5 border-[0.5px] border-[hsl(var(--border))]">
    <div className="flex items-center justify-between mb-3">
      <div className="flex items-center gap-1.5">
        <span className="w-[5px] h-[5px] rounded-full bg-[hsl(var(--amber))]" />
        <span className="text-[11px] font-sans text-[hsl(var(--amber))]">Connection found</span>
      </div>
      <span className="text-[11px] font-sans text-[hsl(var(--text-muted))]">{timestamp}</span>
    </div>

    <p className="text-[14px] font-serif text-[hsl(var(--text-primary))] leading-relaxed">
      Your thought about <span className="text-[hsl(var(--amber))]">"{newCapture}"</span>{' '}
      connects to{' '}
      <span className="text-[hsl(var(--text-secondary))]">"{connectedCapture}"</span>{' '}
      <span className="text-[11px] font-sans text-[hsl(var(--text-muted))]">({connectedTimestamp})</span>
    </p>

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

export default ConnectionCard_B;
