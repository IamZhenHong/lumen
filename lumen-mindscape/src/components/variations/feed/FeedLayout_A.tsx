// Variation A — "Pinterest masonry"
// Two unequal columns (58%/38%). Cards stack at natural height.
// Connection cards float to top with amber accent.

import { focusData, captures, connections, aiSynthesis, sessions, peripherals } from '@/data/placeholderData';
import CaptureCard_A from '../cards/CaptureCard_A';
import ConnectionCard_A from '../cards/ConnectionCard_A';
import AISynthesisCard_A from '../cards/AISynthesisCard_A';
import SessionCard_A from '../cards/SessionCard_A';
import JobCard_A from '../cards/JobCard_A';

const FeedLayout_A = () => {
  return (
    <div className="w-full">
      {/* Focus strip */}
      <div className="bg-[hsl(var(--card))] px-4 py-3 mb-3">
        <div className="flex items-start justify-between">
          <div>
            <span className="block text-[11px] uppercase tracking-[0.12em] font-sans text-[hsl(var(--amber))] mb-1">{focusData.craft}</span>
            <p className="text-sm font-serif text-[hsl(var(--text-primary))]">{focusData.focus}</p>
          </div>
          <span className="ml-3 shrink-0 text-[11px] font-sans bg-[hsl(var(--amber))] text-[hsl(var(--primary-foreground))] px-2 py-0.5 rounded-full">
            {focusData.questions.length} questions
          </span>
        </div>
      </div>

      {/* Masonry layout */}
      <div className="px-4">
        <div className="flex gap-3">
          {/* Left column 58% */}
          <div className="w-full md:w-[58%] space-y-3">
            {connections.map((conn) => (
              <ConnectionCard_A key={conn.id} {...conn} />
            ))}
            <CaptureCard_A {...captures[0]} />
            <AISynthesisCard_A {...aiSynthesis[0]} />
            <CaptureCard_A {...captures[2]} />
            <CaptureCard_A {...captures[4]} />
          </div>

          {/* Right column 38% */}
          <div className="hidden md:block w-[38%] space-y-3">
            <CaptureCard_A {...captures[1]} />
            <SessionCard_A {...sessions[0]} />
            <JobCard_A label="Researching" />
            <CaptureCard_A {...captures[3]} />
            <SessionCard_A {...sessions[1]} />
          </div>
        </div>

        {/* Peripheral section */}
        <div className="mt-6 pt-4 border-t border-[hsl(var(--border-subtle))]">
          <span className="block text-[11px] uppercase tracking-[0.12em] font-sans text-[hsl(var(--text-muted))] mb-3">Further reading</span>
          <div className="flex gap-3 opacity-70">
            <div className="w-full md:w-[58%] space-y-3">
              <CaptureCard_A {...peripherals[0]} />
              <CaptureCard_A {...peripherals[2]} />
            </div>
            <div className="hidden md:block w-[38%] space-y-3">
              <CaptureCard_A {...peripherals[1]} />
              <CaptureCard_A {...peripherals[3]} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FeedLayout_A;
