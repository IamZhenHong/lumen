import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Plus, Search, X, MessageCircle, ChevronRight } from "lucide-react";
import {
  createChatSession,
  listChatSessions,
  getChatMessages,
  streamChat,
  searchCaptures,
  fetchFeed,
} from "@/lib/api";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface Session {
  id: string;
  title: string | null;
  created_at: string;
  updated_at: string;
}

interface ContextCard {
  id: string;
  title: string;
  type: string;
  excerpt: string;
  content?: string;
}

interface FeedItem {
  type: string;
  data: any;
  sort_key: string;
}

// --- Inline search popup (triggered by /) ---

const InlineSearch = ({
  query,
  onSelect,
  onClose,
}: {
  query: string;
  onSelect: (card: ContextCard) => void;
  onClose: () => void;
}) => {
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const data = await searchCaptures(query);
        setResults(data.results || []);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  if (!query && results.length === 0) return null;

  return (
    <div className="absolute bottom-full left-0 right-0 mb-2 bg-card border border-border rounded-lg shadow-lg max-h-[300px] overflow-y-auto z-50">
      <div className="flex items-center justify-between px-3 py-2 border-b border-border">
        <span className="text-[11px] text-lumen-text-muted">
          {loading ? "Searching..." : `${results.length} results`}
        </span>
        <button onClick={onClose} className="text-lumen-text-muted hover:text-lumen-text-secondary">
          <X size={12} />
        </button>
      </div>
      {results.map((r) => (
        <button
          key={r.id}
          onClick={() => {
            onSelect({
              id: r.id,
              title: r.title || "Untitled",
              type: r.type || "capture",
              excerpt: (r.processed_content || "").slice(0, 100),
              content: r.processed_content || "",
            });
            onClose();
          }}
          className="w-full text-left px-3 py-2 hover:bg-muted/50 transition-colors border-b border-border/50 last:border-0"
        >
          <span className="text-[10px] font-mono text-lumen-amber-text bg-muted px-1 py-0.5 rounded-full">
            {r.type || "capture"}
          </span>
          <p className="text-[13px] text-lumen-text-primary mt-0.5 line-clamp-1">{r.title || "Untitled"}</p>
          <p className="text-[11px] text-lumen-text-muted line-clamp-1">{r.processed_content?.slice(0, 80)}</p>
        </button>
      ))}
      {!loading && results.length === 0 && query && (
        <p className="text-[12px] text-lumen-text-muted text-center py-4">No matches</p>
      )}
    </div>
  );
};

// --- Context chips above input (with hover preview) ---

const ContextChip = ({
  card,
  onRemove,
}: {
  card: ContextCard;
  onRemove: () => void;
}) => {
  const [showPreview, setShowPreview] = useState(false);

  return (
    <div className="relative">
      <div
        className="flex items-center gap-1.5 bg-muted/50 border border-border rounded-md px-2 py-1 cursor-pointer hover:border-lumen-amber-dim transition-colors"
        onMouseEnter={() => setShowPreview(true)}
        onMouseLeave={() => setShowPreview(false)}
      >
        <span className="text-[10px] font-mono text-lumen-amber">{card.type}</span>
        <span className="text-[11px] text-lumen-text-secondary truncate max-w-[200px]">{card.title}</span>
        <button
          onClick={(e) => { e.stopPropagation(); onRemove(); }}
          className="text-lumen-text-muted hover:text-lumen-text-secondary ml-0.5"
        >
          <X size={10} />
        </button>
      </div>
      {showPreview && (card.content || card.excerpt) && (
        <div className="absolute bottom-full left-0 mb-2 w-[320px] bg-card border border-border rounded-lg p-3 shadow-lg z-50">
          <div className="flex items-center gap-1.5 mb-1.5">
            <span className="text-[9px] font-mono text-lumen-amber-text bg-muted px-1 py-0.5 rounded-full">{card.type}</span>
          </div>
          <p className="text-[13px] font-serif text-lumen-text-primary font-medium leading-snug">{card.title}</p>
          <p className="text-[11px] text-lumen-text-secondary mt-1.5 leading-relaxed whitespace-pre-wrap line-clamp-6">
            {card.content || card.excerpt}
          </p>
        </div>
      )}
    </div>
  );
};

