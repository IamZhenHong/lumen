import { useState, useEffect, useCallback } from 'react';
import { connections } from '../../data';
import { ConnectionCard } from '../feed/Cards';

// ============================================================
// CONNECTION CARD ARRIVAL ANIMATIONS — 3 variations
// ============================================================

function useReplay() {
  const [key, setKey] = useState(0);
  const [playing, setPlaying] = useState(true);
  const replay = useCallback(() => {
    setPlaying(false);
    setTimeout(() => {
      setKey(k => k + 1);
      setPlaying(true);
    }, 50);
  }, []);
  return { key, playing, replay };
}

// --- ARRIVAL A: Quiet arrival ---
// Slides down 300ms ease-out. Amber dot pulses once.
export function ArrivalA() {
  const { key, playing, replay } = useReplay();

  return (
    <div>
      <div style={{ minHeight: 280 }}>
        {playing && (
          <div
            key={key}
            style={{
              animation: 'slideDown 0.3s ease-out',
            }}
          >
            <ConnectionCard
              connection={connections[0]}
              style={{
                position: 'relative',
              }}
            />
            {/* Pulsing amber dot overlay — pulses once */}
            <style>{`
              @keyframes pulseOnce_${key} {
                0% { transform: scale(1); opacity: 1; }
                50% { transform: scale(1.8); opacity: 0.6; }
                100% { transform: scale(1); opacity: 1; }
              }
            `}</style>
          </div>
        )}
      </div>
      <button onClick={replay} style={replayBtnStyle}>Replay</button>
    </div>
  );
}

// --- ARRIVAL B: Materialise ---
// Fade in 0→100% over 500ms. Border draws top to bottom over 400ms with 100ms delay.
export function ArrivalB() {
  const { key, playing, replay } = useReplay();

  return (
    <div>
      <div style={{ minHeight: 280 }}>
        {playing && (
          <div key={key} style={{ position: 'relative' }}>
            <div style={{
              animation: `fadeIn 0.5s ease forwards`,
              opacity: 0,
            }}>
              <div style={{
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border)',
                borderLeft: 'none',
                borderRadius: 8,
                padding: 20,
                position: 'relative',
                overflow: 'hidden',
              }}>
                {/* Animated border */}
                <div style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: 3,
                  background: 'var(--amber)',
                  animation: `drawBorderDown 0.4s ease 0.1s both`,
                }} />

                {/* Card content — reuse connection data */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  marginBottom: 14,
                }}>
                  <span style={{
                    width: 6, height: 6, borderRadius: '50%',
                    background: 'var(--amber)', display: 'inline-block',
                  }} />
                  <span style={{
                    fontSize: 11, letterSpacing: '0.06em',
                    textTransform: 'uppercase', color: 'var(--amber)',
                    fontFamily: 'var(--font-sans)', fontWeight: 500,
                  }}>
                    Connection found
                  </span>
                </div>

                <div style={{
                  fontFamily: 'var(--font-serif)', fontSize: 14,
                  color: 'var(--text-primary)', marginBottom: 8,
                }}>
                  {connections[0].sourceCapture.title}
                </div>

                <div style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  marginBottom: 8, padding: '4px 0',
                }}>
                  <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
                  <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>↕</span>
                  <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
                </div>

                <div style={{
                  fontFamily: 'var(--font-serif)', fontSize: 14,
                  color: 'var(--text-primary)', marginBottom: 4,
                }}>
                  {connections[0].targetCapture.title}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 14 }}>
                  {connections[0].targetCapture.relativeTime}
                </div>

                <div style={{
                  fontFamily: 'var(--font-serif)', fontStyle: 'italic',
                  fontSize: 12, lineHeight: 1.7, color: 'var(--text-secondary)',
                  marginBottom: 16,
                }}>
                  {connections[0].reasoning.slice(0, 180)}...
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <button style={{
                    padding: '7px 16px', background: 'var(--amber)',
                    color: 'var(--bg-primary)', border: 'none', borderRadius: 6,
                    fontSize: 12, fontWeight: 500, fontFamily: 'var(--font-sans)',
                    cursor: 'pointer',
                  }}>Commit</button>
                  <button style={{
                    background: 'none', border: 'none', color: 'var(--text-muted)',
                    fontSize: 12, fontFamily: 'var(--font-sans)', cursor: 'pointer',
                  }}>Dismiss</button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      <button onClick={replay} style={replayBtnStyle}>Replay</button>
    </div>
  );
}

