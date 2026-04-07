import type { Capture, Connection, Synthesis, Session, Job } from '../../data';

// ============================================================
// SHARED CARD COMPONENTS — All five card types
// ============================================================

// --- CAPTURE CARD ---
export function CaptureCard({ capture, compact = false }: { capture: Capture; compact?: boolean }) {
  const typeColors: Record<string, string> = {
    note: 'var(--text-secondary)',
    reflection: 'var(--text-secondary)',
    reference: 'var(--text-secondary)',
    inspiration: 'var(--text-secondary)',
    citation: 'var(--text-secondary)',
  };

  return (
    <div
      style={{
        background: 'var(--bg-secondary)',
        border: '1px solid var(--border)',
        borderRadius: 8,
        padding: compact ? '14px 16px' : '20px',
        cursor: 'pointer',
        transition: 'background 0.15s ease',
      }}
      onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-tertiary)')}
      onMouseLeave={e => (e.currentTarget.style.background = 'var(--bg-secondary)')}
    >
      {/* Title */}
      <div style={{
        fontFamily: 'var(--font-serif)',
        fontSize: compact ? 13 : 14,
        color: 'var(--text-primary)',
        lineHeight: 1.5,
        marginBottom: compact ? 8 : 12,
      }}>
        {capture.title}
      </div>

      {/* Badges row */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        marginBottom: compact ? 8 : 12,
        flexWrap: 'wrap',
      }}>
        {/* Type badge */}
        <span style={{
          display: 'inline-flex',
          fontSize: 10,
          fontFamily: "'SF Mono', 'Fira Code', monospace",
          letterSpacing: '0.05em',
          textTransform: 'uppercase',
          padding: '2px 7px',
          borderRadius: 20,
          background: 'var(--bg-tertiary)',
          color: typeColors[capture.type] || 'var(--text-secondary)',
        }}>
          {capture.type}
        </span>

        {/* Source badge */}
        <span style={{
          display: 'inline-flex',
          fontSize: 10,
          fontFamily: "'SF Mono', 'Fira Code', monospace",
          letterSpacing: '0.05em',
          textTransform: 'uppercase',
          padding: '2px 7px',
          borderRadius: 20,
          background: 'var(--bg-tertiary)',
          color: 'var(--text-muted)',
        }}>
          {capture.source}
        </span>
      </div>

      {/* Content preview (not shown in compact) */}
      {!compact && (
        <div style={{
          fontSize: 13,
          color: 'var(--text-secondary)',
          lineHeight: 1.6,
          marginBottom: 12,
          display: '-webkit-box',
          WebkitLineClamp: 3,
          WebkitBoxOrient: 'vertical' as const,
          overflow: 'hidden',
        }}>
          {capture.content}
        </div>
      )}

      {/* Concepts */}
      {capture.concepts.length > 0 && (
        <div style={{
          display: 'flex',
          gap: 4,
          flexWrap: 'wrap',
          marginBottom: compact ? 6 : 10,
        }}>
          {capture.concepts.slice(0, compact ? 2 : 3).map(c => (
            <span key={c} style={{
              fontSize: 10,
              fontFamily: "'SF Mono', 'Fira Code', monospace",
              padding: '2px 6px',
              borderRadius: 20,
              background: 'var(--bg-primary)',
              color: 'var(--text-muted)',
              letterSpacing: '0.02em',
            }}>
              {c}
            </span>
          ))}
        </div>
      )}

      {/* Timestamp */}
      <div style={{
        fontSize: 11,
        color: 'var(--text-muted)',
      }}>
        {capture.relativeTime}
      </div>
    </div>
  );
}


