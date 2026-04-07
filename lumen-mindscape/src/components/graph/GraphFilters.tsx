import { useState } from "react";
import { Filter, X } from "lucide-react";
import { useGraphStore } from "@/stores/graphStore";

const CONNECTION_TYPES = [
  "semantic", "structural", "extends", "contradicts", "instances_of", "parallel",
];

export function GraphFilters() {
  const [expanded, setExpanded] = useState(false);
  const filters = useGraphStore((s) => s.filters);
  const setFilters = useGraphStore((s) => s.setFilters);

  return (
    <div className="absolute top-4 left-4 z-10">
      {!expanded ? (
        <button
          onClick={() => setExpanded(true)}
          className="p-2 rounded-lg bg-lumen-secondary/80 backdrop-blur border border-border
                     text-lumen-secondary hover:text-lumen-primary transition-colors"
        >
          <Filter size={18} />
        </button>
      ) : (
        <div className="w-64 rounded-lg bg-lumen-secondary/90 backdrop-blur border border-border p-4 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-serif text-lumen-primary">Filters</span>
            <button onClick={() => setExpanded(false)} className="text-lumen-muted hover:text-lumen-primary">
              <X size={16} />
            </button>
          </div>

          <div className="space-y-2">
            <span className="text-xs text-lumen-muted uppercase tracking-wide">Edge Type</span>
            <div className="flex flex-wrap gap-1.5">
              {CONNECTION_TYPES.map((type) => {
                const active = filters.connectionTypes.length === 0 || filters.connectionTypes.includes(type);
                return (
                  <button
                    key={type}
                    onClick={() => {
                      const current = filters.connectionTypes;
                      if (current.length === 0) {
                        setFilters({ connectionTypes: [type] });
                      } else if (current.includes(type)) {
                        const next = current.filter((t) => t !== type);
                        setFilters({ connectionTypes: next });
                      } else {
                        setFilters({ connectionTypes: [...current, type] });
                      }
                    }}
                    className={`text-xs px-2 py-1 rounded border transition-colors ${
                      active
                        ? "border-amber-dim text-amber bg-amber/10"
                        : "border-border text-lumen-muted bg-transparent"
                    }`}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs text-lumen-muted uppercase tracking-wide">Trend</span>
            <div className="flex gap-2">
              {(["rising", "dormant"] as const).map((trend) => (
                <button
                  key={trend}
                  onClick={() =>
                    setFilters({ trendFilter: filters.trendFilter === trend ? null : trend })
                  }
                  className={`text-xs px-2 py-1 rounded border transition-colors ${
                    filters.trendFilter === trend
                      ? "border-amber-dim text-amber bg-amber/10"
                      : "border-border text-lumen-muted"
                  }`}
                >
                  {trend}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => setFilters({ connectionTypes: [], trendFilter: null, domains: [], timeRange: null })}
            className="text-xs text-lumen-muted hover:text-lumen-primary transition-colors"
          >
            Clear all filters
          </button>
        </div>
      )}
    </div>
  );
}
