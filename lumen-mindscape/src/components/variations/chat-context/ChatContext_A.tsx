// Variation A — "Split panel: Feed sidebar + Chat"
// Left: mini feed with search, filterable captures. Right: chat.
// Click a capture to pin it as context. Pinned items appear as chips
// above the chat input. Like ChatGPT's file attachments meets
// NotebookLM's source panel.
//
// Pattern: Browse → Select → Converse
// Best for: deliberate context assembly before asking questions.

import { useState, useRef, useEffect } from 'react';
import { Search, X, Plus, Pin, ArrowRight } from 'lucide-react';
import { captures, connections, chatMessages, focusData, type CaptureItem } from '@/data/placeholderData';

interface Props {
  craftName?: string;
}

const allFeedItems = [...captures, ...captures.slice(0, 3).map((c, i) => ({ ...c, id: `extra-${i}`, timestamp: `${i + 4}d ago` }))];

const ChatContext_A = ({ craftName = focusData.craft }: Props) => {
  const [search, setSearch] = useState('');
  const [pinned, setPinned] = useState<CaptureItem[]>([captures[0], captures[2]]);
  const [messages, setMessages] = useState(chatMessages);
  const [input, setInput] = useState('');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const filtered = search
    ? allFeedItems.filter((c) =>
        c.title.toLowerCase().includes(search.toLowerCase()) ||
        c.concepts.some((t) => t.toLowerCase().includes(search.toLowerCase()))
      )
    : allFeedItems;

  const isPinned = (id: string) => pinned.some((p) => p.id === id);

  const togglePin = (item: CaptureItem) => {
    if (isPinned(item.id)) {
      setPinned((p) => p.filter((x) => x.id !== item.id));
    } else {
      setPinned((p) => [...p, item]);
    }
  };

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
    setMessages((prev) => [...prev, { role: 'user' as const, content: input.trim() }]);
    const q = input;
    setInput('');
    setTimeout(() => {
      const refs = pinned.length > 0
        ? `Drawing from your ${pinned.length} pinned capture${pinned.length > 1 ? 's' : ''} — `
        : '';
      setMessages((prev) => [
        ...prev,
        { role: 'assistant' as const, content: `${refs}${q.length > 30 ? 'That' : 'Interesting'}. The pattern across your captures suggests the real leverage point is process readiness, not feature parity. Your security questionnaire note and the MVEP reflection both point to the same thesis.` },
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
      {/* === LEFT: Feed sidebar === */}
      <div
        className={`border-r border-[hsl(var(--border))] flex flex-col transition-all duration-200 ${
          sidebarCollapsed ? 'w-10' : 'w-[280px]'
        }`}
      >
        {sidebarCollapsed ? (
          <button
            onClick={() => setSidebarCollapsed(false)}
            className="flex items-center justify-center h-full text-[hsl(var(--text-muted))] hover:text-[hsl(var(--amber))] transition-colors"
            title="Expand context sidebar"
          >
            <Plus size={14} />
          </button>
        ) : (
          <>
            {/* Sidebar header */}
            <div className="flex items-center justify-between px-3 py-2.5 border-b border-[hsl(var(--border))]">
              <span className="text-[11px] uppercase tracking-[0.12em] font-sans text-[hsl(var(--text-muted))]">
                Your captures
              </span>
              <button
                onClick={() => setSidebarCollapsed(true)}
                className="text-[hsl(var(--text-muted))] hover:text-[hsl(var(--text-secondary))] transition-colors"
              >
                <X size={12} />
              </button>
            </div>

            {/* Search */}
            <div className="px-3 py-2 border-b border-[hsl(var(--border-subtle))]">
              <div className="flex items-center gap-2 bg-[hsl(var(--bg-secondary))] rounded-md px-2 py-1.5">
                <Search size={12} className="text-[hsl(var(--text-muted))] shrink-0" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search captures, concepts..."
                  className="w-full bg-transparent text-[12px] font-sans text-[hsl(var(--text-primary))] placeholder:text-[hsl(var(--text-muted))] focus:outline-none"
                />
                {search && (
                  <button onClick={() => setSearch('')} className="text-[hsl(var(--text-muted))]">
                    <X size={10} />
                  </button>
                )}
              </div>
            </div>

            {/* Pinned count */}
            {pinned.length > 0 && (
              <div className="px-3 py-1.5 border-b border-[hsl(var(--border-subtle))] bg-[hsl(var(--bg-secondary))]">
                <span className="text-[10px] font-sans text-[hsl(var(--amber))]">
                  {pinned.length} pinned as context
                </span>
              </div>
            )}

            {/* Feed items */}
            <div className="flex-1 overflow-y-auto">
              {filtered.map((item) => {
                const active = isPinned(item.id);
                return (
                  <button
                    key={item.id}
                    onClick={() => togglePin(item)}
                    className={`w-full text-left px-3 py-2.5 border-b border-[hsl(var(--border-subtle))] transition-colors hover:bg-[hsl(var(--bg-secondary))] ${
                      active ? 'bg-[hsl(var(--bg-secondary))]' : ''
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <div
                        className={`mt-0.5 shrink-0 w-3.5 h-3.5 rounded border flex items-center justify-center transition-colors ${
                          active
                            ? 'bg-[hsl(var(--amber))] border-[hsl(var(--amber))]'
                            : 'border-[hsl(var(--border))]'
                        }`}
                      >
                        {active && <Pin size={8} className="text-[hsl(var(--primary-foreground))]" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[12px] font-serif text-[hsl(var(--text-primary))] leading-snug line-clamp-2">
                          {item.title}
                        </p>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="text-[9px] font-sans text-[hsl(var(--amber-text))]">{item.type}</span>
                          <span className="text-[9px] font-sans text-[hsl(var(--text-muted))]">{item.timestamp}</span>
                        </div>
                        {item.concepts.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {item.concepts.slice(0, 2).map((c) => (
                              <span key={c} className="text-[9px] font-sans bg-[hsl(var(--muted))] text-[hsl(var(--text-muted))] px-1 py-0.5 rounded-full">{c}</span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* === RIGHT: Chat === */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Chat header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[hsl(var(--border))]">
          <span className="text-[12px] font-sans text-[hsl(var(--amber))]">{craftName}</span>
          <button className="text-[12px] font-sans text-[hsl(var(--text-muted))] hover:text-[hsl(var(--text-secondary))] transition-colors">
            New session
          </button>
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

        {/* Pinned context chips above input */}
        {pinned.length > 0 && (
          <div className="px-4 py-2 border-t border-[hsl(var(--border-subtle))] overflow-x-auto">
            <div className="flex gap-1.5">
              {pinned.map((item) => (
                <span
                  key={item.id}
                  className="shrink-0 flex items-center gap-1 text-[10px] font-sans bg-[hsl(var(--muted))] text-[hsl(var(--text-secondary))] pl-2 pr-1 py-1 rounded-full"
                >
                  <span className="max-w-[120px] truncate">{item.title}</span>
                  <button
                    onClick={() => togglePin(item)}
                    className="text-[hsl(var(--text-muted))] hover:text-[hsl(var(--text-secondary))]"
                  >
                    <X size={10} />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        <div className="border-t border-[hsl(var(--border))] px-4 py-3 bg-[hsl(var(--card))]">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            placeholder={pinned.length > 0 ? `Ask about your ${pinned.length} pinned captures...` : 'Ask anything about your craft...'}
            className="w-full bg-transparent text-sm font-sans text-[hsl(var(--text-primary))] placeholder:text-[hsl(var(--text-muted))] resize-none focus:outline-none"
          />
          <div className="flex items-center justify-between mt-1">
            <span className="text-[10px] font-sans text-[hsl(var(--text-muted))]">
              {pinned.length > 0 ? `${pinned.length} captures as context` : 'Pin captures from sidebar to add context'}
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

export default ChatContext_A;