// --- ARRIVAL C: Instant with glow ---
// Appears instantly. Amber left border has subtle glow that fades over 2s.
export function ArrivalC() {
  const { key, playing, replay } = useReplay();

  return (
    <div>
      <div style={{ minHeight: 280 }}>
        {playing && (
          <div key={key} style={{
            animation: `glowFade 2s ease forwards`,
          }}>
            <ConnectionCard connection={connections[0]} />
          </div>
        )}
      </div>
      <button onClick={replay} style={replayBtnStyle}>Replay</button>
    </div>
  );
}


// ============================================================
// COMMIT ANIMATIONS — 3 options
// ============================================================

// --- COMMIT 1: Border dashed→solid, opacity 0.7→1 ---
export function Commit1() {
  const [committed, setCommitted] = useState(false);
  const { key, replay: baseReplay } = useReplay();

  const replay = () => {
    setCommitted(false);
    baseReplay();
  };

  return (
    <div>
      <div style={{ minHeight: 220 }}>
        <div key={key} style={{
          background: 'var(--bg-secondary)',
          border: committed ? '1px solid var(--amber)' : '1px dashed var(--amber-dim)',
          borderLeft: committed ? '3px solid var(--amber)' : '3px dashed var(--amber-dim)',
          borderRadius: 8,
          padding: 20,
          opacity: committed ? 1 : 0.7,
          transition: 'all 0.3s ease',
        }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12,
          }}>
            <span style={{
              width: 6, height: 6, borderRadius: '50%',
              background: 'var(--amber)', display: 'inline-block',
            }} />
            <span style={{
              fontSize: 11, letterSpacing: '0.06em', textTransform: 'uppercase',
              color: 'var(--amber)', fontFamily: 'var(--font-sans)', fontWeight: 500,
            }}>
              {committed ? 'Committed' : 'Connection found'}
            </span>
          </div>
          <div style={{
            fontFamily: 'var(--font-serif)', fontSize: 14,
            color: 'var(--text-primary)', marginBottom: 8,
          }}>
            {connections[0].sourceCapture.title}
          </div>
          <div style={{
            fontFamily: 'var(--font-serif)', fontStyle: 'italic',
            fontSize: 12, color: 'var(--text-secondary)', marginBottom: 14,
          }}>
            {connections[0].reasoning.slice(0, 120)}...
          </div>
          {!committed && (
            <button onClick={() => setCommitted(true)} style={{
              padding: '7px 16px', background: 'var(--amber)',
              color: 'var(--bg-primary)', border: 'none', borderRadius: 6,
              fontSize: 12, fontWeight: 500, fontFamily: 'var(--font-sans)',
              cursor: 'pointer',
            }}>Commit</button>
          )}
        </div>
      </div>
      <button onClick={replay} style={replayBtnStyle}>Replay</button>
    </div>
  );
}

