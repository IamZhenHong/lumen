import { X } from "lucide-react";

interface CaptureDetailProps {
  title: string;
  type: string;
  source: string;
  timestamp: string;
  content: string;
  concepts?: { name: string; description: string }[];
  onClose: () => void;
}

const CaptureDetail = ({ title, type, source, timestamp, content, concepts = [], onClose }: CaptureDetailProps) => (
  <div className="fixed right-0 top-0 bottom-0 w-full md:w-[400px] bg-background border-l border-border z-50 overflow-y-auto animate-slide-in-right">
    <div className="px-4 py-4">
      <div className="flex justify-end mb-4">
        <button onClick={onClose} className="text-lumen-text-muted hover:text-lumen-text-secondary transition-colors">
          <X size={16} />
        </button>
      </div>

      <h1 className="font-serif text-lg font-medium text-lumen-text-primary mb-2">{title}</h1>

      <div className="flex items-center gap-2 mb-4">
        <span className="text-[10px] font-mono bg-muted text-lumen-amber-text px-1.5 py-0.5 rounded-full">{type}</span>
        <span className="text-[10px] font-mono bg-muted text-lumen-amber-text px-1.5 py-0.5 rounded-full">{source}</span>
        <span className="text-[11px] text-lumen-text-muted">{timestamp}</span>
      </div>

      <p className="text-sm font-serif text-lumen-text-secondary leading-relaxed mb-6">{content}</p>

      {concepts.length > 0 && (
        <div className="mb-6">
          <h2 className="text-[11px] uppercase tracking-[0.12em] text-lumen-text-muted mb-3">Concepts</h2>
          <div className="space-y-2">
            {concepts.map((c) => (
              <div key={c.name}>
                <p className="text-[13px] text-lumen-text-primary">{c.name}</p>
                <p className="text-[12px] text-lumen-text-secondary">{c.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center gap-3 pt-4 border-t border-border">
        <button className="text-[12px] text-lumen-amber hover:opacity-80 transition-opacity">Open in chat</button>
        <button className="text-[12px] text-lumen-text-muted hover:text-lumen-text-secondary transition-colors">Pin to chat</button>
        <button className="text-[12px] text-lumen-text-muted hover:text-lumen-text-secondary transition-colors">Archive</button>
      </div>
    </div>
  </div>
);

export default CaptureDetail;
