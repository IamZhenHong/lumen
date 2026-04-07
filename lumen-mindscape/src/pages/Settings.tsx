import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { getProfile, updateProfile, clearAllData, clearToken } from "@/lib/api";

const Settings = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"craft" | "account" | "appearance">("craft");
  const [saving, setSaving] = useState(false);

  const stored = (() => {
    try {
      const raw = localStorage.getItem("lumen-profile");
      return raw ? JSON.parse(raw) : { craft: "", niche: "", current_focus: "", open_questions: [] };
    } catch {
      return { craft: "", niche: "", current_focus: "", open_questions: [] };
    }
  })();

  const [craft, setCraft] = useState(stored.craft || "");
  const [niche, setNiche] = useState(stored.niche || "");
  const [focus, setFocus] = useState(stored.current_focus || stored.focus || "");

  // Load from backend on mount
  useEffect(() => {
    getProfile().then((p) => {
      if (p.craft) setCraft(p.craft);
      if (p.niche) setNiche(p.niche);
      if (p.current_focus) setFocus(p.current_focus);
    }).catch(() => {});
  }, []);

  const handleSave = async () => {
    setSaving(true);
    const profileData = { craft, niche, current_focus: focus };
    localStorage.setItem("lumen-profile", JSON.stringify(profileData));

    try {
      await updateProfile(profileData);
    } catch (err) {
      console.error("Failed to save to backend:", err);
    }
    setSaving(false);
    navigate("/feed");
  };

  const handleSignOut = () => {
    clearToken();
    navigate("/");
  };

  const tabs = [
    { key: "craft" as const, label: "Craft" },
    { key: "account" as const, label: "Account" },
    { key: "appearance" as const, label: "Appearance" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
        <button onClick={() => navigate("/feed")} className="text-lumen-text-muted hover:text-lumen-text-secondary transition-colors">
          <ArrowLeft size={16} />
        </button>
        <span className="font-serif text-[15px] text-lumen-text-secondary">Settings</span>
      </div>

      <div className="flex max-w-2xl mx-auto px-4 py-6 gap-8">
        <nav className="space-y-1">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`block text-[13px] px-3 py-1.5 rounded-md transition-colors ${
                activeTab === t.key ? "text-lumen-text-primary bg-card" : "text-lumen-text-secondary hover:text-lumen-text-primary"
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <div className="flex-1">
          {activeTab === "craft" && (
            <div className="space-y-6">
              <SettingsField label="CRAFT" value={craft} onChange={setCraft} />
              <SettingsField label="NICHE" value={niche} onChange={setNiche} />
              <SettingsField label="CURRENT FOCUS" value={focus} onChange={setFocus} />
              <button
                onClick={handleSave}
                disabled={saving}
                className="bg-primary text-primary-foreground text-[13px] font-medium px-4 py-2 rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          )}

          {activeTab === "account" && (
            <div className="space-y-6">
              <div>
                <p className="text-[13px] text-lumen-text-secondary">Authenticated via Supabase</p>
                <button
                  onClick={handleSignOut}
                  className="text-[13px] text-lumen-text-muted hover:text-lumen-text-secondary transition-colors mt-2"
                >
                  Sign out
                </button>
              </div>

              <div className="border-t border-border pt-6">
                <h3 className="text-[13px] text-destructive font-medium mb-1">Reset everything</h3>
                <p className="text-[12px] text-lumen-text-muted mb-3">
                  Delete all captures, connections, syntheses, chat history, and start fresh from onboarding.
                </p>
                <button
                  onClick={async () => {
                    if (!confirm("This will permanently delete ALL your data and reset the app. Are you sure?")) return;
                    try {
                      await clearAllData();
                      localStorage.removeItem("lumen-profile");
                      localStorage.removeItem("lumen-session");
                      localStorage.removeItem("lumen-token");
                      navigate("/");
                    } catch (err) {
                      console.error("Reset error:", err);
                    }
                  }}
                  className="text-[13px] text-destructive border border-destructive/30 px-4 py-2 rounded-lg hover:bg-destructive/10 transition-colors"
                >
                  Reset and start over
                </button>
              </div>
            </div>
          )}

          {activeTab === "appearance" && (
            <div>
              <p className="text-[13px] text-lumen-text-secondary">Dark (default)</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const SettingsField = ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => (
  <div>
    <label className="block text-[11px] uppercase tracking-[0.12em] text-lumen-text-muted mb-2">{label}</label>
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full bg-card border rounded-lg px-3 py-2.5 text-sm text-lumen-text-primary focus:outline-none transition-colors"
      style={{ borderColor: 'hsl(var(--border-subtle))' }}
      onFocus={(e) => e.target.style.borderColor = 'hsl(var(--amber-dim))'}
      onBlur={(e) => e.target.style.borderColor = 'hsl(var(--border-subtle))'}
    />
  </div>
);

export default Settings;
