// Type 3 Variation A — "Clearly provisional"
// Dashed amber border. "Commit to save" prominent. Obviously temporary.

interface Props {
  content: string;
  type: 'synthesis' | 'research';
  onCommit?: () => void;
}

const AISynthesisCard_A = ({ content, type, onCommit }: Props) => (
  <div className="bg-[hsl(var(--card))] rounded-lg p-3.5 border-[0.5px] border-dashed border-[hsl(var(--amber-dim))] opacity-70">
    <div className="flex items-center justify-between mb-2">
      <span className="text-[11px] font-sans text-[hsl(var(--text-muted))]">AI {type}</span>
      <span className="text-[11px] font-sans text-[hsl(var(--amber-dim))]">uncommitted</span>
    </div>
    <p className="text-[13px] font-serif text-[hsl(var(--text-secondary))] leading-relaxed">{content}</p>
    <button
      onClick={onCommit}
      className="mt-3 text-[12px] font-sans text-[hsl(var(--amber))] border border-[hsl(var(--amber-dim))] rounded-md px-3 py-1.5 hover:opacity-80 transition-opacity"
    >
      Commit to save
    </button>
  </div>
);

export default AISynthesisCard_A;
