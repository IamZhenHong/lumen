import { chatMessages, captures, profile } from '../../data';

// Variation C — "Inline thread"
// No separate panel. Chat appears inline in the feed,
// anchored to a specific capture.

export default function ChatC() {
  const anchorCapture = captures[0]; // The capture this thread is about
  const contextCaptures = captures.slice(1, 4); // Feed visible above

  return (
    <div style={{
      background: 'var(--bg-primary)',
      minHeight: '100%',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
    }}>
      {/* Focus strip */}
      <div style={{
        width: '100%',
        background: 'var(--bg-secondary)',
        borderBottom: '1px solid var(--border)',
        padding: '14px 24px',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
      }}>
        <span style={{
          fontSize: 11,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          color: 'var(--amber)',
          fontFamily: 'var(--font-sans)',
          fontWeight: 500,
        }}>
          {profile.craft}
        </span>
        <span style={{
          fontFamily: 'var(--font-serif)',
          fontSize: 14,
          color: 'var(--text-primary)',
        }}>
          {profile.currentFocus}
        </span>
      </div>

      {/* Content column */}
      <div style={{
        width: '100%',
        maxWidth: 680,
        padding: '0 24px',
      }}>
        {/* Context captures above — visible but receded */}
        <div style={{
          padding: '16px 0',
          opacity: 0.4,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}>
          {contextCaptures.map(c => (
            <div key={c.id} style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              padding: 14,
            }}>
              <div style={{
                fontFamily: 'var(--font-serif)',
                fontSize: 13,
                color: 'var(--text-primary)',
              }}>
                {c.title}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                {c.relativeTime}
              </div>
            </div>
          ))}
        </div>

        {/* Anchor capture — full visibility, highlighted */}
        <div style={{
          background: 'var(--bg-secondary)',
          border: '1px solid var(--amber-dim)',
          borderRadius: 8,
          padding: 20,
          marginBottom: 4,
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            marginBottom: 10,
          }}>
            <span style={{
              fontSize: 10,
              fontFamily: "'SF Mono', monospace",
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
              padding: '2px 7px',
              borderRadius: 20,
              background: 'var(--bg-tertiary)',
              color: 'var(--text-secondary)',
            }}>
              {anchorCapture.type}
            </span>
            <span style={{
              fontSize: 11,
              color: 'var(--amber)',
              fontFamily: 'var(--font-sans)',
            }}>
              Thread anchor
            </span>
          </div>
          <div style={{
            fontFamily: 'var(--font-serif)',
            fontSize: 15,
            color: 'var(--text-primary)',
            lineHeight: 1.5,
            marginBottom: 8,
          }}>
            {anchorCapture.title}
          </div>
          <div style={{
            fontSize: 13,
            color: 'var(--text-secondary)',
            lineHeight: 1.6,
          }}>
            {anchorCapture.content}
          </div>
        </div>

        {/* Thread line */}
        <div style={{
          width: 1,
          height: 16,
          background: 'var(--amber-dim)',
          marginLeft: 24,
        }} />

        {/* Chat messages — inline thread */}
        <div style={{
          borderLeft: '1px solid var(--amber-dim)',
          marginLeft: 24,
          paddingLeft: 20,
          paddingBottom: 20,
          display: 'flex',
          flexDirection: 'column',
          gap: 24,
        }}>
          {chatMessages.map(msg => (
            <div key={msg.id}>
              <div style={{
                fontSize: 11,
                color: msg.role === 'user' ? 'var(--text-muted)' : 'var(--amber)',
                fontFamily: 'var(--font-sans)',
                marginBottom: 6,
                fontWeight: 500,
              }}>
                {msg.role === 'user' ? 'You' : 'Lumen'}
              </div>
              <div style={{
                fontFamily: msg.role === 'user' ? 'var(--font-sans)' : 'var(--font-serif)',
                fontSize: msg.role === 'user' ? 13 : 14,
                lineHeight: 1.7,
                color: 'var(--text-primary)',
                whiteSpace: 'pre-wrap',
              }}>
                {msg.content}
              </div>
            </div>
          ))}
        </div>

        {/* Input — inside thread */}
        <div style={{
          borderLeft: '1px solid var(--amber-dim)',
          marginLeft: 24,
          paddingLeft: 20,
          paddingBottom: 32,
        }}>
          <textarea
            placeholder="Ask anything about your craft..."
            rows={2}
            style={{
              width: '100%',
              fontSize: 14,
              padding: '10px 14px',
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              color: 'var(--text-primary)',
              fontFamily: 'var(--font-sans)',
              outline: 'none',
              resize: 'none',
              lineHeight: 1.6,
            }}
          />
          <div style={{
            marginTop: 4,
            fontSize: 11,
            color: 'var(--text-muted)',
            textAlign: 'right',
          }}>
            ⌘ + Enter to send · Esc to close thread
          </div>
        </div>
      </div>
    </div>
  );
}
