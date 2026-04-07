import { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { updateProfile } from "@/lib/api";

const Onboarding = () => {
  const navigate = useNavigate();
  const [craft, setCraft] = useState("");
  const [niche, setNiche] = useState("");
  const [focus, setFocus] = useState("");
  const [questions, setQuestions] = useState(["", "", ""]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // If already onboarded, redirect to feed
  if (localStorage.getItem("lumen-profile")) {
    return <Navigate to="/feed" replace />;
  }

  const updateQuestion = (index: number, value: string) => {
    const updated = [...questions];
    updated[index] = value;
    setQuestions(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!craft.trim()) return;

    setLoading(true);
    setError("");

    try {
      const profileData = { craft, niche, current_focus: focus, open_questions: questions.filter(Boolean) };
      localStorage.setItem("lumen-profile", JSON.stringify(profileData));

      // Update profile in backend (works in dev mode without auth)
      await updateProfile(profileData);

      navigate("/feed");
    } catch (err: any) {
      console.error("Onboarding error:", err);
      setError("Could not connect to backend. Make sure the API is running on localhost:8000.");
      // Still navigate — they can use the UI with local data
      navigate("/feed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <form onSubmit={handleSubmit} className="w-full max-w-[480px]">
        <div className="mb-16">
          <h1 className="font-serif text-[28px] font-medium text-lumen-text-primary">Lumen</h1>
          <p className="text-[13px] text-lumen-text-muted mt-1">A place for understanding.</p>
        </div>

        {error && (
          <div className="mb-6 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-[12px] text-destructive">
            {error}
          </div>
        )}

        <div className="space-y-8">
          <Field label="YOUR CRAFT" value={craft} onChange={setCraft} placeholder="e.g. Systems design, Fiction writing, Molecular biology" />
          <Field label="YOUR NICHE" value={niche} onChange={setNiche} placeholder="e.g. Distributed consensus algorithms" />
          <Field label="CURRENT FOCUS" value={focus} onChange={setFocus} placeholder="e.g. Byzantine fault tolerance in async networks" />

          <div>
            <label className="block text-[11px] uppercase tracking-[0.12em] text-lumen-text-muted mb-3">OPEN QUESTIONS</label>
            <div className="space-y-3">
              {questions.map((q, i) => (
                <div key={i} className="border-l-[1px] border-lumen-amber-dim pl-3">
                  <input
                    type="text"
                    value={q}
                    onChange={(e) => updateQuestion(i, e.target.value)}
                    placeholder="What are you trying to figure out?"
                    className="w-full bg-card border border-border-subtle rounded-lg px-3 py-2.5 text-sm text-lumen-text-primary placeholder:text-lumen-text-muted focus:border-lumen-amber-dim focus:outline-none transition-colors"
                    style={{ borderColor: 'hsl(var(--border-subtle))' }}
                    onFocus={(e) => e.target.style.borderColor = 'hsl(var(--amber-dim))'}
                    onBlur={(e) => e.target.style.borderColor = 'hsl(var(--border-subtle))'}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading || !craft.trim()}
          className="w-full mt-12 bg-primary text-primary-foreground font-medium text-[13px] py-2.5 rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          {loading ? "Setting up..." : "Start building the landscape."}
        </button>
      </form>
    </div>
  );
};

const Field = ({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder: string }) => (
  <div>
    <label className="block text-[11px] uppercase tracking-[0.12em] text-lumen-text-muted mb-3">{label}</label>
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full bg-card border rounded-lg px-3 py-2.5 text-sm text-lumen-text-primary placeholder:text-lumen-text-muted focus:outline-none transition-colors"
      style={{ borderColor: 'hsl(var(--border-subtle))' }}
      onFocus={(e) => e.target.style.borderColor = 'hsl(var(--amber-dim))'}
      onBlur={(e) => e.target.style.borderColor = 'hsl(var(--border-subtle))'}
    />
  </div>
);

export default Onboarding;
