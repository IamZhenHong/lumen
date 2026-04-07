// Variation A — "The single question"
// One question at a time. Fade between. No progress bar.
// Feels like a conversation, not a form.

import { useState } from 'react';

interface Props {
  onComplete: (data: { craft: string; niche: string; focus: string; questions: string[] }) => void;
}

const steps = [
  { key: 'craft', label: 'What is your craft?', placeholder: 'e.g. Entrepreneurship, Fiction writing, Molecular biology' },
  { key: 'niche', label: 'What is your niche within it?', placeholder: 'e.g. Enterprise B2B SaaS' },
  { key: 'focus', label: 'What are you working on right now?', placeholder: 'e.g. Converting enterprise trials to annual contracts' },
  { key: 'q1', label: 'What are you trying to figure out?', placeholder: 'An open question that keeps you up at night' },
  { key: 'q2', label: 'What else?', placeholder: 'Another question, or leave empty to skip' },
  { key: 'q3', label: 'One more?', placeholder: 'One more question, or leave empty to finish' },
];

const Onboarding_A = ({ onComplete }: Props) => {
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<Record<string, string>>({});
  const [fade, setFade] = useState(true);
  const [transitioning, setTransitioning] = useState(false);

  const currentStep = steps[step];
  const isLast = step === steps.length - 1;
  const canSkip = step >= 4; // q2 and q3 are optional

  const advance = () => {
    if (isLast || (canSkip && !values[currentStep.key])) {
      setTransitioning(true);
      setTimeout(() => {
        onComplete({
          craft: values.craft || '',
          niche: values.niche || '',
          focus: values.focus || '',
          questions: [values.q1, values.q2, values.q3].filter(Boolean),
        });
      }, 1500);
      return;
    }
    setFade(false);
    setTimeout(() => {
      setStep((s) => s + 1);
      setFade(true);
    }, 300);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (values[currentStep.key] || canSkip)) {
      e.preventDefault();
      advance();
    }
  };

  if (transitioning) {
    return (
      <div className="min-h-screen bg-[hsl(var(--bg-primary))] flex items-center justify-center">
        <p className="text-[14px] font-serif text-[hsl(var(--text-secondary))]" style={{ animation: 'arrivalFadeIn 500ms ease-out forwards' }}>
          Building your landscape...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[hsl(var(--bg-primary))] flex items-center justify-center px-4">
      <div className="w-full max-w-[480px]">
        <div className="mb-20">
          <h1 className="font-serif text-[28px] font-medium text-[hsl(var(--text-primary))]">Lumen</h1>
          <p className="text-[13px] font-sans text-[hsl(var(--text-muted))] mt-1">A place for understanding.</p>
        </div>

        <div
          className="transition-opacity duration-300"
          style={{ opacity: fade ? 1 : 0 }}
        >
          <p className="text-[15px] font-serif text-[hsl(var(--text-secondary))] mb-4">
            {currentStep.label}
          </p>
          <input
            autoFocus
            key={currentStep.key}
            type="text"
            value={values[currentStep.key] || ''}
            onChange={(e) => setValues({ ...values, [currentStep.key]: e.target.value })}
            onKeyDown={handleKeyDown}
            placeholder={currentStep.placeholder}
            className="w-full bg-transparent border-b border-[hsl(var(--border))] text-[14px] font-sans text-[hsl(var(--text-primary))] placeholder:text-[hsl(var(--text-muted))] pb-2 focus:outline-none focus:border-[hsl(var(--amber-dim))] transition-colors"
          />
          <div className="flex items-center justify-between mt-6">
            <span className="text-[11px] font-sans text-[hsl(var(--text-muted))]">Press Enter</span>
            {canSkip && !values[currentStep.key] && (
              <button
                onClick={advance}
                className="text-[12px] font-sans text-[hsl(var(--text-muted))] hover:text-[hsl(var(--text-secondary))] transition-colors"
              >
                Skip
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Onboarding_A;
