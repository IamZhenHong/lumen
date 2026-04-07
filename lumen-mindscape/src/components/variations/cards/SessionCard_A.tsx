// Type 4 Variation A — "Compact"
// Two lines max. Amber "Continue" bottom right.

interface Props {
  title: string;
  lastMessage: string;
  timestamp: string;
  onContinue?: () => void;
}

const SessionCard_A = ({ title, lastMessage, timestamp, onContinue }: Props) => (
  <div className="bg-[hsl(var(--secondary))] rounded-lg p-3 border-[0.5px] border-[hsl(var(--border))]">
    <div className="flex items-center justify-between mb-1.5">
      <span className="text-[11px] font-sans text-[hsl(var(--text-muted))]">Session</span>
      <span className="text-[11px] font-sans text-[hsl(var(--text-muted))]">{timestamp}</span>
    </div>
    <h3 className="font-serif text-sm font-medium text-[hsl(var(--text-primary))] line-clamp-1">{title}</h3>
    <p className="text-[12px] font-sans text-[hsl(var(--text-secondary))] line-clamp-1 mt-1">{lastMessage}</p>
    <div className="flex justify-end mt-2">
      <button onClick={onContinue} className="text-[12px] font-sans text-[hsl(var(--amber))] hover:opacity-80 transition-opacity">
        Continue &rarr;
      </button>
    </div>
  </div>
);

export default SessionCard_A;
