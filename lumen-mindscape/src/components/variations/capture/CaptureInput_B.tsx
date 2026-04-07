// Variation B — "Open field"
// Larger textarea, always visible, rotating placeholders.
// An invitation. Like a blank page, not a form field.

import { useState, useRef, useEffect } from 'react';
import { ArrowRight } from 'lucide-react';

interface Props {
  onCapture: (text: string) => void;
}

const placeholders = [
  'What are you thinking about?',
  'Paste something worth keeping.',
  'A link, a thought, a question.',
  'What just clicked?',
];

const CaptureInput_B = ({ onCapture }: Props) => {
  const [text, setText] = useState('');
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [placeholderOpacity, setPlaceholderOpacity] = useState(1);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const isUrl = text.trim().startsWith('http');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setPlaceholderOpacity(0);
      setTimeout(() => {
        setPlaceholderIndex((i) => (i + 1) % placeholders.length);
        setPlaceholderOpacity(1);
      }, 400);
    }, 8000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const height = Math.max(textareaRef.current.scrollHeight, 80);
      textareaRef.current.style.height = height + 'px';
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
    <div className="bg-[hsl(var(--bg-secondary))] border-b border-[hsl(var(--border))] px-4 py-4">
      {processing && (
        <div className="h-[1px] bg-[hsl(var(--amber))] animate-pulse mb-3 opacity-60" />
      )}
      <div className="relative">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholders[placeholderIndex]}
          rows={3}
          className="w-full bg-transparent text-sm font-sans text-[hsl(var(--text-primary))] resize-none focus:outline-none transition-opacity duration-300"
          style={{
            minHeight: '80px',
          }}
        />
        {!text && (
          <div
            className="absolute top-0 left-0 pointer-events-none text-sm text-[hsl(var(--text-muted))] transition-opacity duration-400"
            style={{ opacity: placeholderOpacity }}
          />
        )}
        <div className="flex items-center justify-between mt-2">
          <div className="flex items-center gap-2">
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
  );
};

export default CaptureInput_B;
