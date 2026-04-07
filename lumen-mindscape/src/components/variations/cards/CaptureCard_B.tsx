// Type 1 Variation B — "Condensed"
// Title only by default. Concept tags hidden until hover. Dense.

import { useState } from 'react';
import { MessageCircle, Pin, Trash2 } from 'lucide-react';

interface Props {
  title: string;
  type: string;
  source: 'TEXT' | 'URL';
  timestamp: string;
  concepts?: string[];
  domain?: string;
}

const CaptureCard_B = ({ title, type, source, timestamp, concepts = [], domain }: Props) => {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      className="bg-[hsl(var(--card))] rounded-lg px-3 py-2.5 border-[0.5px] border-[hsl(var(--border))] transition-colors duration-200"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-serif text-sm font-medium text-[hsl(var(--text-primary))] leading-snug line-clamp-2 flex-1">{title}</h3>
        <span className="text-[10px] font-sans text-[hsl(var(--text-muted))] shrink-0 mt-0.5">{timestamp}</span>
      </div>
      {domain && <p className="text-[11px] font-sans text-[hsl(var(--text-muted))] mt-0.5">{domain}</p>}
      {hovered && (
        <div className="animate-fade-in mt-2">
          {concepts.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-2">
              {concepts.slice(0, 3).map((c) => (
                <span key={c} className="text-[10px] font-sans bg-[hsl(var(--muted))] text-[hsl(var(--text-muted))] px-1.5 py-0.5 rounded-full">{c}</span>
              ))}
            </div>
          )}
          <div className="flex items-center gap-2.5">
            <span className="text-[10px] font-sans text-[hsl(var(--amber-text))]">{type}</span>
            <span className="text-[10px] font-sans text-[hsl(var(--text-muted))]">{source}</span>
            <div className="flex-1" />
            <button className="text-[hsl(var(--text-muted))] hover:text-[hsl(var(--text-secondary))] transition-colors"><Pin size={12} /></button>
            <button className="text-[hsl(var(--text-muted))] hover:text-[hsl(var(--text-secondary))] transition-colors"><MessageCircle size={12} /></button>
            <button className="text-[hsl(var(--text-muted))] hover:text-[hsl(var(--destructive))] transition-colors"><Trash2 size={12} /></button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CaptureCard_B;
