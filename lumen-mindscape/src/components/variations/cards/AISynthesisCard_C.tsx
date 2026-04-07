// Type 3 Variation C — "Confidence"
// Shows a confidence bar. Higher confidence = more visual weight.

interface Props {
  content: string;
  type: 'synthesis' | 'research';
  confidence?: number;
  onCommit?: () => void;
}

const AISynthesisCard_C = ({ content, type, confidence = 0.5, onCommit }: Props) => {
  const opacity = 0.4 + confidence * 0.6;

  return (
    <div
      className="bg-[hsl(var(--card))] rounded-lg p-3.5 border-[0.5px] border-dashed border-[hsl(var(--amber-dim))]"
      style={{ opacity }}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-sans text-[hsl(var(--text-muted))]">AI {type}</span>
          <div className="w-12 h-[3px] bg-[hsl(var(--muted))] rounded-full overflow-hidden">
            <div
              className="h-full bg-[hsl(var(--amber-dim))] rounded-full transition-all duration-500"
              style={{ width: `${confidence * 100}%` }}
            />
          </div>
        </div>
        <span className="text-[10px] font-sans text-[hsl(var(--text-muted))]">uncommitted</span>
      </div>
      <p className="text-[13px] font-serif text-[hsl(var(--text-secondary))] leading-relaxed">{content}</p>
      <button
        onClick={onCommit}
        className="mt-3 text-[11px] font-sans text-[hsl(var(--amber))] hover:opacity-80 transition-opacity"
      >
        Commit
      </button>
    </div>
  );
};

export default AISynthesisCard_C;
