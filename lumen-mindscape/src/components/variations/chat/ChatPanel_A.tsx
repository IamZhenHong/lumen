// Variation A — "Side panel"
// Fixed right panel 40% width. Craft context. Context chips.
// Serif for assistant, sans for user. Amber left border on responses.

import { useState, useRef, useEffect } from 'react';
import { X } from 'lucide-react';
import { chatMessages, contextChips } from '@/data/placeholderData';

interface Props {
  onClose?: () => void;
  craftName: string;
}

const ChatPanel_A = ({ onClose, craftName }: Props) => {
  const [messages, setMessages] = useState(chatMessages);
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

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
    const userInput = input;
    setInput('');
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant' as const, content: `That connects to something you captured earlier. Let me think about how "${userInput.slice(0, 40)}..." relates to your current focus on enterprise conversion.` },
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
    <div className="flex flex-col h-full bg-[hsl(var(--bg-primary))] border-l border-[hsl(var(--border))]">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[hsl(var(--border))]">
        <span className="text-[12px] font-sans text-[hsl(var(--amber))]">{craftName}</span>
        <div className="flex items-center gap-3">
          <button className="text-[12px] font-sans text-[hsl(var(--text-muted))] hover:text-[hsl(var(--text-secondary))] transition-colors">
            New session
          </button>
          {onClose && (
            <button onClick={onClose} className="text-[hsl(var(--text-muted))] hover:text-[hsl(var(--text-secondary))] transition-colors">
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Context chips */}
      <div className="px-4 py-2 border-b border-[hsl(var(--border-subtle))] overflow-x-auto">
        <div className="flex gap-2">
          {contextChips.map((chip, i) => (
            <span
              key={i}
              className="shrink-0 text-[10px] font-sans bg-[hsl(var(--muted))] text-[hsl(var(--text-muted))] px-2 py-1 rounded-full"
            >
              {chip.label}
            </span>
          ))}
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
        {messages.map((msg, i) => (
          <div key={i} className={msg.role === 'assistant' ? 'border-l border-[hsl(var(--amber-dim))] pl-3' : ''}>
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

      {/* Session indicator */}
      <div className="px-4 py-1 border-t border-[hsl(var(--border-subtle))]">
        <span className="text-[10px] font-sans text-[hsl(var(--text-muted))]">Session active</span>
      </div>

      {/* Input */}
      <div className="border-t border-[hsl(var(--border))] px-4 py-3 bg-[hsl(var(--card))]">
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          placeholder="Ask anything about your craft... (/ to search)"
          className="w-full bg-transparent text-sm font-sans text-[hsl(var(--text-primary))] placeholder:text-[hsl(var(--text-muted))] resize-none focus:outline-none"
        />
      </div>
    </div>
  );
};

export default ChatPanel_A;
