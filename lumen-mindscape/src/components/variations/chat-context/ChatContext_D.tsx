// Variation D — "Auto-context with manual override"
// No sidebar by default. The AI automatically selects relevant captures
// based on conversation content. Auto-selected context appears as a
// collapsible strip above messages. User can remove auto-selections
// or manually add more via a slide-out search panel.
//
// This is the "trust the system" approach. The AI does the work of
// finding relevant context, and the user corrects or extends.
// Like Google's "People also search for" meets Claude Projects.
//
// Pattern: Converse → System suggests → User adjusts
// Best for: users who trust the intelligence layer and want minimum friction.

import { useState, useRef, useEffect } from 'react';
import { ArrowRight, X, Search, ChevronRight, Layers, Check } from 'lucide-react';
import { captures, chatMessages, connections, focusData, type CaptureItem } from '@/data/placeholderData';

interface Props {
  craftName?: string;
}

// Simulate auto-selected context based on conversation
const autoSelected: CaptureItem[] = [captures[0], captures[2], captures[7]];

const ChatContext_D = ({ craftName = focusData.craft }: Props) => {
  const [messages, setMessages] = useState(chatMessages);
  const [input, setInput] = useState('');
  const [context, setContext] = useState<CaptureItem[]>(autoSelected);
  const [showContextPanel, setShowContextPanel] = useState(false);
  const [contextExpanded, setContextExpanded] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const searchResults = searchQuery
    ? captures.filter((c) =>
        c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.concepts.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()))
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

  const removeContext = (id: string) => {
    setContext((prev) => prev.filter((c) => c.id !== id));
  };

  const addContext = (item: CaptureItem) => {
    if (!context.some((c) => c.id === item.id)) {
      setContext((prev) => [...prev, item]);
    }
  };

  const isInContext = (id: string) => context.some((c) => c.id === id);

  const handleSend = () => {
    if (!input.trim()) return;
    setMessages((prev) => [...prev, { role: 'user' as const, content: input.trim() }]);
    setInput('');
    setTimeout(() => {
      // Simulate AI adding new auto-context
      const newAutoCapture = captures.find((c) => !context.some((ctx) => ctx.id === c.id));
      if (newAutoCapture) {
        setContext((prev) => [...prev, newAutoCapture]);
      }
      setMessages((prev) => [
        ...prev,
        { role: 'assistant' as const, content: `I pulled in one more capture that seems relevant — your note on B2B positioning strategy. Combined with what we're discussing, the thesis is sharpening: enterprise conversion requires being the obvious choice, not the better choice. Your security readiness gap is preventing you from being obvious.` },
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
    <div className="flex h-full bg-[hsl(var(--bg-primary))] relative">
      {/* Main chat */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[hsl(var(--border))]">
          <span className="text-[12px] font-sans text-[hsl(var(--amber))]">{craftName}</span>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSearchOpen(!searchOpen)}
              className={`flex items-center gap-1 text-[12px] font-sans transition-colors ${
                searchOpen ? 'text-[hsl(var(--amber))]' : 'text-[hsl(var(--text-muted))] hover:text-[hsl(var(--text-secondary))]'
              }`}
            >
              <Search size={12} />
              Add context
            </button>
            <button className="text-[12px] font-sans text-[hsl(var(--text-muted))] hover:text-[hsl(var(--text-secondary))] transition-colors">
              New session
            </button>
          </div>
        </div>

        {/* Auto-context strip */}
        <div className="border-b border-[hsl(var(--border-subtle))] bg-[hsl(var(--bg-secondary))]">
          <button
            onClick={() => setContextExpanded(!contextExpanded)}
            className="w-full flex items-center justify-between px-4 py-2 text-[10px] font-sans text-[hsl(var(--text-muted))]"
          >
            <span className="flex items-center gap-1.5">
              <Layers size={10} className="text-[hsl(var(--amber-dim))]" />
              <span className="text-[hsl(var(--amber-text))]">{context.length} captures</span>
              <span>informing this conversation</span>
              <span className="text-[hsl(var(--text-muted))]">(auto + manual)</span>
            </span>
            <ChevronRight
              size={10}
              className={`transition-transform ${contextExpanded ? 'rotate-90' : ''}`}
            />
          </button>

          {contextExpanded && (
            <div className="px-4 pb-2 space-y-1">
              {context.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2 py-1 group"
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-[hsl(var(--amber-dim))] shrink-0" />
                  <p className="text-[11px] font-serif text-[hsl(var(--text-secondary))] line-clamp-1 flex-1">{item.title}</p>
                  <span className="text-[9px] font-sans text-[hsl(var(--text-muted))]">{item.type}</span>
                  <button
                    onClick={() => removeContext(item.id)}
                    className="text-[hsl(var(--text-muted))] hover:text-[hsl(var(--text-secondary))] opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                  >
                    <X size={10} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
          {messages.map((msg, i) => (
            <div key={i}>
              <div className={msg.role === 'assistant' ? 'border-l border-[hsl(var(--amber-dim))] pl-3' : ''}>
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
              {/* Inline context citation for assistant messages */}
              {msg.role === 'assistant' && i > 0 && (
                <div className="ml-3 mt-1.5 flex items-center gap-1.5">
                  <span className="text-[9px] font-sans text-[hsl(var(--text-muted))]">Referenced:</span>
                  {context.slice(0, 2).map((c) => (
                    <span key={c.id} className="text-[9px] font-sans text-[hsl(var(--amber-dim))] bg-[hsl(var(--muted))] px-1.5 py-0.5 rounded-full">
                      {c.title.slice(0, 30)}...
                    </span>
                  ))}
                </div>
              )}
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
            placeholder="Ask anything — Lumen will find relevant captures automatically"
            className="w-full bg-transparent text-sm font-sans text-[hsl(var(--text-primary))] placeholder:text-[hsl(var(--text-muted))] resize-none focus:outline-none"
          />
          <div className="flex items-center justify-between mt-1">
            <span className="text-[10px] font-sans text-[hsl(var(--text-muted))]">
              Context auto-managed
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

      {/* === Slide-out search panel === */}
      {searchOpen && (
        <div className="w-[280px] border-l border-[hsl(var(--border))] flex flex-col animate-slide-in-right">
          <div className="flex items-center justify-between px-3 py-2.5 border-b border-[hsl(var(--border))]">
            <span className="text-[11px] uppercase tracking-[0.12em] font-sans text-[hsl(var(--text-muted))]">
              Add to context
            </span>
            <button
              onClick={() => setSearchOpen(false)}
              className="text-[hsl(var(--text-muted))] hover:text-[hsl(var(--text-secondary))] transition-colors"
            >
              <X size={12} />
            </button>
          </div>

          <div className="px-3 py-2 border-b border-[hsl(var(--border-subtle))]">
            <div className="flex items-center gap-2 bg-[hsl(var(--bg-secondary))] rounded-md px-2 py-1.5">
              <Search size={12} className="text-[hsl(var(--text-muted))] shrink-0" />
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search captures..."
                className="w-full bg-transparent text-[12px] font-sans text-[hsl(var(--text-primary))] placeholder:text-[hsl(var(--text-muted))] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {searchResults.map((item) => {
              const active = isInContext(item.id);
              return (
                <button
                  key={item.id}
                  onClick={() => active ? removeContext(item.id) : addContext(item)}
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
                      {active && <Check size={8} className="text-[hsl(var(--primary-foreground))]" />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[12px] font-serif text-[hsl(var(--text-primary))] leading-snug line-clamp-2">{item.title}</p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="text-[9px] font-sans text-[hsl(var(--amber-text))]">{item.type}</span>
                        <span className="text-[9px] font-sans text-[hsl(var(--text-muted))]">{item.timestamp}</span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatContext_D;