// --- Mini sidebar card (with hover detail) ---

const MiniCard = ({
  item,
  onAdd,
}: {
  item: FeedItem;
  onAdd: (card: ContextCard) => void;
}) => {
  const [showDetail, setShowDetail] = useState(false);
  const d = item.data;
  const title = d.title || d.reasoning || d.content?.slice(0, 50) || "Untitled";
  const type = item.type === "capture" ? (d.category || "note") : item.type;
  const fullContent = d.processed_content || d.content || d.reasoning || "";

  return (
    <div className="relative">
      <button
        onClick={() =>
          onAdd({
            id: d.id,
            title,
            type,
            excerpt: fullContent.slice(0, 100),
            content: fullContent,
          })
        }
        onMouseEnter={() => setShowDetail(true)}
        onMouseLeave={() => setShowDetail(false)}
        className="w-full text-left p-2.5 hover:bg-muted/30 transition-colors border-b border-border/30"
      >
        <div className="flex items-center gap-1.5 mb-0.5">
          <span className="text-[9px] font-mono text-lumen-amber-text bg-muted px-1 py-0.5 rounded-full">{type}</span>
          <span className="text-[9px] text-lumen-text-muted">click to add</span>
        </div>
        <p className="text-[12px] text-lumen-text-primary line-clamp-2 leading-snug">{title}</p>
        {fullContent && (
          <p className="text-[10px] text-lumen-text-muted mt-0.5 line-clamp-1">{fullContent.slice(0, 80)}</p>
        )}
      </button>

      {/* Hover detail popover */}
      {showDetail && fullContent && (
        <div className="absolute left-full top-0 ml-2 w-[300px] bg-card border border-border rounded-lg p-3 shadow-lg z-50">
          <div className="flex items-center gap-1.5 mb-1.5">
            <span className="text-[9px] font-mono text-lumen-amber-text bg-muted px-1 py-0.5 rounded-full">{type}</span>
          </div>
          <p className="text-[13px] font-serif text-lumen-text-primary font-medium leading-snug">{title}</p>
          <p className="text-[11px] text-lumen-text-secondary mt-1.5 leading-relaxed whitespace-pre-wrap">
            {fullContent}
          </p>
        </div>
      )}
    </div>
  );
};

// --- Sidebar search result (with hover detail) ---

const SidebarSearchResult = ({
  result,
  onAdd,
}: {
  result: any;
  onAdd: () => void;
}) => {
  const [showDetail, setShowDetail] = useState(false);
  const content = result.processed_content || "";

  return (
    <div className="relative">
      <button
        onClick={onAdd}
        onMouseEnter={() => setShowDetail(true)}
        onMouseLeave={() => setShowDetail(false)}
        className="w-full text-left p-2.5 hover:bg-muted/30 transition-colors border-b border-border/30"
      >
        <div className="flex items-center justify-between">
          <span className="text-[9px] font-mono text-lumen-amber-text bg-muted px-1 py-0.5 rounded-full">
            {result.type || "capture"}
          </span>
          <span className="text-[9px] text-lumen-text-muted">
            {Math.round(result.similarity * 100)}%
          </span>
        </div>
        <p className="text-[12px] text-lumen-text-primary mt-0.5 line-clamp-2">{result.title || "Untitled"}</p>
      </button>

      {showDetail && content && (
        <div className="absolute left-full top-0 ml-2 w-[300px] bg-card border border-border rounded-lg p-3 shadow-lg z-50">
          <div className="flex items-center gap-1.5 mb-1.5">
            <span className="text-[9px] font-mono text-lumen-amber-text bg-muted px-1 py-0.5 rounded-full">
              {result.type || "capture"}
            </span>
            <span className="text-[9px] text-lumen-text-muted">
              {Math.round(result.similarity * 100)}% match
            </span>
          </div>
          <p className="text-[13px] font-serif text-lumen-text-primary font-medium leading-snug">{result.title || "Untitled"}</p>
          <p className="text-[11px] text-lumen-text-secondary mt-1.5 leading-relaxed whitespace-pre-wrap">
            {content}
          </p>
        </div>
      )}
    </div>
  );
};

