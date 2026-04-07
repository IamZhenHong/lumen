import { useState } from 'react';
import { chatMessages, profile, captures } from '../../data';

// Variation B — "Expandable"
// Same as A but toggles 40%→75% width. Feed collapses to narrow strip.
// Keyboard shortcut hint: Cmd+Shift+C

export default function ChatB() {
  const [expanded, setExpanded] = useState(false);
  const pinnedCaptures = [captures[0], captures[8]];

  return (
    <div style={{
      display: 'flex',
      height: '100%',
      background: 'var(--bg-primary)',
    }}>
      {/* Left: feed — collapses when expanded */}
      <div style={{
        flex: expanded ? '0 0 25%' : '0 0 60%',
        borderRight: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        padding: expanded ? '16px 10px' : '24px',
        transition: 'flex 0.3s ease, padding 0.3s ease',
        overflow: 'hidden',
      }}>
        {expanded ? (
          /* Collapsed: icon strip */
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{
              fontSize: 11,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: 'var(--text-muted)',
              marginBottom: 8,
            }}>
              Feed
            </div>
            {captures.slice(0, 6).map(c => (
              <div key={c.id} style={{
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border)',
                borderRadius: 6,
                padding: '8px 10px',
              }}>
                <div style={{
                  fontFamily: 'var(--font-serif)',
                  fontSize: 11,
                  color: 'var(--text-secondary)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}>
                  {c.title}
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* Normal: feed preview */
          <div style={{ opacity: 0.4 }}>
            <div style={{
              fontSize: 11,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: 'var(--text-muted)',
              marginBottom: 16,
            }}>
              Feed
            </div>
            {captures.slice(0, 4).map(c => (
              <div key={c.id} style={{
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                padding: 14,
                marginBottom: 8,
              }}>
                <div style={{
                  fontFamily: 'var(--font-serif)',
                  fontSize: 13,
                  color: 'var(--text-primary)',
                }}>
                  {c.title}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Right: chat panel */}
      <div style={{
        flex: expanded ? '0 0 75%' : '0 0 40%',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--bg-primary)',
        transition: 'flex 0.3s ease',
      }}>
        {/* Header */}
        <div style={{
          padding: '14px 20px',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              onClick={() => setExpanded(!expanded)}
              style={{
                background: 'transparent',
                border: '1px solid var(--border)',
                borderRadius: 6,
                color: expanded ? 'var(--amber)' : 'var(--text-muted)',
                fontSize: 11,
                padding: '4px 10px',
                fontFamily: 'var(--font-sans)',
                cursor: 'pointer',
              }}
            >
              {expanded ? 'Collapse' : 'Expand'}
            </button>
            <button style={{
              background: 'transparent',
              border: '1px solid var(--border)',
              borderRadius: 6,
              color: 'var(--text-muted)',
              fontSize: 11,
              padding: '4px 10px',
              fontFamily: 'var(--font-sans)',
              cursor: 'pointer',
            }}>
              New session
            </button>
          </div>
        </div>

        {/* Shortcut hint */}
        <div style={{
          padding: '4px 20px',
          fontSize: 10,
          color: 'var(--text-muted)',
          fontFamily: 'var(--font-sans)',
          textAlign: 'right',
        }}>
          ⌘ + Shift + C to {expanded ? 'collapse' : 'expand'}
        </div>

        {/* Pinned captures */}
        <div style={{
          padding: '8px 20px 10px',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          flexWrap: 'wrap',
        }}>
          {pinnedCaptures.map(c => (
            <span key={c.id} style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 11,
              padding: '4px 10px',
              borderRadius: 20,
              background: '#2A2218',
              color: '#A09060',
              fontFamily: 'var(--font-sans)',
            }}>
              {c.title.slice(0, 30)}...
              <span style={{ cursor: 'pointer', color: 'var(--text-muted)', fontSize: 10 }}>x</span>
            </span>
          ))}
          <span style={{
            fontSize: 11,
            color: 'var(--text-muted)',
            fontFamily: 'var(--font-sans)',
          }}>
            / to search and add
          </span>
        </div>

        {/* Messages */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '20px',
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
                borderLeft: msg.role === 'assistant' ? '1px solid var(--amber-dim)' : 'none',
                paddingLeft: msg.role === 'assistant' ? 16 : 0,
                whiteSpace: 'pre-wrap',
              }}>
                {msg.content}
              </div>
            </div>
          ))}
        </div>

        {/* Input */}
        <div style={{
          padding: '16px 20px',
          borderTop: '1px solid var(--border)',
          background: 'var(--bg-secondary)',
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
        </div>
      </div>
    </div>
  );
}
