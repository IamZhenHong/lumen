import { useState } from 'react';

// Variation B — "The full form"
// All fields visible. Serious, quiet. No encouragement copy.
// Section labels in 11px uppercase. Amber dim borders on focus.

export default function OnboardingB() {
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

  return (
    <div style={{
      minHeight: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--bg-primary)',
      padding: '48px 24px',
    }}>
      <form onSubmit={handleSubmit} style={{
        width: '100%',
        maxWidth: 520,
        display: 'flex',
        flexDirection: 'column',
        gap: 32,
      }}>
        {/* Header */}
        <div style={{ marginBottom: 8 }}>
          <div style={{
            fontFamily: 'var(--font-serif)',
            fontSize: 22,
            color: 'var(--text-primary)',
            marginBottom: 8,
          }}>
            Set up your landscape
          </div>
          <div style={{
            fontSize: 13,
            color: 'var(--text-secondary)',
            lineHeight: 1.6,
          }}>
            Tell Lumen about your craft so it can work with the full depth of what you know.
          </div>
        </div>

        {/* Craft */}
        <div>
          {sectionLabel('Your craft')}
          <input
            type="text"
            value={craft}
            onChange={e => setCraft(e.target.value)}
            placeholder="e.g. Entrepreneurship, Composition, Research"
            style={inputStyle}
            onFocus={e => e.target.style.borderColor = 'var(--amber-dim)'}
            onBlur={e => e.target.style.borderColor = 'var(--border)'}
          />
        </div>

        {/* Niche */}
        <div>
          {sectionLabel('Territory')}
          <input
            type="text"
            value={niche}
            onChange={e => setNiche(e.target.value)}
            placeholder="e.g. B2B SaaS, Chamber music, Computational biology"
            style={inputStyle}
            onFocus={e => e.target.style.borderColor = 'var(--amber-dim)'}
            onBlur={e => e.target.style.borderColor = 'var(--border)'}
          />
        </div>

        {/* Focus */}
        <div>
          {sectionLabel('Current focus')}
          <textarea
            value={focus}
            onChange={e => setFocus(e.target.value)}
            placeholder="What are you working on right now?"
            rows={2}
            style={{
              ...inputStyle,
              resize: 'vertical' as const,
              minHeight: 72,
              lineHeight: 1.7,
            }}
            onFocus={e => e.target.style.borderColor = 'var(--amber-dim)'}
            onBlur={e => e.target.style.borderColor = 'var(--border)'}
          />
        </div>

        {/* Open Questions */}
        <div>
          {sectionLabel('Open questions')}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <input
              type="text"
              value={q1}
              onChange={e => setQ1(e.target.value)}
              placeholder="A question you are trying to answer"
              style={inputStyle}
              onFocus={e => e.target.style.borderColor = 'var(--amber-dim)'}
              onBlur={e => e.target.style.borderColor = 'var(--border)'}
            />
            <input
              type="text"
              value={q2}
              onChange={e => setQ2(e.target.value)}
              placeholder="Another question (optional)"
              style={inputStyle}
              onFocus={e => e.target.style.borderColor = 'var(--amber-dim)'}
              onBlur={e => e.target.style.borderColor = 'var(--border)'}
            />
            <input
              type="text"
              value={q3}
              onChange={e => setQ3(e.target.value)}
              placeholder="One more (optional)"
              style={inputStyle}
              onFocus={e => e.target.style.borderColor = 'var(--amber-dim)'}
              onBlur={e => e.target.style.borderColor = 'var(--border)'}
            />
          </div>
        </div>

        {/* Submit */}
        <button
          type="submit"
          style={{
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
            transition: 'background 0.2s ease',
            letterSpacing: '0.01em',
          }}
        >
          Start building the landscape
        </button>
      </form>
    </div>
  );
}
