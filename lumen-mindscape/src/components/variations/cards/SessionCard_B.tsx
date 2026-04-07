// Type 4 Variation B — "Preview"
// Shows 3-4 lines of last response. Enough context to remember.

interface Props {
  title: string;
  lastMessage: string;
  timestamp: string;
  onContinue?: () => void;
}

const SessionCard_B = ({ title, lastMessage, timestamp, onContinue }: Props) => (
  <div className="bg-[hsl(var(--secondary))] rounded-lg p-3.5 border-[0.5px] border-[hsl(var(--border))]">
    <div className="flex items-center justify-between mb-2">
      <span className="text-[11px] font-sans text-[hsl(var(--text-muted))]">Session</span>
      <span className="text-[11px] font-sans text-[hsl(var(--text-muted))]">{timestamp}</span>
    </div>
    <h3 className="font-serif text-sm font-medium text-[hsl(var(--text-primary))] mb-2">{title}</h3>
    <div className="border-l border-[hsl(var(--amber-dim))] pl-3">
      <p className="text-[12px] font-serif text-[hsl(var(--text-secondary))] leading-relaxed line-clamp-4">{lastMessage}</p>
    </div>
    <div className="flex justify-end mt-2.5">
      <button onClick={onContinue} className="text-[12px] font-sans text-[hsl(var(--amber))] hover:opacity-80 transition-opacity">
        Continue &rarr;
      </button>
    </div>
  </div>
);

export default SessionCard_B;
