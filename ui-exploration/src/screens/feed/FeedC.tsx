import { captures, connections, synthesis, sessions, activeJob, profile } from '../../data';
import {
  CaptureCard, ConnectionCard, SynthesisCard,
  SessionCard, JobCard, FocusStrip, CaptureInput,
} from './Cards';

// Variation C — "Density"
// Three equal columns. Compact cards. Research dashboard feeling.

export default function FeedC() {
  // Distribute across 3 columns
  const col1 = [
    { type: 'connection' as const, data: connections[0] },
    { type: 'capture' as const, data: captures[0] },
    { type: 'capture' as const, data: captures[3] },
    { type: 'capture' as const, data: captures[6] },
    { type: 'capture' as const, data: captures[9] },
  ];

  const col2 = [
    { type: 'job' as const, data: activeJob },
    { type: 'synthesis' as const, data: synthesis },
    { type: 'capture' as const, data: captures[1] },
    { type: 'capture' as const, data: captures[4] },
    { type: 'capture' as const, data: captures[7] },
    { type: 'capture' as const, data: captures[10] },
  ];

  const col3 = [
    { type: 'connection' as const, data: connections[1] },
    { type: 'session' as const, data: sessions[0] },
    { type: 'capture' as const, data: captures[2] },
    { type: 'capture' as const, data: captures[5] },
    { type: 'capture' as const, data: captures[8] },
    { type: 'capture' as const, data: captures[11] },
  ];

  const renderItem = (item: any, i: number, prefix: string) => {
    if (item.type === 'connection') return <ConnectionCard key={`${prefix}-${i}`} connection={item.data} compact />;
    if (item.type === 'synthesis') return <SynthesisCard key={`${prefix}-${i}`} synthesis={item.data} compact />;
    if (item.type === 'session') return <SessionCard key={`${prefix}-${i}`} session={item.data} compact />;
    if (item.type === 'job') return <JobCard key={`${prefix}-${i}`} job={item.data} />;
    return <CaptureCard key={`${prefix}-${i}`} capture={item.data} compact />;
  };

  return (
    <div style={{
      background: 'var(--bg-primary)',
      minHeight: '100%',
      display: 'flex',
      flexDirection: 'column',
    }}>
      {/* Focus strip — compact */}
      <FocusStrip
        craft={profile.craft}
        currentFocus={profile.currentFocus}
        questionCount={profile.openQuestions.length}
        compact
      />

      {/* Capture input — compact */}
      <CaptureInput compact />

      {/* Three columns */}
      <div style={{
        display: 'flex',
        gap: 10,
        padding: '12px 16px',
        alignItems: 'flex-start',
      }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {col1.map((item, i) => renderItem(item, i, 'c1'))}
        </div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {col2.map((item, i) => renderItem(item, i, 'c2'))}
        </div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {col3.map((item, i) => renderItem(item, i, 'c3'))}
        </div>
      </div>

      {/* Peripheral */}
      <div style={{ padding: '0 16px 24px' }}>
        <div style={{
          borderTop: '1px solid var(--border)',
          paddingTop: 16,
          marginTop: 8,
        }}>
          <div style={{
            fontSize: 11,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color: 'var(--text-muted)',
            fontFamily: 'var(--font-sans)',
            marginBottom: 12,
          }}>
            Further reading
          </div>
          <div style={{
            display: 'flex',
            gap: 10,
            opacity: 0.7,
          }}>
            {captures.slice(10).map(c => (
              <div key={c.id} style={{ flex: 1 }}>
                <CaptureCard capture={c} compact />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
