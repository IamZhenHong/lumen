// Variation B — "@-mention inline + suggestion drawer"
// No persistent sidebar. Instead, typing @ in the chat input opens a
// dropdown of captures to reference inline — like Cursor's @file,
// Notion's @page, or Slack's @mention. The AI sees referenced captures
// as context.
//
// Additionally: a collapsible "suggested context" drawer above the input
// that shows AI-recommended captures relevant to the current conversation.
//
// Pattern: Type → Reference → Converse (inline flow)
// Best for: fast, keyboard-driven users who don't want a sidebar.

import { useState, useRef, useEffect } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, X, Sparkles } from 'lucide-react';
import { captures, chatMessages, focusData, type CaptureItem } from '@/data/placeholderData';

interface Props {
  craftName?: string;
}

const suggestedCaptures = [captures[0], captures[2], captures[7]];

const ChatContext_B = ({ craftName = focusData.craft }: Props) => {
  const [messages, setMessages] = useState(chatMessages);
  const [input, setInput] = useState('');
  const [referenced, setReferenced] = useState<CaptureItem[]>([captures[0]]);
  const [showMentionPicker, setShowMentionPicker] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [cursorPos, setCursorPos] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null);

  const filteredMentions = mentionQuery
    ? captures.filter((c) =>
        c.title.toLowerCase().includes(mentionQuery.toLowerCase()) ||
        c.concepts.some((t) => t.toLowerCase().includes(mentionQuery.toLowerCase()))
      )
    : captures.slice(0, 6);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [input]);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    const pos = e.target.selectionStart || 0;
    setInput(val);
    setCursorPos(pos);

    // Check for @ trigger
    const textBeforeCursor = val.slice(0, pos);
    const atMatch = textBeforeCursor.match(/@(\w*)$/);
    if (atMatch) {
      setShowMentionPicker(true);
      setMentionQuery(atMatch[1]);
    } else {
      setShowMentionPicker(false);
      setMentionQuery('');
    }
  };

  const insertMention = (item: CaptureItem) => {
    // Replace @query with the reference
    const textBeforeCursor = input.slice(0, cursorPos);
    const atMatch = textBeforeCursor.match(/@(\w*)$/);
    if (atMatch) {
      const before = textBeforeCursor.slice(0, atMatch.index);
      const after = input.slice(cursorPos);
      const shortTitle = item.title.length > 40 ? item.title.slice(0, 40) + '...' : item.title;
      setInput(`${before}[${shortTitle}] ${after}`);
    }
    if (!referenced.some((r) => r.id === item.id)) {
      setReferenced((prev) => [...prev, item]);
    }
    setShowMentionPicker(false);
    textareaRef.current?.focus();
  };

  const addSuggested = (item: CaptureItem) => {
    if (!referenced.some((r) => r.id === item.id)) {
      setReferenced((prev) => [...prev, item]);
    }
  };

  const removeRef = (id: string) => {
    setReferenced((prev) => prev.filter((r) => r.id !== id));
  };

  const handleSend = () => {
    if (!input.trim()) return;
    setMessages((prev) => [...prev, { role: 'user' as const, content: input.trim() }]);
    setInput('');
    setShowMentionPicker(false);
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant' as const, content: `Looking at the ${referenced.length} captures you referenced — the through-line is clear. Your enterprise conversion challenge is a process-readiness problem masquerading as a feature problem. The security questionnaire failure and MVEP insight converge on the same point.` },
      ]);
    }, 800);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSend();
    }
    if (e.key === 'Escape' && showMentionPicker) {
      setShowMentionPicker(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[hsl(var(--bg-primary))]">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[hsl(var(--border))]">
        <div className="flex items-center gap-2">
          <span className="text-[12px] font-sans text-[hsl(var(--amber))]">{craftName}</span>
          {referenced.length > 0 && (
            <span className="text-[10px] font-sans bg-[hsl(var(--muted))] text-[hsl(var(--amber-text))] px-1.5 py-0.5 rounded-full">
              {referenced.length} referenced
            </span>
          )}
        </div>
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

      {/* AI-suggested context drawer */}
      <div className="border-t border-[hsl(var(--border-subtle))]">
        <button
          onClick={() => setShowSuggestions(!showSuggestions)}
          className="w-full flex items-center justify-between px-4 py-1.5 text-[10px] font-sans text-[hsl(var(--text-muted))] hover:text-[hsl(var(--text-secondary))] transition-colors"
        >
          <span className="flex items-center gap-1">
            <Sparkles size={10} className="text-[hsl(var(--amber-dim))]" />
            Suggested context
          </span>
          {showSuggestions ? <ChevronDown size={10} /> : <ChevronUp size={10} />}
        </button>
        {showSuggestions && (
          <div className="px-4 pb-2 space-y-1">
            {suggestedCaptures
              .filter((s) => !referenced.some((r) => r.id === s.id))
              .slice(0, 3)
              .map((item) => (
                <button
                  key={item.id}
                  onClick={() => addSuggested(item)}
                  className="w-full text-left flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-[hsl(var(--bg-secondary))] transition-colors group"
                >
                  <Plus size={10} className="text-[hsl(var(--text-muted))] group-hover:text-[hsl(var(--amber))] shrink-0" />
                  <span className="text-[11px] font-serif text-[hsl(var(--text-secondary))] line-clamp-1">{item.title}</span>
                  <span className="text-[9px] font-sans text-[hsl(var(--text-muted))] shrink-0">{item.type}</span>
                </button>
              ))}
          </div>
        )}
      </div>

      {/* Referenced captures chips */}
      {referenced.length > 0 && (
        <div className="px-4 py-2 border-t border-[hsl(var(--border-subtle))] overflow-x-auto">
          <div className="flex gap-1.5">
            {referenced.map((item) => (
              <span
                key={item.id}
                className="shrink-0 flex items-center gap-1 text-[10px] font-sans bg-[hsl(var(--bg-tertiary))] text-[hsl(var(--text-secondary))] border border-[hsl(var(--border))] pl-2 pr-1 py-0.5 rounded-md"
              >
                <span className="max-w-[100px] truncate">{item.title}</span>
                <button onClick={() => removeRef(item.id)} className="text-[hsl(var(--text-muted))] hover:text-[hsl(var(--text-secondary))]">
                  <X size={9} />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Input area with @mention picker */}
      <div className="relative border-t border-[hsl(var(--border))] px-4 py-3 bg-[hsl(var(--card))]">
        {/* Mention picker dropdown */}
        {showMentionPicker && (
          <div
            ref={pickerRef}
            className="absolute bottom-full left-4 right-4 mb-1 bg-[hsl(var(--bg-secondary))] border border-[hsl(var(--border))] rounded-lg shadow-lg max-h-[200px] overflow-y-auto z-10"
          >
            <div className="px-3 py-1.5 border-b border-[hsl(var(--border-subtle))]">
              <span className="text-[10px] font-sans text-[hsl(var(--text-muted))]">
                Reference a capture — type to filter
              </span>
            </div>
            {filteredMentions.map((item) => (
              <button
                key={item.id}
                onClick={() => insertMention(item)}
                className="w-full text-left px-3 py-2 hover:bg-[hsl(var(--bg-tertiary))] transition-colors border-b border-[hsl(var(--border-subtle))] last:border-0"
              >
                <p className="text-[12px] font-serif text-[hsl(var(--text-primary))] line-clamp-1">{item.title}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[9px] font-sans text-[hsl(var(--amber-text))]">{item.type}</span>
                  <span className="text-[9px] font-sans text-[hsl(var(--text-muted))]">{item.timestamp}</span>
                </div>
              </button>
            ))}
          </div>
        )}

        <textarea
          ref={textareaRef}
          value={input}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          rows={1}
          placeholder="Ask anything... type @ to reference a capture"
          className="w-full bg-transparent text-sm font-sans text-[hsl(var(--text-primary))] placeholder:text-[hsl(var(--text-muted))] resize-none focus:outline-none"
        />
        <div className="flex items-center justify-between mt-1">
          <span className="text-[10px] font-sans text-[hsl(var(--text-muted))]">@ to reference</span>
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
  );
};

export default ChatContext_B;
