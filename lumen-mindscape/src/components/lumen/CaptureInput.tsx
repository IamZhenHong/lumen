import { useState, useRef, useEffect } from "react";
import { ArrowRight } from "lucide-react";

interface CaptureInputProps {
  onCapture: (text: string) => void;
}

const CaptureInput = ({ onCapture }: CaptureInputProps) => {
  const [text, setText] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const isUrl = text.trim().startsWith("http");

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = textareaRef.current.scrollHeight + "px";
    }
  }, [text]);

  const handleSubmit = () => {
    if (!text.trim()) return;
    onCapture(text.trim());
    setText("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="bg-card border-b border-border px-4 py-3">
      <div className="relative">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Paste anything — a link, a thought, a quote, a question."
          rows={1}
          className="w-full bg-transparent text-sm text-lumen-text-primary placeholder:text-lumen-text-muted resize-none focus:outline-none"
        />
        <div className="flex items-center justify-between mt-1">
          <div>
            {isUrl && (
              <span className="text-[11px] text-lumen-amber-dim border border-lumen-amber-dim rounded-full px-2 py-0.5">
                URL detected
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[11px] text-lumen-text-muted">⌘↵</span>
            {text.trim() && (
              <button onClick={handleSubmit} className="text-lumen-amber hover:opacity-80 transition-opacity">
                <ArrowRight size={16} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CaptureInput;
