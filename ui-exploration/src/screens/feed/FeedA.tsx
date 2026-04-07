import { captures, connections, synthesis, sessions, activeJob, profile } from '../../data';
import {
  CaptureCard, ConnectionCard, SynthesisCard,
  SessionCard, JobCard, FocusStrip, CaptureInput,
} from './Cards';

// Variation A — "Pinterest masonry"
// Two unequal columns (58%/38%). Cards at natural height.
// Connection cards float to top. Dense, accumulating feeling.

export default function FeedA() {
  // Left column: connections first, then captures
  const leftItems = [
    { type: 'connection' as const, data: connections[0] },
    { type: 'job' as const, data: activeJob },
    { type: 'capture' as const, data: captures[0] },
    { type: 'capture' as const, data: captures[2] },
    { type: 'capture' as const, data: captures[4] },
    { type: 'session' as const, data: sessions[0] },
    { type: 'capture' as const, data: captures[6] },
    { type: 'capture' as const, data: captures[8] },
    { type: 'capture' as const, data: captures[10] },
  ];

  // Right column: synthesis, connection, captures
  const rightItems = [
    { type: 'synthesis' as const, data: synthesis },
    { type: 'connection' as const, data: connections[1] },
    { type: 'capture' as const, data: captures[1] },
    { type: 'capture' as const, data: captures[3] },
    { type: 'capture' as const, data: captures[5] },
    { type: 'capture' as const, data: captures[7] },
    { type: 'capture' as const, data: captures[9] },
    { type: 'capture' as const, data: captures[11] },
  ];

  const peripheralCaptures = captures.slice(10);

  return (
    <div style={{
      background: 'var(--bg-primary)',
      minHeight: '100%',
      display: 'flex',
      flexDirection: 'column',
    }}>
      {/* Focus strip — pinned */}
      <FocusStrip
        craft={profile.craft}
        currentFocus={profile.currentFocus}
        questionCount={profile.openQuestions.length}
      />

      {/* Capture input */}
      <CaptureInput />

      {/* Masonry layout */}
      <div style={{
        display: 'flex',
        gap: 16,
        padding: '16px 24px',
        alignItems: 'flex-start',
      }}>
        {/* Left column — 58% */}
        <div style={{ flex: '0 0 58%', display: 'flex', flexDirection: 'column', gap: 12 }}>
          {leftItems.map((item, i) => {
            if (item.type === 'connection') return <ConnectionCard key={`l-${i}`} connection={item.data as any} />;
            if (item.type === 'synthesis') return <SynthesisCard key={`l-${i}`} synthesis={item.data as any} />;
            if (item.type === 'session') return <SessionCard key={`l-${i}`} session={item.data as any} />;
            if (item.type === 'job') return <JobCard key={`l-${i}`} job={item.data as any} />;
            return <CaptureCard key={`l-${i}`} capture={item.data as any} />;
          })}
        </div>

        {/* Right column — 38% */}
        <div style={{ flex: '0 0 38%', display: 'flex', flexDirection: 'column', gap: 12 }}>
          {rightItems.map((item, i) => {
            if (item.type === 'connection') return <ConnectionCard key={`r-${i}`} connection={item.data as any} />;
            if (item.type === 'synthesis') return <SynthesisCard key={`r-${i}`} synthesis={item.data as any} />;
            if (item.type === 'session') return <SessionCard key={`r-${i}`} session={item.data as any} />;
            if (item.type === 'job') return <JobCard key={`r-${i}`} job={item.data as any} />;
            return <CaptureCard key={`r-${i}`} capture={item.data as any} />;
          })}
        </div>
      </div>

      {/* Peripheral section */}
      <div style={{ padding: '0 24px 32px' }}>
        <div style={{
          borderTop: '1px solid var(--border)',
          paddingTop: 20,
          marginTop: 8,
        }}>
          <div style={{
            fontSize: 11,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color: 'var(--text-muted)',
            fontFamily: 'var(--font-sans)',
            marginBottom: 16,
          }}>
            Further reading
          </div>
          <div style={{
            display: 'flex',
            gap: 12,
            opacity: 0.7,
          }}>
            <div style={{ flex: '0 0 58%', display: 'flex', flexDirection: 'column', gap: 12 }}>
              {peripheralCaptures.slice(0, 1).map(c => (
                <CaptureCard key={c.id} capture={c} />
              ))}
            </div>
            <div style={{ flex: '0 0 38%', display: 'flex', flexDirection: 'column', gap: 12 }}>
              {peripheralCaptures.slice(1, 2).map(c => (
                <CaptureCard key={c.id} capture={c} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