// --- Main Chat Page ---

const Chat = () => {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [contextCards, setContextCards] = useState<ContextCard[]>([]);

  // Sidebar state
  const [sidebarTab, setSidebarTab] = useState<"sessions" | "feed" | "search">("sessions");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [feedItems, setFeedItems] = useState<FeedItem[]>([]);
  const [sidebarQuery, setSidebarQuery] = useState("");
  const [sidebarResults, setSidebarResults] = useState<any[]>([]);
  const [sidebarSearching, setSidebarSearching] = useState(false);

  // Inline search state
  const [showInlineSearch, setShowInlineSearch] = useState(false);
  const [inlineQuery, setInlineQuery] = useState("");

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + "px";
    }
  }, [input]);

  // Scroll to bottom on new messages
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  // Load sessions on mount
  useEffect(() => {
    listChatSessions().then(setSessions).catch(() => {});
    fetchFeed(undefined, 50).then((d) => setFeedItems(d.items || [])).catch(() => {});
  }, []);

  // Load messages when session changes
  useEffect(() => {
    if (!activeSessionId) {
      setMessages([]);
      return;
    }
    getChatMessages(activeSessionId).then((msgs) => {
      setMessages(msgs.map((m: any) => ({ role: m.role, content: m.content })));
    }).catch(() => {});
  }, [activeSessionId]);

  // Sidebar search
  useEffect(() => {
    if (sidebarTab !== "search" || !sidebarQuery.trim()) {
      setSidebarResults([]);
      return;
    }
    setSidebarSearching(true);
    const timer = setTimeout(async () => {
      try {
        const data = await searchCaptures(sidebarQuery);
        setSidebarResults(data.results || []);
      } catch {
        setSidebarResults([]);
      } finally {
        setSidebarSearching(false);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [sidebarQuery, sidebarTab]);

  const handleNewSession = async () => {
    try {
      const session = await createChatSession();
      setSessions((prev) => [session, ...prev]);
      setActiveSessionId(session.id);
      setMessages([]);
      setContextCards([]);
    } catch (err) {
      console.error("Failed to create session:", err);
    }
  };

  const handleSelectSession = (session: Session) => {
    setActiveSessionId(session.id);
    setContextCards([]);
  };

  const addContextCard = (card: ContextCard) => {
    if (contextCards.some((c) => c.id === card.id)) return;
    setContextCards((prev) => [...prev, card]);
  };

  const removeContextCard = (id: string) => {
    setContextCards((prev) => prev.filter((c) => c.id !== id));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setInput(val);

    // Detect /search trigger
    const match = val.match(/\/(\S*)$/);
    if (match) {
      setShowInlineSearch(true);
      setInlineQuery(match[1]);
    } else {
      setShowInlineSearch(false);
      setInlineQuery("");
    }
  };

  const handleInlineSelect = (card: ContextCard) => {
    addContextCard(card);
    // Remove the /query from input
    setInput((prev) => prev.replace(/\/\S*$/, "").trimEnd());
    setShowInlineSearch(false);
  };

  const handleSend = async () => {
    if (!input.trim() || streaming) return;
    const userMsg = input.trim();
    setInput("");
    setShowInlineSearch(false);

    // Create session if needed
    let sid = activeSessionId;
    if (!sid) {
      try {
        const session = await createChatSession();
        setSessions((prev) => [session, ...prev]);
        setActiveSessionId(session.id);
        sid = session.id;
      } catch {
        return;
      }
    }

    setMessages((prev) => [...prev, { role: "user", content: userMsg }]);
    setStreaming(true);
    setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

    const ctxIds = contextCards.map((c) => c.id);

    streamChat(
      sid,
      userMsg,
      ctxIds,
      (text) => {
        setMessages((prev) => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          if (last.role === "assistant") {
            updated[updated.length - 1] = { ...last, content: last.content + text };
          }
          return updated;
        });
      },
      () => {
        setStreaming(false);
        setContextCards([]);
        // Refresh sessions to get auto-generated title
        listChatSessions().then(setSessions).catch(() => {});
      },
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      handleSend();
    }
    if (e.key === "Escape" && showInlineSearch) {
      setShowInlineSearch(false);
    }
  };

  return (
    <div className="h-screen flex bg-background">
      {/* Left sidebar */}
      {sidebarOpen && (
        <div className="w-[300px] border-r border-border flex flex-col flex-shrink-0">
          {/* Sidebar header */}
          <div className="flex items-center justify-between px-3 py-3 border-b border-border">
            <button
              onClick={() => navigate("/feed")}
              className="text-lumen-text-muted hover:text-lumen-text-secondary transition-colors"
            >
              <ArrowLeft size={16} />
            </button>
            <span className="text-[12px] text-lumen-text-muted">Chat</span>
            <button
              onClick={handleNewSession}
              className="text-lumen-text-muted hover:text-lumen-amber transition-colors"
              title="New session"
            >
              <Plus size={16} />
            </button>
          </div>

          {/* Sidebar tabs */}
          <div className="flex border-b border-border">
            {(["sessions", "feed", "search"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setSidebarTab(tab)}
                className={`flex-1 py-2 text-[11px] uppercase tracking-wider transition-colors ${
                  sidebarTab === tab
                    ? "text-lumen-amber border-b border-lumen-amber"
                    : "text-lumen-text-muted hover:text-lumen-text-secondary"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Sidebar content */}
          <div className="flex-1 overflow-y-auto">
            {sidebarTab === "sessions" && (
              <div>
                {sessions.length === 0 ? (
                  <p className="text-[12px] text-lumen-text-muted text-center py-8">
                    No sessions yet
                  </p>
                ) : (
                  sessions.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => handleSelectSession(s)}
                      className={`w-full text-left px-3 py-2.5 border-b border-border/30 transition-colors ${
                        activeSessionId === s.id ? "bg-muted/30" : "hover:bg-muted/20"
                      }`}
                    >
                      <p className="text-[13px] text-lumen-text-primary line-clamp-1">
                        {s.title || "New session"}
                      </p>
                      <p className="text-[10px] text-lumen-text-muted mt-0.5">
                        {new Date(s.updated_at).toLocaleDateString()}
                      </p>
                    </button>
                  ))
                )}
              </div>
            )}

            {sidebarTab === "feed" && (
              <div>
                {feedItems.length === 0 ? (
                  <p className="text-[12px] text-lumen-text-muted text-center py-8">No captures yet</p>
                ) : (
                  feedItems.map((item, i) => (
                    <MiniCard key={item.data?.id || i} item={item} onAdd={addContextCard} />
                  ))
                )}
              </div>
            )}

            {sidebarTab === "search" && (
              <div>
                <div className="px-3 py-2 border-b border-border">
                  <div className="flex items-center gap-2 bg-muted/30 rounded-md px-2 py-1.5">
                    <Search size={12} className="text-lumen-text-muted" />
                    <input
                      value={sidebarQuery}
                      onChange={(e) => setSidebarQuery(e.target.value)}
                      placeholder="Search landscape..."
                      className="flex-1 bg-transparent text-[12px] text-lumen-text-primary placeholder:text-lumen-text-muted focus:outline-none"
                    />
                  </div>
                </div>
                {sidebarSearching && (
                  <p className="text-[12px] text-lumen-text-muted text-center py-4">Searching...</p>
                )}
                {sidebarResults.map((r) => (
                  <SidebarSearchResult
                    key={r.id}
                    result={r}
                    onAdd={() =>
                      addContextCard({
                        id: r.id,
                        title: r.title || "Untitled",
                        type: r.type || "capture",
                        excerpt: (r.processed_content || "").slice(0, 100),
                        content: r.processed_content || "",
                      })
                    }
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main chat area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Chat header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border flex-shrink-0">
          <div className="flex items-center gap-3">
            {!sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="text-lumen-text-muted hover:text-lumen-text-secondary transition-colors"
              >
                <ChevronRight size={16} />
              </button>
            )}
            {sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(false)}
                className="text-lumen-text-muted hover:text-lumen-text-secondary transition-colors"
              >
                <ArrowLeft size={16} />
              </button>
            )}
            <span className="text-[13px] text-lumen-text-secondary">
              {activeSessionId
                ? sessions.find((s) => s.id === activeSessionId)?.title || "New session"
                : "Select or start a session"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-lumen-text-muted">
              {contextCards.length > 0 && `${contextCards.length} context cards`}
            </span>
            <button
              onClick={handleNewSession}
              className="text-[12px] text-lumen-text-muted hover:text-lumen-amber transition-colors"
            >
              New session
            </button>
          </div>
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center px-4">
              <MessageCircle size={32} className="text-lumen-text-muted mb-3 opacity-30" />
              <p className="font-serif text-[15px] text-lumen-text-secondary">
                {activeSessionId ? "Start the conversation." : "Start a new session to begin."}
              </p>
              <p className="text-[12px] text-lumen-text-muted mt-1.5 max-w-[360px]">
                Type <span className="font-mono text-lumen-amber">/</span> to search your landscape and attach cards as context.
                Or browse the sidebar to pick captures.
              </p>
            </div>
          ) : (
            <div className="max-w-[720px] mx-auto px-4 py-6 space-y-8">
              {messages.map((msg, i) => (
                <div key={i}>
                  <span
                    className={`block text-[11px] mb-1.5 ${
                      msg.role === "assistant" ? "text-lumen-amber" : "text-lumen-text-muted"
                    }`}
                  >
                    {msg.role === "assistant" ? "Lumen" : "You"}
                  </span>
                  <div
                    className={
                      msg.role === "assistant"
                        ? "border-l-[2px] border-lumen-amber-dim pl-4"
                        : ""
                    }
                  >
                    <p
                      className={`leading-relaxed whitespace-pre-wrap ${
                        msg.role === "assistant"
                          ? "text-[14px] font-serif text-lumen-text-secondary"
                          : "text-[14px] text-lumen-text-primary"
                      }`}
                    >
                      {msg.content}
                      {streaming && i === messages.length - 1 && msg.role === "assistant" && (
                        <span className="animate-pulse">|</span>
                      )}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Input area */}
        <div className="border-t border-border px-4 py-3 flex-shrink-0">
          {/* Context chips */}
          {contextCards.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {contextCards.map((card) => (
                <ContextChip key={card.id} card={card} onRemove={() => removeContextCard(card.id)} />
              ))}
            </div>
          )}

          {/* Input with inline search */}
          <div className="relative max-w-[720px] mx-auto">
            {showInlineSearch && (
              <InlineSearch
                query={inlineQuery}
                onSelect={handleInlineSelect}
                onClose={() => setShowInlineSearch(false)}
              />
            )}
            <div className="flex items-end gap-3 bg-card border border-border rounded-lg px-4 py-3">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                rows={1}
                placeholder={streaming ? "Thinking..." : "Ask anything... (/ to search cards, Cmd+Enter to send)"}
                disabled={streaming}
                className="flex-1 bg-transparent text-[14px] text-lumen-text-primary placeholder:text-lumen-text-muted resize-none focus:outline-none disabled:opacity-50 leading-relaxed"
              />
              <button
                onClick={handleSend}
                disabled={streaming || !input.trim()}
                className="text-lumen-amber hover:opacity-80 transition-opacity disabled:opacity-20 pb-0.5"
              >
                <ChevronRight size={20} />
              </button>
            </div>
            <p className="text-[10px] text-lumen-text-muted mt-1.5 text-center">
              Type <span className="font-mono">/</span> to search landscape &middot; Click cards in sidebar to add context &middot; <span className="font-mono">Cmd+Enter</span> to send
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Chat;
