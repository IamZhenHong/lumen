interface SessionCardProps {
  title: string;
  lastMessage: string;
  timestamp: string;
  onContinue?: () => void;
}

const SessionCard = ({ title, lastMessage, timestamp, onContinue }: SessionCardProps) => (
  <div className="bg-secondary border-l-2 border-l-lumen-amber-dim rounded-lg p-3.5 border-[0.5px] border-border">
    <div className="flex items-center justify-between mb-2">
      <span className="text-[11px] text-lumen-text-muted">Session</span>
      <span className="text-[11px] text-lumen-text-muted">{timestamp}</span>
    </div>
    <h3 className="font-serif text-sm font-medium text-lumen-text-primary mb-1.5">{title}</h3>
    <p className="text-[12px] text-lumen-text-secondary line-clamp-3">{lastMessage}</p>
    <button onClick={onContinue} className="text-[12px] text-lumen-amber mt-2 hover:opacity-80 transition-opacity">
      Continue →
    </button>
  </div>
);

export default SessionCard;
