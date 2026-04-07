// Variation B — "The full form"
// All fields visible at once. Serious. Respects user's time.
// Section labels in 11px uppercase. Focus: amber dim border.

import { useState } from 'react';

interface Props {
  onComplete: (data: { craft: string; niche: string; focus: string; questions: string[] }) => void;
}

const Onboarding_B = ({ onComplete }: Props) => {
  const [craft, setCraft] = useState('');
  const [niche, setNiche] = useState('');
  const [focus, setFocus] = useState('');
  const [questions, setQuestions] = useState(['', '', '']);
  const [transitioning, setTransitioning] = useState(false);

  const updateQuestion = (index: number, value: string) => {
    const updated = [...questions];
    updated[index] = value;
    setQuestions(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTransitioning(true);
    setTimeout(() => {
      onComplete({ craft, niche, focus, questions: questions.filter(Boolean) });
    }, 1500);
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
      <form onSubmit={handleSubmit} className="w-full max-w-[480px]">
        <div className="mb-16">
          <h1 className="font-serif text-[28px] font-medium text-[hsl(var(--text-primary))]">Lumen</h1>
          <p className="text-[13px] font-sans text-[hsl(var(--text-muted))] mt-1">A place for understanding.</p>
        </div>

        <div className="space-y-8">
          <FieldB label="YOUR CRAFT" value={craft} onChange={setCraft} placeholder="e.g. Entrepreneurship, Fiction writing, Molecular biology" />
          <FieldB label="YOUR NICHE" value={niche} onChange={setNiche} placeholder="e.g. Enterprise B2B SaaS" />
          <FieldB label="CURRENT FOCUS" value={focus} onChange={setFocus} placeholder="e.g. Converting enterprise trials to annual contracts" />

          <div>
            <label className="block text-[11px] uppercase tracking-[0.12em] font-sans text-[hsl(var(--text-muted))] mb-3">OPEN QUESTIONS</label>
            <div className="space-y-3">
              {questions.map((q, i) => (
                <div key={i} className="border-l-[1px] border-[hsl(var(--amber-dim))] pl-3">
                  <input
                    type="text"
                    value={q}
                    onChange={(e) => updateQuestion(i, e.target.value)}
                    placeholder="What are you trying to figure out?"
                    className="w-full bg-[hsl(var(--card))] border border-[hsl(var(--border-subtle))] rounded-lg px-3 py-2.5 text-sm font-sans text-[hsl(var(--text-primary))] placeholder:text-[hsl(var(--text-muted))] focus:border-[hsl(var(--amber-dim))] focus:outline-none transition-colors"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="w-full mt-12 bg-[hsl(var(--amber))] text-[hsl(var(--primary-foreground))] font-sans font-medium text-[13px] py-2.5 rounded-lg hover:opacity-90 transition-opacity"
        >
          Start building the landscape.
        </button>
      </form>
    </div>
  );
};

const FieldB = ({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder: string }) => (
  <div>
    <label className="block text-[11px] uppercase tracking-[0.12em] font-sans text-[hsl(var(--text-muted))] mb-3">{label}</label>
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full bg-[hsl(var(--card))] border border-[hsl(var(--border-subtle))] rounded-lg px-3 py-2.5 text-sm font-sans text-[hsl(var(--text-primary))] placeholder:text-[hsl(var(--text-muted))] focus:border-[hsl(var(--amber-dim))] focus:outline-none transition-colors"
    />
  </div>
);

export default Onboarding_B;
