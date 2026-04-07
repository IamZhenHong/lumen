import { useState } from "react";
import { Zap, X, Loader2 } from "lucide-react";
import { triggerCoherence, triggerArticulation, triggerEdge, triggerEncounter } from "@/lib/api";

interface PowerFunctionsPanelProps {
  onClose: () => void;
  onComplete: () => void;
}

const FUNCTIONS = [
  {
    key: "coherence",
    name: "The Coherence",
    description: "Detect patterns across scattered fragments. Surfaces insights you haven't explicitly connected.",
    trigger: triggerCoherence,
    resultKey: "insights",
  },
  {
    key: "articulation",
    name: "The Articulation",
    description: "Name the question you've been circling for weeks without stating. Maps to formal literature.",
    trigger: triggerArticulation,
    resultKey: "articulation",
  },
  {
    key: "edge",
    name: "The Edge",
    description: "Identify gaps in your knowledge landscape. Find the territory you haven't explored yet.",
    trigger: triggerEdge,
    resultKey: "edges",
  },
  {
    key: "encounter",
    name: "The Encounter",
    description: "Surface an external concept that lands precisely where your thinking currently lives.",
    trigger: triggerEncounter,
    resultKey: "encounter",
  },
];

const PowerFunctionsPanel = ({ onClose, onComplete }: PowerFunctionsPanelProps) => {
  const [running, setRunning] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, string>>({});

  const handleTrigger = async (fn: typeof FUNCTIONS[0]) => {
    setRunning(fn.key);
    setResults((prev) => ({ ...prev, [fn.key]: "" }));
    try {
      const data = await fn.trigger();
      const result = data[fn.resultKey];
      if (!result || (Array.isArray(result) && result.length === 0)) {
        setResults((prev) => ({ ...prev, [fn.key]: "No results — not enough data yet, or nothing surfaced above the quality bar." }));
      } else {
        setResults((prev) => ({ ...prev, [fn.key]: "Done — check your feed for new cards." }));
        onComplete();
      }
    } catch (err: any) {
      setResults((prev) => ({ ...prev, [fn.key]: `Error: ${err.message}` }));
    } finally {
      setRunning(null);
    }
  };

  return (
    <div className="fixed inset-0 z-40 bg-background/95 flex items-start justify-center pt-20">
      <div className="w-full max-w-lg px-4">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2">
            <Zap size={16} className="text-lumen-amber" />
            <span className="font-serif text-[15px] text-lumen-text-primary">Power Functions</span>
          </div>
          <button onClick={onClose} className="text-lumen-text-muted hover:text-lumen-text-secondary transition-colors">
            <X size={16} />
          </button>
        </div>

        <p className="text-[12px] text-lumen-text-muted mb-6">
          These run AI analysis across your entire landscape. Results appear as cards in your feed.
        </p>

        <div className="space-y-3">
          {FUNCTIONS.map((fn) => (
            <div key={fn.key} className="bg-card rounded-lg p-4 border-[0.5px] border-border">
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-serif text-sm font-medium text-lumen-text-primary">{fn.name}</span>
                <button
                  onClick={() => handleTrigger(fn)}
                  disabled={running !== null}
                  className="text-[12px] text-lumen-amber hover:opacity-80 transition-opacity disabled:opacity-30 flex items-center gap-1.5"
                >
                  {running === fn.key ? (
                    <>
                      <Loader2 size={12} className="animate-spin" />
                      Running...
                    </>
                  ) : (
                    "Run"
                  )}
                </button>
              </div>
              <p className="text-[12px] text-lumen-text-muted leading-relaxed">{fn.description}</p>
              {results[fn.key] && (
                <p className="text-[11px] text-lumen-text-secondary mt-2 border-t border-border pt-2">
                  {results[fn.key]}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PowerFunctionsPanel;
