// Variation B — "Editorial single column"
// Centred, max-width 640px. Full width cards. Breathing room.
// Like a morning briefing from someone who knows your craft.

import { focusData, captures, connections, aiSynthesis, sessions, peripherals } from '@/data/placeholderData';
import CaptureCard_A from '../cards/CaptureCard_A';
import ConnectionCard_A from '../cards/ConnectionCard_A';
import AISynthesisCard_A from '../cards/AISynthesisCard_A';
import SessionCard_B from '../cards/SessionCard_B';
import JobCard_C from '../cards/JobCard_C';

const FeedLayout_B = () => {
  return (
    <div className="max-w-[640px] mx-auto px-4">
      {/* Focus strip */}
      <div className="bg-[hsl(var(--card))] rounded-lg px-4 py-4 mb-5">
        <span className="block text-[11px] uppercase tracking-[0.12em] font-sans text-[hsl(var(--amber))] mb-2">{focusData.craft}</span>
        <p className="text-[16px] font-serif text-[hsl(var(--text-primary))] leading-relaxed">{focusData.focus}</p>
        <div className="mt-3 space-y-1">
          {focusData.questions.map((q, i) => (
            <p key={i} className="text-[13px] font-sans text-[hsl(var(--text-secondary))]">{q}</p>
          ))}
        </div>
      </div>

      {/* Feed items */}
      <div className="space-y-4">
        {/* Connections first — visually larger */}
        {connections.map((conn) => (
          <div key={conn.id} className="scale-[1.0]">
            <ConnectionCard_A {...conn} />
          </div>
        ))}

        <AISynthesisCard_A {...aiSynthesis[0]} />

        {captures.slice(0, 5).map((cap) => (
          <CaptureCard_A key={cap.id} {...cap} />
        ))}

        {sessions.map((s) => (
          <SessionCard_B key={s.id} {...s} />
        ))}

        <JobCard_C label="Researching" />

        {captures.slice(5).map((cap) => (
          <CaptureCard_A key={cap.id} {...cap} />
        ))}
      </div>

      {/* Peripheral section */}
      <div className="mt-8 pt-4 border-t border-[hsl(var(--border-subtle))]">
        <span className="block text-[11px] uppercase tracking-[0.12em] font-sans text-[hsl(var(--text-muted))] mb-3">Further reading</span>
        <div className="space-y-3 opacity-70">
          {peripherals.map((p) => (
            <CaptureCard_A key={p.id} {...p} />
          ))}
        </div>
      </div>
    </div>
  );
};

export default FeedLayout_B;