// --- CONNECTION CARD ---
export function ConnectionCard({
  connection,
  compact = false,
  style: containerStyle,
}: {
  connection: Connection;
  compact?: boolean;
  style?: React.CSSProperties;
}) {
  return (
    <div style={{
      background: 'var(--bg-secondary)',
      border: '1px solid var(--border)',
      borderLeft: '3px solid var(--amber)',
      borderRadius: 8,
      padding: compact ? '14px 16px' : '20px',
      ...containerStyle,
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        marginBottom: compact ? 10 : 14,
      }}>
        <span style={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          background: 'var(--amber)',
          display: 'inline-block',
        }} />
        <span style={{
          fontSize: 11,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          color: 'var(--amber)',
          fontFamily: 'var(--font-sans)',
          fontWeight: 500,
        }}>
          Connection found
        </span>
      </div>

      {/* Source capture */}
      <div style={{
        fontFamily: 'var(--font-serif)',
        fontSize: compact ? 13 : 14,
        color: 'var(--text-primary)',
        marginBottom: 8,
      }}>
        {connection.sourceCapture.title}
      </div>

      {/* Divider with arrow */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        marginBottom: 8,
        padding: '4px 0',
      }}>
        <div style={{
          flex: 1,
          height: 1,
          background: 'var(--border)',
        }} />
        <span style={{
          color: 'var(--text-muted)',
          fontSize: 12,
        }}>
          ↕
        </span>
        <div style={{
          flex: 1,
          height: 1,
          background: 'var(--border)',
        }} />
      </div>

      {/* Target capture */}
      <div style={{
        fontFamily: 'var(--font-serif)',
        fontSize: compact ? 13 : 14,
        color: 'var(--text-primary)',
        marginBottom: 4,
      }}>
        {connection.targetCapture.title}
      </div>
      <div style={{
        fontSize: 11,
        color: 'var(--text-muted)',
        marginBottom: compact ? 10 : 14,
      }}>
        {connection.targetCapture.relativeTime}
      </div>

      {/* Reasoning */}
      <div style={{
        fontFamily: 'var(--font-serif)',
        fontStyle: 'italic',
        fontSize: 12,
        lineHeight: 1.7,
        color: 'var(--text-secondary)',
        marginBottom: compact ? 12 : 16,
      }}>
        {compact ? connection.reasoning.slice(0, 150) + '...' : connection.reasoning}
      </div>

      {/* Actions */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 16,
      }}>
        <button style={{
          padding: '7px 16px',
          background: 'var(--amber)',
          color: 'var(--bg-primary)',
          border: 'none',
          borderRadius: 6,
          fontSize: 12,
          fontWeight: 500,
          fontFamily: 'var(--font-sans)',
          cursor: 'pointer',
          letterSpacing: '0.01em',
        }}>
          Commit
        </button>
        <button style={{
          background: 'none',
          border: 'none',
          color: 'var(--text-muted)',
          fontSize: 12,
          fontFamily: 'var(--font-sans)',
          cursor: 'pointer',
        }}>
          Dismiss
        </button>
      </div>
    </div>
  );
}


// --- AI SYNTHESIS CARD ---
export function SynthesisCard({
  synthesis,
  compact = false,
}: {
  synthesis: Synthesis;
  compact?: boolean;
}) {
  return (
    <div style={{
      background: 'var(--bg-secondary)',
      border: '1px dashed var(--amber-dim)',
      borderRadius: 8,
      padding: compact ? '14px 16px' : '20px',
      opacity: 0.7,
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: compact ? 10 : 14,
      }}>
        <span style={{
          fontSize: 11,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          color: 'var(--amber-dim)',
          fontFamily: 'var(--font-sans)',
        }}>
          Synthesis
        </span>
        <span style={{
          fontSize: 10,
          color: 'var(--text-muted)',
          fontFamily: 'var(--font-sans)',
        }}>
          AI · uncommitted
        </span>
      </div>

      {/* Content */}
      <div style={{
        fontFamily: 'var(--font-serif)',
        fontSize: compact ? 12 : 13,
        lineHeight: 1.7,
        color: 'var(--text-secondary)',
        marginBottom: compact ? 10 : 14,
      }}>
        {compact ? synthesis.content.slice(0, 200) + '...' : synthesis.content}
      </div>

      {/* Action */}
      <button style={{
        background: 'none',
        border: 'none',
        color: 'var(--amber)',
        fontSize: 12,
        fontFamily: 'var(--font-sans)',
        cursor: 'pointer',
        padding: 0,
      }}>
        Commit
      </button>
    </div>
  );
}


