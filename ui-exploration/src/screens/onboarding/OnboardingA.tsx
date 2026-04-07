import { useState, useEffect, useRef } from 'react';

// Variation A — "The single question"
// One question at a time. Each answer revealed with a fade.
// No step count. No progress bar. Just the question, the field, and dark space.

const questions = [
  { key: 'craft', label: 'What is your craft?', placeholder: 'e.g. Entrepreneurship, Composition, Research' },
  { key: 'niche', label: 'What territory within it?', placeholder: 'e.g. B2B SaaS, Chamber music, Computational biology' },
  { key: 'focus', label: 'What are you working on right now?', placeholder: 'Describe your current focus' },
  { key: 'q1', label: 'What is a question you are trying to answer?', placeholder: 'An open question in your work' },
  { key: 'q2', label: 'Another question, if you have one.', placeholder: 'Optional — press Enter to skip' },
  { key: 'q3', label: 'One more.', placeholder: 'Optional — press Enter to skip' },
];

export default function OnboardingA() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentValue, setCurrentValue] = useState('');
  const [transitioning, setTransitioning] = useState(false);
  const [complete, setComplete] = useState(false);
  const [showFeed, setShowFeed] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (inputRef.current && !complete) {
      inputRef.current.focus();
    }
  }, [step, complete]);

  const advance = () => {
    if (step < 3 && !currentValue.trim()) return; // first 3 are required
    setTransitioning(true);
    const newAnswers = { ...answers, [questions[step].key]: currentValue.trim() };
    setAnswers(newAnswers);
    setCurrentValue('');

    setTimeout(() => {
      if (step >= questions.length - 1) {
        setComplete(true);
        setTimeout(() => setShowFeed(true), 1500);
      } else {
        setStep(step + 1);
      }
      setTransitioning(false);
    }, 300);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      advance();
    }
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
        <span style={{
          fontFamily: 'var(--font-sans)',
          fontSize: 13,
          color: 'var(--text-muted)',
        }}>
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

  return (
    <div style={{
      minHeight: '100%',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--bg-primary)',
      padding: '0 24px',
    }}>
      {/* Previous answers — faded, stacked above */}
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 20,
        marginBottom: Object.keys(answers).length > 0 ? 48 : 0,
        width: '100%',
        maxWidth: 480,
      }}>
        {Object.entries(answers).map(([key, value]) => {
          if (!value) return null;
          const q = questions.find(q => q.key === key);
          return (
            <div key={key} style={{ animation: 'fadeIn 0.4s ease' }}>
              <div style={{
                fontSize: 11,
                letterSpacing: '0.08em',
                textTransform: 'uppercase' as const,
                color: 'var(--text-muted)',
                marginBottom: 4,
              }}>
                {q?.label}
              </div>
              <div style={{
                fontFamily: 'var(--font-serif)',
                fontSize: 14,
                color: 'var(--text-secondary)',
              }}>
                {value}
              </div>
            </div>
          );
        })}
      </div>

      {/* Current question */}
      <div style={{
        width: '100%',
        maxWidth: 480,
        opacity: transitioning ? 0 : 1,
        transition: 'opacity 0.3s ease',
      }}>
        <label style={{
          display: 'block',
          fontFamily: 'var(--font-serif)',
          fontSize: 18,
          color: 'var(--text-primary)',
          marginBottom: 16,
        }}>
          {questions[step].label}
        </label>
        <input
          ref={inputRef}
          type="text"
          value={currentValue}
          onChange={e => setCurrentValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={questions[step].placeholder}
          style={{
            width: '100%',
            fontSize: 15,
            padding: '14px 0',
            background: 'transparent',
            border: 'none',
            borderBottom: '1px solid var(--border)',
            borderRadius: 0,
            color: 'var(--text-primary)',
            fontFamily: 'var(--font-sans)',
            outline: 'none',
          }}
        />
        <div style={{
          marginTop: 12,
          fontSize: 11,
          color: 'var(--text-muted)',
        }}>
          Press Enter to continue
        </div>
      </div>
    </div>
  );
}
