// Variation C — "Drag-and-drop context well"
// Chat is full width. Below the header: a "context well" drop zone.
// Left sidebar shows mini feed cards that are draggable. Drag captures
// into the well to add them as context. The well shows cards as a
// horizontal strip. Remove by clicking X.
//
// Think: Figma layers panel → canvas, or Trello card dragging.
// The physicality of dragging creates intentionality.
//
// Pattern: Drag → Drop → Converse
// Best for: visual/spatial thinkers who want tactile context assembly.

import { useState, useRef, useEffect, type DragEvent } from 'react';
import { ArrowRight, X, GripVertical, Search } from 'lucide-react';
import { captures, chatMessages, focusData, type CaptureItem } from '@/data/placeholderData';

interface Props {
  craftName?: string;
}

const ChatContext_C = ({ craftName = focusData.craft }: Props) => {
  const [messages, setMessages] = useState(chatMessages);
  const [input, setInput] = useState('');
  const [contextWell, setContextWell] = useState<CaptureItem[]>([captures[2]]);
  const [dragOver, setDragOver] = useState(false);
  const [search, setSearch] = useState('');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const filtered = search
    ? captures.filter((c) =>
        c.title.toLowerCase().includes(search.toLowerCase()) ||
        c.concepts.some((t) => t.toLowerCase().includes(search.toLowerCase()))
      )
    : captures;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [input]);

  const handleDragStart = (e: DragEvent, item: CaptureItem) => {
    e.dataTransfer.setData('text/plain', item.id);
    setDraggingId(item.id);
  };

  const handleDragEnd = () => {
    setDraggingId(null);
    setDragOver(false);
  };

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const id = e.dataTransfer.getData('text/plain');
    const item = captures.find((c) => c.id === id);
    if (item && !contextWell.some((c) => c.id === id)) {
      setContextWell((prev) => [...prev, item]);
    }
  };

  const removeFromWell = (id: string) => {
    setContextWell((prev) => prev.filter((c) => c.id !== id));
  };

  const addToWell = (item: CaptureItem) => {
    if (!contextWell.some((c) => c.id === item.id)) {
      setContextWell((prev) => [...prev, item]);
    }
  };

  const handleSend = () => {
    if (!input.trim()) return;
    setMessages((prev) => [...prev, { role: 'user' as const, content: input.trim() }]);
    setInput('');
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant' as const, content: `With ${contextWell.length} captures in view, the pattern becomes clear. Your enterprise conversion problem is a process-readiness challenge. The security questionnaire failure is the symptom — the root cause is underinvestment in the infrastructure buyers need to say yes.` },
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
    <div className="flex h-full bg-[hsl(var(--bg-primary))]">
      {/* === LEFT: Draggable feed sidebar === */}
      <div className="w-[260px] border-r border-[hsl(var(--border))] flex flex-col">
        <div className="px-3 py-2.5 border-b border-[hsl(var(--border))]">
          <span className="text-[11px] uppercase tracking-[0.12em] font-sans text-[hsl(var(--text-muted))]">
            Drag to add context
          </span>
        </div>

        {/* Search */}
        <div className="px-3 py-2 border-b border-[hsl(var(--border-subtle))]">
          <div className="flex items-center gap-2 bg-[hsl(var(--bg-secondary))] rounded-md px-2 py-1.5">
            <Search size={12} className="text-[hsl(var(--text-muted))] shrink-0" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search..."
              className="w-full bg-transparent text-[12px] font-sans text-[hsl(var(--text-primary))] placeholder:text-[hsl(var(--text-muted))] focus:outline-none"
            />
          </div>
        </div>

        {/* Draggable cards */}
        <div className="flex-1 overflow-y-auto">
          {filtered.map((item) => {
            const inWell = contextWell.some((c) => c.id === item.id);
            return (
              <div
                key={item.id}
                draggable
                onDragStart={(e) => handleDragStart(e, item)}
                onDragEnd={handleDragEnd}
                className={`px-3 py-2.5 border-b border-[hsl(var(--border-subtle))] cursor-grab active:cursor-grabbing transition-all ${
                  draggingId === item.id ? 'opacity-40' : ''
                } ${inWell ? 'opacity-50' : 'hover:bg-[hsl(var(--bg-secondary))]'}`}
              >
                <div className="flex items-start gap-2">
                  <GripVertical size={12} className="text-[hsl(var(--text-muted))] shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-serif text-[hsl(var(--text-primary))] leading-snug line-clamp-2">
                      {item.title}
                    </p>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="text-[9px] font-sans text-[hsl(var(--amber-text))]">{item.type}</span>
                      <span className="text-[9px] font-sans text-[hsl(var(--text-muted))]">{item.timestamp}</span>
                    </div>
                  </div>
                  {/* Click fallback for non-drag users */}
                  {!inWell && (
                    <button
                      onClick={() => addToWell(item)}
                      className="text-[hsl(var(--text-muted))] hover:text-[hsl(var(--amber))] shrink-0 mt-0.5"
                      title="Add to context"
                    >
                      <span className="text-[10px]">+</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* === RIGHT: Chat with context well === */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[hsl(var(--border))]">
          <span className="text-[12px] font-sans text-[hsl(var(--amber))]">{craftName}</span>
          <button className="text-[12px] font-sans text-[hsl(var(--text-muted))] hover:text-[hsl(var(--text-secondary))] transition-colors">
            New session
          </button>
        </div>

        {/* Context well — drop zone */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`px-4 py-2 border-b transition-colors min-h-[48px] ${
            dragOver
              ? 'bg-[hsla(var(--amber),0.05)] border-[hsl(var(--amber-dim))]'
              : contextWell.length > 0
                ? 'bg-[hsl(var(--bg-secondary))] border-[hsl(var(--border-subtle))]'
                : 'bg-transparent border-[hsl(var(--border-subtle))] border-dashed'
          }`}
        >
          {contextWell.length === 0 && !dragOver && (
            <span className="text-[11px] font-sans text-[hsl(var(--text-muted))] leading-[48px]">
              Drop captures here to add as context
            </span>
          )}
          {dragOver && contextWell.length === 0 && (
            <span className="text-[11px] font-sans text-[hsl(var(--amber))] leading-[48px]">
              Drop to add as context
            </span>
          )}
          {contextWell.length > 0 && (
            <div className="flex gap-2 overflow-x-auto py-1">
              {contextWell.map((item) => (
                <div
                  key={item.id}
                  className="shrink-0 flex items-center gap-2 bg-[hsl(var(--card))] border border-[hsl(var(--border))] rounded-lg px-2.5 py-1.5 max-w-[200px]"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-serif text-[hsl(var(--text-primary))] line-clamp-1">{item.title}</p>
                    <span className="text-[9px] font-sans text-[hsl(var(--text-muted))]">{item.type}</span>
                  </div>
                  <button
                    onClick={() => removeFromWell(item.id)}
                    className="text-[hsl(var(--text-muted))] hover:text-[hsl(var(--text-secondary))] shrink-0"
                  >
                    <X size={10} />
                  </button>
                </div>
              ))}
              {dragOver && (
                <div className="shrink-0 flex items-center border border-dashed border-[hsl(var(--amber-dim))] rounded-lg px-4 py-1.5">
                  <span className="text-[10px] font-sans text-[hsl(var(--amber))]">Drop here</span>
                </div>
              )}
            </div>
          )}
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

        {/* Input */}
        <div className="border-t border-[hsl(var(--border))] px-4 py-3 bg-[hsl(var(--card))]">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            placeholder="Ask about your captures..."
            className="w-full bg-transparent text-sm font-sans text-[hsl(var(--text-primary))] placeholder:text-[hsl(var(--text-muted))] resize-none focus:outline-none"
          />
          <div className="flex items-center justify-between mt-1">
            <span className="text-[10px] font-sans text-[hsl(var(--text-muted))]">
              {contextWell.length > 0 ? `${contextWell.length} captures in context` : 'Drag captures to add context'}
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-sans text-[hsl(var(--text-muted))]">Cmd+Enter</span>
              {input.trim() && (
                <button onClick={handleSend} className="text-[hsl(var(--amber))] hover:opacity-80 transition-opacity">
                  <ArrowRight size={14} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatContext_C;
