import { captures, connections, synthesis, sessions, activeJob, profile } from '../../data';
import {
  CaptureCard, ConnectionCard, SynthesisCard,
  SessionCard, JobCard, FocusStrip, CaptureInput,
} from './Cards';

// Variation B — "Editorial"
// Single centred column, max 640px. Full width cards.
// More breathing room. Curated morning briefing feel.
// Connection cards visually larger than capture cards.

export default function FeedB() {
  const feedItems = [
    { type: 'connection' as const, data: connections[0] },
    { type: 'connection' as const, data: connections[1] },
    { type: 'synthesis' as const, data: synthesis },
    { type: 'job' as const, data: activeJob },
    { type: 'capture' as const, data: captures[0] },
    { type: 'capture' as const, data: captures[1] },
    { type: 'session' as const, data: sessions[0] },
    { type: 'capture' as const, data: captures[2] },
    { type: 'capture' as const, data: captures[3] },
    { type: 'capture' as const, data: captures[4] },
    { type: 'capture' as const, data: captures[5] },
    { type: 'capture' as const, data: captures[6] },
    { type: 'capture' as const, data: captures[7] },
    { type: 'capture' as const, data: captures[8] },
    { type: 'capture' as const, data: captures[9] },
  ];

  const peripheralCaptures = captures.slice(10);

  return (
    <div style={{
      background: 'var(--bg-primary)',
      minHeight: '100%',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
    }}>
      {/* Focus strip — full width */}
      <div style={{ width: '100%' }}>
        <FocusStrip
          craft={profile.craft}
          currentFocus={profile.currentFocus}
          questionCount={profile.openQuestions.length}
        />
      </div>

      {/* Content column */}
      <div style={{
        width: '100%',
        maxWidth: 640,
        padding: '0 24px',
      }}>
        {/* Capture input */}
        <div style={{ padding: '16px 0', borderBottom: '1px solid var(--border)' }}>
          <textarea
            placeholder="Paste anything."
            rows={2}
            style={{
              width: '100%',
              fontSize: 14,
              padding: '12px 16px',
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              color: 'var(--text-primary)',
              fontFamily: 'var(--font-sans)',
              outline: 'none',
              resize: 'none',
              lineHeight: 1.7,
            }}
          />
          <div style={{
            marginTop: 6,
            fontSize: 11,
            color: 'var(--text-muted)',
            textAlign: 'right',
          }}>
            ⌘ + Enter to submit
          </div>
        </div>

        {/* Feed items */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
          padding: '20px 0',
        }}>
          {feedItems.map((item, i) => {
            if (item.type === 'connection') {
              return (
                <div key={`f-${i}`} style={{ margin: '4px 0' }}>
                  <ConnectionCard connection={item.data as any} />
                </div>
              );
            }
            if (item.type === 'synthesis') return <SynthesisCard key={`f-${i}`} synthesis={item.data as any} />;
            if (item.type === 'session') return <SessionCard key={`f-${i}`} session={item.data as any} />;
            if (item.type === 'job') return <JobCard key={`f-${i}`} job={item.data as any} />;
            return <CaptureCard key={`f-${i}`} capture={item.data as any} />;
          })}
        </div>

        {/* Peripheral */}
        <div style={{
          borderTop: '1px solid var(--border)',
          paddingTop: 20,
          paddingBottom: 32,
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
            flexDirection: 'column',
            gap: 12,
            opacity: 0.7,
          }}>
            {peripheralCaptures.map(c => (
              <CaptureCard key={c.id} capture={c} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
