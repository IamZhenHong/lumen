// Type 1 Variation C — "Expanded"
// Shows 2-line excerpt below title. More context per card.

import { useState } from 'react';
import { MessageCircle, Pin, Trash2 } from 'lucide-react';

interface Props {
  title: string;
  type: string;
  source: 'TEXT' | 'URL';
  timestamp: string;
  concepts?: string[];
  domain?: string;
  excerpt?: string;
}

const CaptureCard_C = ({ title, type, source, timestamp, concepts = [], domain, excerpt }: Props) => {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      className="bg-[hsl(var(--card))] rounded-lg p-3.5 border-[0.5px] border-[hsl(var(--border))] transition-colors duration-200"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-sans bg-[hsl(var(--muted))] text-[hsl(var(--amber-text))] px-1.5 py-0.5 rounded-full">{type}</span>
          <span className="text-[10px] font-sans bg-[hsl(var(--muted))] text-[hsl(var(--amber-text))] px-1.5 py-0.5 rounded-full">{source}</span>
        </div>
        <span className="text-[11px] font-sans text-[hsl(var(--text-muted))]">{timestamp}</span>
      </div>
      <h3 className="font-serif text-sm font-medium text-[hsl(var(--text-primary))] leading-snug line-clamp-2">{title}</h3>
      {excerpt && (
        <p className="text-[12px] font-sans text-[hsl(var(--text-secondary))] mt-2 leading-relaxed line-clamp-2">{excerpt}</p>
      )}
      {domain && <p className="text-[11px] font-sans text-[hsl(var(--text-muted))] mt-1.5">{domain}</p>}
      {concepts.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2.5">
          {concepts.slice(0, 3).map((c) => (
            <span key={c} className="text-[10px] font-sans bg-[hsl(var(--muted))] text-[hsl(var(--text-muted))] px-1.5 py-0.5 rounded-full">{c}</span>
          ))}
        </div>
      )}
      {hovered && (
        <div className="flex items-center gap-3 mt-3 animate-fade-in">
          <button className="text-[hsl(var(--text-muted))] hover:text-[hsl(var(--text-secondary))] transition-colors"><Pin size={14} /></button>
          <button className="text-[hsl(var(--text-muted))] hover:text-[hsl(var(--text-secondary))] transition-colors"><MessageCircle size={14} /></button>
          <button className="text-[hsl(var(--text-muted))] hover:text-[hsl(var(--destructive))] transition-colors"><Trash2 size={14} /></button>
        </div>
      )}
    </div>
  );
};

export default CaptureCard_C;