// --- SESSION CARD ---
export function SessionCard({
  session,
  compact = false,
}: {
  session: Session;
  compact?: boolean;
}) {
  return (
    <div style={{
      background: 'var(--bg-secondary)',
      border: '1px solid var(--border)',
      borderLeft: '2px solid #3A3020',
      borderRadius: 8,
      padding: compact ? '14px 16px' : '20px',
    }}>
      {/* Label */}
      <div style={{
        fontSize: 10,
        letterSpacing: '0.06em',
        textTransform: 'uppercase',
        color: 'var(--text-muted)',
        fontFamily: 'var(--font-sans)',
        marginBottom: 8,
      }}>
        Session
      </div>

      {/* Title */}
      <div style={{
        fontFamily: 'var(--font-serif)',
        fontSize: compact ? 13 : 14,
        color: 'var(--text-primary)',
        marginBottom: 8,
      }}>
        {session.title}
      </div>

      {/* Excerpt */}
      <div style={{
        fontSize: 12,
        color: 'var(--text-muted)',
        lineHeight: 1.5,
        marginBottom: 10,
      }}>
        {session.lastExcerpt}
      </div>

      {/* Footer */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
          {session.relativeTime}
        </span>
        <span style={{
          fontSize: 12,
          color: 'var(--amber)',
          fontFamily: 'var(--font-sans)',
          cursor: 'pointer',
        }}>
          Continue →
        </span>
      </div>
    </div>
  );
}


// --- JOB IN PROGRESS CARD ---
export function JobCard({ job }: { job: Job }) {
  return (
    <div style={{
      background: 'var(--bg-secondary)',
      border: '1px solid var(--amber-dim)',
      borderRadius: 8,
      padding: '16px 20px',
      animation: 'pulseAmber 2s ease-in-out infinite',
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
      }}>
        {/* Animated dots */}
        <span style={{ display: 'flex', gap: 3 }}>
          {[0, 1, 2].map(i => (
            <span key={i} style={{
              width: 4,
              height: 4,
              borderRadius: '50%',
              background: 'var(--amber)',
              animation: `dotPulse 1.4s ease-in-out ${i * 0.2}s infinite`,
            }} />
          ))}
        </span>
        <span style={{
          fontSize: 13,
          color: 'var(--text-secondary)',
          fontFamily: 'var(--font-sans)',
        }}>
          {job.captureTitle}
        </span>
      </div>
    </div>
  );
}


// --- FOCUS STRIP ---
export function FocusStrip({
  craft,
  currentFocus,
  questionCount,
  compact = false,
}: {
  craft: string;
  currentFocus: string;
  questionCount: number;
  compact?: boolean;
}) {
  return (
    <div style={{
      background: 'var(--bg-secondary)',
      borderBottom: '1px solid var(--border)',
      padding: compact ? '10px 16px' : '14px 24px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 }}>
        <span style={{
          fontSize: 11,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          color: 'var(--amber)',
          fontFamily: 'var(--font-sans)',
          fontWeight: 500,
          whiteSpace: 'nowrap',
        }}>
          {craft}
        </span>
        <span style={{
          fontFamily: 'var(--font-serif)',
          fontSize: compact ? 13 : 14,
          color: 'var(--text-primary)',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}>
          {currentFocus}
        </span>
      </div>
      <span style={{
        fontSize: 10,
        fontFamily: 'var(--font-sans)',
        fontWeight: 500,
        padding: '2px 8px',
        borderRadius: 20,
        background: 'rgba(201, 168, 76, 0.12)',
        color: 'var(--amber)',
        whiteSpace: 'nowrap',
      }}>
        {questionCount} questions
      </span>
    </div>
  );
}


// --- CAPTURE INPUT ---
export function CaptureInput({ compact = false }: { compact?: boolean }) {
  return (
    <div style={{
      padding: compact ? '12px 16px' : '16px 24px',
      borderBottom: '1px solid var(--border)',
    }}>
      <textarea
        placeholder="Paste anything."
        rows={compact ? 1 : 2}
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
          minHeight: compact ? 42 : 60,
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
  );
}
