// Variation C — "Density grid"
// Three equal columns. Compact cards. More info visible at once.
// Research dashboard feel.

import { focusData, captures, connections, aiSynthesis, sessions, peripherals } from '@/data/placeholderData';
import CaptureCard_B from '../cards/CaptureCard_B';
import ConnectionCard_C from '../cards/ConnectionCard_C';
import AISynthesisCard_B from '../cards/AISynthesisCard_B';
import SessionCard_C from '../cards/SessionCard_C';
import JobCard_C from '../cards/JobCard_C';

const FeedLayout_C = () => {
  // Interleave all items into three columns
  const allItems = [
    ...connections.map((c) => ({ type: 'connection' as const, data: c })),
    ...aiSynthesis.map((a) => ({ type: 'ai' as const, data: a })),
    ...captures.map((c) => ({ type: 'capture' as const, data: c })),
    ...sessions.map((s) => ({ type: 'session' as const, data: s })),
    { type: 'job' as const, data: { label: 'Researching' } },
  ];

  const col1 = allItems.filter((_, i) => i % 3 === 0);
  const col2 = allItems.filter((_, i) => i % 3 === 1);
  const col3 = allItems.filter((_, i) => i % 3 === 2);

  const renderItem = (item: typeof allItems[0], idx: number) => {
    switch (item.type) {
      case 'connection': {
        const d = item.data as typeof connections[0];
        return <ConnectionCard_C key={`conn-${idx}`} {...d} />;
      }
      case 'ai': {
        const d = item.data as typeof aiSynthesis[0];
        return <AISynthesisCard_B key={`ai-${idx}`} {...d} />;
      }
      case 'capture': {
        const d = item.data as typeof captures[0];
        return <CaptureCard_B key={`cap-${idx}`} {...d} />;
      }
      case 'session': {
        const d = item.data as typeof sessions[0];
        return <SessionCard_C key={`sess-${idx}`} {...d} />;
      }
      case 'job': {
        return <JobCard_C key={`job-${idx}`} label="Researching" />;
      }
    }
  };

  return (
    <div className="w-full px-4">
      {/* Focus strip — compact */}
      <div className="bg-[hsl(var(--card))] px-3 py-2.5 mb-3 rounded-lg">
        <div className="flex items-center gap-3">
          <span className="text-[11px] uppercase tracking-[0.12em] font-sans text-[hsl(var(--amber))]">{focusData.craft}</span>
          <span className="text-[12px] font-serif text-[hsl(var(--text-primary))] truncate">{focusData.focus}</span>
        </div>
      </div>

      {/* Three column grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
        <div className="space-y-2">
          {col1.map((item, i) => renderItem(item, i))}
        </div>
        <div className="space-y-2">
          {col2.map((item, i) => renderItem(item, i))}
        </div>
        <div className="hidden lg:block space-y-2">
          {col3.map((item, i) => renderItem(item, i))}
        </div>
      </div>

      {/* Peripheral section */}
      <div className="mt-4 pt-3 border-t border-[hsl(var(--border-subtle))]">
        <span className="block text-[10px] uppercase tracking-[0.12em] font-sans text-[hsl(var(--text-muted))] mb-2">Further reading</span>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 opacity-70">
          {peripherals.map((p) => (
            <CaptureCard_B key={p.id} {...p} />
          ))}
        </div>
      </div>
    </div>
  );
};

export default FeedLayout_C;
