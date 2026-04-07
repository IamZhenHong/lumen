// Variation C — "Integrated"
// Chat messages appear inline, interleaved with captures.
// Experimental. A thread that emerges from the capture.

import { useState, useRef, useEffect } from 'react';
import { chatMessages } from '@/data/placeholderData';

interface Props {
  anchorCapture?: { title: string; concepts: string[] };
  craftName: string;
}

const ChatPanel_C = ({ anchorCapture, craftName }: Props) => {
  const [messages, setMessages] = useState(chatMessages);
  const [input, setInput] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [input]);

  const handleSend = () => {
    if (!input.trim()) return;
    setMessages((prev) => [
      ...prev,
      { role: 'user' as const, content: input.trim() },
    ]);
    setInput('');
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant' as const, content: 'That thread connects to your earlier work on conversion patterns. The evidence is building toward a clear thesis about enterprise readiness.' },
      ]);
    }, 800);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="max-w-[640px] mx-auto">
      {/* Anchor capture card */}
      {anchorCapture && (
        <div className="bg-[hsl(var(--card))] rounded-lg p-3.5 border-[0.5px] border-[hsl(var(--border))] mb-4">
          <div className="flex items-center gap-1.5 mb-2">
            <span className="text-[10px] font-sans bg-[hsl(var(--muted))] text-[hsl(var(--amber-text))] px-1.5 py-0.5 rounded-full">context</span>
            <span className="text-[11px] font-sans text-[hsl(var(--amber))]">{craftName}</span>
          </div>
          <h3 className="font-serif text-sm font-medium text-[hsl(var(--text-primary))]">{anchorCapture.title}</h3>
          {anchorCapture.concepts.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {anchorCapture.concepts.map((c) => (
                <span key={c} className="text-[10px] font-sans bg-[hsl(var(--muted))] text-[hsl(var(--text-muted))] px-1.5 py-0.5 rounded-full">{c}</span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Thread divider */}
      <div className="flex items-center gap-2 mb-4">
        <div className="flex-1 h-[0.5px] bg-[hsl(var(--border))]" />
        <span className="text-[10px] font-sans text-[hsl(var(--text-muted))]">thread</span>
        <div className="flex-1 h-[0.5px] bg-[hsl(var(--border))]" />
      </div>

      {/* Messages inline */}
      <div className="space-y-4">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`${
              msg.role === 'assistant'
                ? 'border-l border-[hsl(var(--amber-dim))] pl-3'
                : 'pl-0'
            }`}
          >
            <span className={`block text-[11px] font-sans mb-1 ${msg.role === 'assistant' ? 'text-[hsl(var(--amber))]' : 'text-[hsl(var(--text-muted))]'}`}>
              {msg.role === 'assistant' ? 'Lumen' : 'You'}
            </span>
            <p className={`leading-relaxed ${
              msg.role === 'assistant'
                ? 'text-sm font-serif text-[hsl(var(--text-secondary))]'
                : 'text-[13px] font-sans text-[hsl(var(--text-primary))]'
            }`}>
              {msg.content}
            </p>
          </div>
        ))}
      </div>

      {/* Inline input */}
      <div className="mt-4 border-t border-[hsl(var(--border-subtle))] pt-3">
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          placeholder="Continue the thread..."
          className="w-full bg-transparent text-sm font-sans text-[hsl(var(--text-primary))] placeholder:text-[hsl(var(--text-muted))] resize-none focus:outline-none"
        />
      </div>
    </div>
  );
};

export default ChatPanel_C;
