// Variation C — "Command palette"
// Activated by / or clicking icon. Centred overlay.
// Capture is a command. Get in, capture, get out.

import { useState, useRef, useEffect } from 'react';
import { ArrowRight, Plus, X } from 'lucide-react';

interface Props {
  onCapture: (text: string) => void;
}

const CaptureInput_C = ({ onCapture }: Props) => {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const isUrl = text.trim().startsWith('http');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === '/' && !open && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        setOpen(true);
      }
      if (e.key === 'Escape' && open) {
        setOpen(false);
        setText('');
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open]);

  useEffect(() => {
    if (open && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [open]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [text]);

  const handleSubmit = () => {
    if (!text.trim()) return;
    setProcessing(true);
    onCapture(text.trim());
    setText('');
    setTimeout(() => {
      setProcessing(false);
      setOpen(false);
    }, 600);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <>
      {/* Trigger button */}
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-4 left-4 w-8 h-8 rounded-lg bg-[hsl(var(--bg-secondary))] border border-[hsl(var(--border))] flex items-center justify-center text-[hsl(var(--text-muted))] hover:text-[hsl(var(--amber))] transition-colors z-20"
        title="Capture (press /)"
      >
        <Plus size={14} />
      </button>

      {/* Overlay */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-[20vh]"
          style={{ backgroundColor: 'hsla(var(--bg-primary), 0.85)' }}
          onClick={(e) => e.target === e.currentTarget && (setOpen(false), setText(''))}
        >
          <div className="w-full max-w-[560px] bg-[hsl(var(--bg-secondary))] border border-[hsl(var(--border))] rounded-lg p-4 animate-fade-in">
            {processing && (
              <div className="h-[1px] bg-[hsl(var(--amber))] animate-pulse mb-3 opacity-60" />
            )}
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[hsl(var(--text-muted))]">
                Capture
              </span>
              <button
                onClick={() => { setOpen(false); setText(''); }}
                className="text-[hsl(var(--text-muted))] hover:text-[hsl(var(--text-secondary))] transition-colors"
              >
                <X size={14} />
              </button>
            </div>
            <textarea
              ref={textareaRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Paste anything — a link, a thought, a quote, a question."
              rows={3}
              className="w-full bg-transparent text-[15px] font-sans text-[hsl(var(--text-primary))] placeholder:text-[hsl(var(--text-muted))] resize-none focus:outline-none"
              style={{ minHeight: '80px' }}
            />
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-[hsl(var(--border-subtle))]">
              <div className="flex items-center gap-3">
                {isUrl && (
                  <span className="text-[11px] text-[hsl(var(--amber-dim))] border border-[hsl(var(--amber-dim))] rounded-full px-2 py-0.5">
                    URL detected
                  </span>
                )}
                {text.trim() && (
                  <span className="text-[11px] text-[hsl(var(--text-muted))]">
                    {text.trim().split(/\s+/).length} words
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[11px] text-[hsl(var(--text-muted))]">Cmd+Enter</span>
                {text.trim() && (
                  <button
                    onClick={handleSubmit}
                    className="text-[hsl(var(--amber))] hover:opacity-80 transition-opacity"
                  >
                    <ArrowRight size={16} />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default CaptureInput_C;
