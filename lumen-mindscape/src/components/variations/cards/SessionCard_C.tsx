// Type 4 Variation C — "Tagged"
// Shows topic tags extracted from session. Good for scanning many sessions.

interface Props {
  title: string;
  lastMessage: string;
  timestamp: string;
  topics?: string[];
  onContinue?: () => void;
}

const SessionCard_C = ({ title, timestamp, topics = [], onContinue }: Props) => (
  <div className="bg-[hsl(var(--secondary))] rounded-lg p-3 border-[0.5px] border-[hsl(var(--border))]">
    <div className="flex items-center justify-between mb-1.5">
      <span className="text-[11px] font-sans text-[hsl(var(--text-muted))]">Session</span>
      <span className="text-[11px] font-sans text-[hsl(var(--text-muted))]">{timestamp}</span>
    </div>
    <h3 className="font-serif text-sm font-medium text-[hsl(var(--text-primary))] line-clamp-1">{title}</h3>
    {topics.length > 0 && (
      <div className="flex flex-wrap gap-1.5 mt-2">
        {topics.map((t) => (
          <span key={t} className="text-[10px] font-sans bg-[hsl(var(--muted))] text-[hsl(var(--text-muted))] px-1.5 py-0.5 rounded-full">{t}</span>
        ))}
      </div>
    )}
    <div className="flex justify-end mt-2">
      <button onClick={onContinue} className="text-[12px] font-sans text-[hsl(var(--amber))] hover:opacity-80 transition-opacity">
        Continue &rarr;
      </button>
    </div>
  </div>
);

export default SessionCard_C;
