import { useState } from 'react';

// Variation C — "The manifesto"
// A single page of prose first. Then the form.
// The prose should feel like being seen.

export default function OnboardingC() {
  const [showForm, setShowForm] = useState(false);
  const [craft, setCraft] = useState('');
  const [niche, setNiche] = useState('');
  const [focus, setFocus] = useState('');
  const [q1, setQ1] = useState('');
  const [q2, setQ2] = useState('');
  const [q3, setQ3] = useState('');
  const [complete, setComplete] = useState(false);
  const [showFeed, setShowFeed] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!craft.trim() || !niche.trim() || !focus.trim()) return;
    setComplete(true);
    setTimeout(() => setShowFeed(true), 1500);
  };

  if (showFeed) {
    return (
      <div style={{
        minHeight: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-primary)',
        animation: 'fadeIn 0.5s ease',
      }}>
        <span style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--text-muted)' }}>
          [Feed would render here]
        </span>
      </div>
    );
  }

  if (complete) {
    return (
      <div style={{
        minHeight: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-primary)',
      }}>
        <span style={{
          fontFamily: 'var(--font-serif)',
          fontSize: 15,
          color: 'var(--text-secondary)',
          animation: 'fadeIn 0.8s ease',
        }}>
          Building your landscape...
        </span>
      </div>
    );
  }

  if (!showForm) {
    return (
      <div style={{
        minHeight: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-primary)',
        padding: '48px 24px',
        animation: 'fadeIn 1s ease',
      }}>
        <div style={{
          maxWidth: 560,
          textAlign: 'center',
        }}>
          <div style={{
            fontFamily: 'var(--font-serif)',
            fontSize: 20,
            lineHeight: 1.8,
            color: 'var(--text-primary)',
          }}>
            <p style={{ marginBottom: 28 }}>
              You spend most of your time inside something most people around you do not fully understand.
            </p>
            <p style={{ marginBottom: 28 }}>
              You have tried to organise it. You have built systems, filled notebooks, bookmarked everything. And then you abandoned them, because none of them could hold the way your thinking actually works.
            </p>
            <p style={{ marginBottom: 28 }}>
              You keep losing what matters most — not the facts, but the connections between them. The thread you were following three weeks ago that would be exactly right for the problem you are facing now.
            </p>
            <p style={{
              marginBottom: 48,
              color: 'var(--text-secondary)',
              fontSize: 18,
            }}>
              This is for you.
            </p>
          </div>

          <button
            onClick={() => setShowForm(true)}
            style={{
              padding: '12px 32px',
              background: 'transparent',
              border: '1px solid var(--amber-dim)',
              borderRadius: 8,
              color: 'var(--amber)',
              fontSize: 14,
              fontFamily: 'var(--font-sans)',
              fontWeight: 500,
              cursor: 'pointer',
              letterSpacing: '0.02em',
              transition: 'all 0.2s ease',
            }}
          >
            Begin
          </button>
        </div>
      </div>
    );
  }

  // Form (revealed after manifesto)
  const inputStyle: React.CSSProperties = {
    width: '100%',
    fontSize: 14,
    padding: '12px 16px',
    background: 'var(--bg-secondary)',
    border: '1px solid var(--border)',
    borderRadius: 8,
    color: 'var(--text-primary)',
    fontFamily: 'var(--font-sans)',
    outline: 'none',
    transition: 'border-color 0.2s ease',
  };

  const sectionLabel = (text: string) => (
    <div style={{
      fontSize: 11,
      letterSpacing: '0.08em',
      textTransform: 'uppercase' as const,
      color: 'var(--text-muted)',
      fontFamily: 'var(--font-sans)',
      fontWeight: 500,
      marginBottom: 8,
    }}>
      {text}
    </div>
  );

  return (
    <div style={{
      minHeight: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--bg-primary)',
      padding: '48px 24px',
      animation: 'fadeIn 0.6s ease',
    }}>
      <form onSubmit={handleSubmit} style={{
        width: '100%',
        maxWidth: 520,
        display: 'flex',
        flexDirection: 'column',
        gap: 28,
      }}>
        <div style={{
          fontFamily: 'var(--font-serif)',
          fontSize: 18,
          color: 'var(--text-primary)',
          marginBottom: 4,
        }}>
          Tell Lumen about your craft.
        </div>

        <div>
          {sectionLabel('Craft')}
          <input type="text" value={craft} onChange={e => setCraft(e.target.value)}
            placeholder="What is the pursuit?" style={inputStyle}
            onFocus={e => e.target.style.borderColor = 'var(--amber-dim)'}
            onBlur={e => e.target.style.borderColor = 'var(--border)'} />
        </div>

        <div>
          {sectionLabel('Territory')}
          <input type="text" value={niche} onChange={e => setNiche(e.target.value)}
            placeholder="The specific area within it" style={inputStyle}
            onFocus={e => e.target.style.borderColor = 'var(--amber-dim)'}
            onBlur={e => e.target.style.borderColor = 'var(--border)'} />
        </div>

        <div>
          {sectionLabel('Current focus')}
          <textarea value={focus} onChange={e => setFocus(e.target.value)}
            placeholder="What are you working on right now?" rows={2}
            style={{ ...inputStyle, resize: 'vertical' as const, minHeight: 72, lineHeight: 1.7 }}
            onFocus={e => e.target.style.borderColor = 'var(--amber-dim)'}
            onBlur={e => e.target.style.borderColor = 'var(--border)'} />
        </div>

        <div>
          {sectionLabel('Open questions')}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <input type="text" value={q1} onChange={e => setQ1(e.target.value)}
              placeholder="A question you are trying to answer" style={inputStyle}
              onFocus={e => e.target.style.borderColor = 'var(--amber-dim)'}
              onBlur={e => e.target.style.borderColor = 'var(--border)'} />
            <input type="text" value={q2} onChange={e => setQ2(e.target.value)}
              placeholder="Another question (optional)" style={inputStyle}
              onFocus={e => e.target.style.borderColor = 'var(--amber-dim)'}
              onBlur={e => e.target.style.borderColor = 'var(--border)'} />
            <input type="text" value={q3} onChange={e => setQ3(e.target.value)}
              placeholder="One more (optional)" style={inputStyle}
              onFocus={e => e.target.style.borderColor = 'var(--amber-dim)'}
              onBlur={e => e.target.style.borderColor = 'var(--border)'} />
          </div>
        </div>

        <button type="submit" style={{
          width: '100%',
          padding: '14px 24px',
          background: 'var(--amber)',
          color: 'var(--bg-primary)',
          border: 'none',
          borderRadius: 8,
          fontSize: 14,
          fontWeight: 500,
          fontFamily: 'var(--font-sans)',
          cursor: 'pointer',
          letterSpacing: '0.01em',
        }}>
          Start building the landscape
        </button>
      </form>
    </div>
  );
}