// --- COMMIT 2: Brightens then normalises, "Committed" label fades in ---
export function Commit2() {
  const [phase, setPhase] = useState<'idle' | 'bright' | 'done'>('idle');
  const { key, replay: baseReplay } = useReplay();

  const doCommit = () => {
    setPhase('bright');
    setTimeout(() => setPhase('done'), 400);
  };

  const replay = () => {
    setPhase('idle');
    baseReplay();
  };

  const bg = phase === 'bright' ? 'var(--bg-tertiary)' : 'var(--bg-secondary)';

  return (
    <div>
      <div style={{ minHeight: 220 }}>
        <div key={key} style={{
          background: bg,
          border: '1px solid var(--border)',
          borderLeft: '3px solid var(--amber)',
          borderRadius: 8,
          padding: 20,
          transition: 'background 0.4s ease',
        }}>
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            marginBottom: 12,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{
                width: 6, height: 6, borderRadius: '50%',
                background: 'var(--amber)', display: 'inline-block',
              }} />
              <span style={{
                fontSize: 11, letterSpacing: '0.06em', textTransform: 'uppercase',
                color: 'var(--amber)', fontFamily: 'var(--font-sans)', fontWeight: 500,
              }}>
                Connection found
              </span>
            </div>
            {phase === 'done' && (
              <span style={{
                fontSize: 11, color: 'var(--success)',
                fontFamily: 'var(--font-sans)', fontWeight: 500,
                animation: 'fadeIn 0.3s ease',
              }}>
                Committed
              </span>
            )}
          </div>
          <div style={{
            fontFamily: 'var(--font-serif)', fontSize: 14,
            color: 'var(--text-primary)', marginBottom: 8,
          }}>
            {connections[0].sourceCapture.title}
          </div>
          <div style={{
            fontFamily: 'var(--font-serif)', fontStyle: 'italic',
            fontSize: 12, color: 'var(--text-secondary)', marginBottom: 14,
          }}>
            {connections[0].reasoning.slice(0, 120)}...
          </div>
          {phase === 'idle' && (
            <button onClick={doCommit} style={{
              padding: '7px 16px', background: 'var(--amber)',
              color: 'var(--bg-primary)', border: 'none', borderRadius: 6,
              fontSize: 12, fontWeight: 500, fontFamily: 'var(--font-sans)',
              cursor: 'pointer',
            }}>Commit</button>
          )}
        </div>
      </div>
      <button onClick={replay} style={replayBtnStyle}>Replay</button>
    </div>
  );
}

// --- COMMIT 3: Card reflows, loses amber border, becomes normal capture card ---
export function Commit3() {
  const [committed, setCommitted] = useState(false);
  const { key, replay: baseReplay } = useReplay();

  const replay = () => {
    setCommitted(false);
    baseReplay();
  };

  return (
    <div>
      <div style={{ minHeight: 220 }}>
        <div key={key} style={{
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border)',
          borderLeft: committed ? '1px solid var(--border)' : '3px solid var(--amber)',
          borderRadius: 8,
          padding: 20,
          transition: 'all 0.5s ease',
        }}>
          {!committed && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12,
              transition: 'opacity 0.3s ease',
            }}>
              <span style={{
                width: 6, height: 6, borderRadius: '50%',
                background: 'var(--amber)', display: 'inline-block',
              }} />
              <span style={{
                fontSize: 11, letterSpacing: '0.06em', textTransform: 'uppercase',
                color: 'var(--amber)', fontFamily: 'var(--font-sans)', fontWeight: 500,
              }}>
                Connection found
              </span>
            </div>
          )}
          <div style={{
            fontFamily: 'var(--font-serif)', fontSize: 14,
            color: 'var(--text-primary)', marginBottom: 8,
          }}>
            {connections[0].sourceCapture.title}
          </div>
          {!committed && (
            <>
              <div style={{
                fontFamily: 'var(--font-serif)', fontStyle: 'italic',
                fontSize: 12, color: 'var(--text-secondary)', marginBottom: 14,
              }}>
                {connections[0].reasoning.slice(0, 120)}...
              </div>
              <button onClick={() => setCommitted(true)} style={{
                padding: '7px 16px', background: 'var(--amber)',
                color: 'var(--bg-primary)', border: 'none', borderRadius: 6,
                fontSize: 12, fontWeight: 500, fontFamily: 'var(--font-sans)',
                cursor: 'pointer',
              }}>Commit</button>
            </>
          )}
          {committed && (
            <div style={{
              display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8,
              animation: 'fadeIn 0.5s ease',
            }}>
              {connections[0].sourceCapture.concepts.map(c => (
                <span key={c} style={{
                  fontSize: 10, fontFamily: "'SF Mono', monospace",
                  padding: '2px 6px', borderRadius: 20,
                  background: 'var(--bg-primary)', color: 'var(--text-muted)',
                }}>
                  {c}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
      <button onClick={replay} style={replayBtnStyle}>Replay</button>
    </div>
  );
}

const replayBtnStyle: React.CSSProperties = {
  marginTop: 12,
  padding: '6px 14px',
  background: 'transparent',
  border: '1px solid var(--border)',
  borderRadius: 6,
  color: 'var(--text-secondary)',
  fontSize: 12,
  fontFamily: 'var(--font-sans)',
  cursor: 'pointer',
};
