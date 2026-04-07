// Variation A — "Minimal bar"
// A single thin input bar pinned at top. Expands on focus.
// Disappears when not in use. Minimal. Fast.

import { useState, useRef, useEffect } from 'react';
import { ArrowRight } from 'lucide-react';

interface Props {
  onCapture: (text: string) => void;
}

const CaptureInput_A = ({ onCapture }: Props) => {
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const isUrl = text.trim().startsWith('http');
  const [processing, setProcessing] = useState(false);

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
    setTimeout(() => setProcessing(false), 1500);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div
      className={`border-b transition-all duration-200 ${
        focused
          ? 'bg-[hsl(var(--bg-secondary))] border-[hsl(var(--border))] py-3 px-4'
          : 'bg-transparent border-[hsl(var(--border-subtle))] py-2 px-4'
      }`}
    >
      {processing && (
        <div className="h-[1px] bg-[hsl(var(--amber))] animate-pulse mb-2 opacity-60" />
      )}
      <div className="relative">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => !text && setFocused(false)}
          placeholder="Paste anything — a link, a thought, a quote, a question."
          rows={1}
          className="w-full bg-transparent text-sm font-sans text-[hsl(var(--text-primary))] placeholder:text-[hsl(var(--text-muted))] resize-none focus:outline-none"
        />
        <div className="flex items-center justify-between mt-1">
          <div>
            {isUrl && (
              <span className="text-[11px] text-[hsl(var(--amber-dim))] border border-[hsl(var(--amber-dim))] rounded-full px-2 py-0.5">
                URL detected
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
  );
};

export default CaptureInput_A;
