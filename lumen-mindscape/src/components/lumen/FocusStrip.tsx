import { useState } from "react";

interface FocusStripProps {
  craftName: string;
  currentFocus: string;
  openQuestions: string[];
}

const FocusStrip = ({ craftName, currentFocus, openQuestions }: FocusStripProps) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      className="sticky top-11 z-20 bg-card px-4 py-3 cursor-pointer"
      onClick={() => setExpanded(!expanded)}
    >
      <div className="flex items-start justify-between">
        <div className="min-w-0 flex-1">
          <span className="block text-[11px] uppercase tracking-[0.12em] text-lumen-amber mb-1">{craftName}</span>
          <p className="text-sm font-serif text-lumen-text-primary truncate">{currentFocus}</p>
        </div>
        {openQuestions.length > 0 && (
          <span className="ml-3 shrink-0 text-[11px] bg-lumen-amber text-primary-foreground px-2 py-0.5 rounded-full">
            {openQuestions.length} questions
          </span>
        )}
      </div>
      {expanded && openQuestions.length > 0 && (
        <div className="mt-3 space-y-1.5 animate-fade-in">
          {openQuestions.map((q, i) => (
            <p key={i} className="text-[13px] text-lumen-text-secondary">{q}</p>
          ))}
        </div>
      )}
    </div>
  );
};

export default FocusStrip;
