// Type 3 Variation B — "Integrated"
// Only a small "AI · uncommitted" tag top right.
// Subtle distinction. Trust the user to notice.

interface Props {
  content: string;
  type: 'synthesis' | 'research';
  onCommit?: () => void;
}

const AISynthesisCard_B = ({ content, type, onCommit }: Props) => (
  <div className="bg-[hsl(var(--card))] rounded-lg p-3.5 border-[0.5px] border-[hsl(var(--border))]">
    <div className="flex items-center justify-between mb-2">
      <span className="text-[11px] font-sans text-[hsl(var(--text-muted))]">{type}</span>
      <div className="flex items-center gap-1.5">
        <span className="text-[10px] font-sans text-[hsl(var(--amber-dim))]">AI</span>
        <span className="text-[10px] font-sans text-[hsl(var(--text-muted))]">uncommitted</span>
      </div>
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

export default AISynthesisCard_B;
