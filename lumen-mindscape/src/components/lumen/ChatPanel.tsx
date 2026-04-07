import { useState, useRef, useEffect } from "react";
import { X } from "lucide-react";
import { streamChat, createChatSession } from "@/lib/api";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface ChatPanelProps {
  onClose?: () => void;
  craftName: string;
}

const ChatPanel = ({ onClose, craftName }: ChatPanelProps) => {
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: "I'm here whenever you need to think through something. I know your craft — ask me anything about what you've been building." },
  ]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = textareaRef.current.scrollHeight + "px";
    }
  }, [input]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const ensureSession = async (): Promise<string> => {
    if (sessionId) return sessionId;
    const session = await createChatSession();
    setSessionId(session.id);
    return session.id;
  };

  const handleSend = async () => {
    if (!input.trim() || streaming) return;
    const userMsg = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMsg }]);
    setStreaming(true);

    setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

    try {
      const sid = await ensureSession();
      streamChat(
        sid,
        userMsg,
        [],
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
        () => setStreaming(false),
      );
    } catch (err) {
      console.error("Chat error:", err);
      setStreaming(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      handleSend();
    }
  };

  const handleNewSession = () => {
    setSessionId(null);
    setMessages([
      { role: "assistant", content: "New session started. What would you like to explore?" },
    ]);
  };

  return (
    <div className="flex flex-col h-full bg-background border-l border-border animate-slide-in-right">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <span className="text-[12px] text-lumen-amber">{craftName}</span>
        <div className="flex items-center gap-3">
          <button
            onClick={handleNewSession}
            className="text-[12px] text-lumen-text-muted hover:text-lumen-text-secondary transition-colors"
          >
            New session
          </button>
          {onClose && (
            <button onClick={onClose} className="text-lumen-text-muted hover:text-lumen-text-secondary transition-colors">
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
        {messages.map((msg, i) => (
          <div key={i} className={msg.role === "assistant" ? "border-l border-lumen-amber-dim pl-3" : ""}>
            <span className={`block text-[11px] mb-1 ${msg.role === "assistant" ? "text-lumen-amber" : "text-lumen-text-muted"}`}>
              {msg.role === "assistant" ? "Lumen" : "You"}
            </span>
            <p className={`leading-relaxed whitespace-pre-wrap ${
              msg.role === "assistant"
                ? "text-sm font-serif text-lumen-text-secondary"
                : "text-[13px] text-lumen-text-primary"
            }`}>
              {msg.content}
              {streaming && i === messages.length - 1 && msg.role === "assistant" && (
                <span className="animate-pulse">|</span>
              )}
            </p>
          </div>
        ))}
      </div>

      <div className="border-t border-border px-4 py-3 bg-card">
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          placeholder={streaming ? "Thinking..." : "Ask anything about your craft..."}
          disabled={streaming}
          className="w-full bg-transparent text-sm text-lumen-text-primary placeholder:text-lumen-text-muted resize-none focus:outline-none disabled:opacity-50"
        />
      </div>
    </div>
  );
};

export default ChatPanel;
