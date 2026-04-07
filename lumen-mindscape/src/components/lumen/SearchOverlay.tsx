import { useState, useEffect, useCallback } from "react";
import { X } from "lucide-react";
import { searchCaptures } from "@/lib/api";

interface SearchResult {
  id: string;
  title: string | null;
  processed_content: string | null;
  similarity: number;
  type: string;
}

interface SearchOverlayProps {
  onClose: () => void;
}

const SearchOverlay = ({ onClose }: SearchOverlayProps) => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const doSearch = useCallback(async (q: string) => {
    if (!q.trim()) {
      setResults([]);
      setSearched(false);
      return;
    }
    setLoading(true);
    try {
      const data = await searchCaptures(q);
      setResults(data.results || []);
      setSearched(true);
    } catch (err) {
      console.error("Search error:", err);
      setResults([]);
      setSearched(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => doSearch(query), 400);
    return () => clearTimeout(timer);
  }, [query, doSearch]);

  return (
    <div className="absolute inset-0 z-40 bg-background/95">
      <div className="max-w-2xl mx-auto px-4 pt-4">
        <div className="flex items-center gap-3 mb-6">
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search captures, concepts, sessions..."
            className="flex-1 bg-transparent text-sm text-lumen-text-primary placeholder:text-lumen-text-muted focus:outline-none"
          />
          <button onClick={onClose} className="text-lumen-text-muted hover:text-lumen-text-secondary transition-colors">
            <X size={16} />
          </button>
        </div>

        {!query && !searched && (
          <p className="text-[13px] text-lumen-text-secondary text-center mt-20">
            Search your knowledge landscape.
          </p>
        )}

        {loading && (
          <p className="text-[13px] text-lumen-text-muted text-center mt-20">
            Searching...
          </p>
        )}

        {searched && !loading && results.length === 0 && (
          <p className="text-[13px] text-lumen-text-secondary text-center mt-20">
            Nothing matches. Try different words.
          </p>
        )}

        {results.length > 0 && (
          <div className="space-y-3">
            {results.map((r) => (
              <div key={r.id} className="bg-card rounded-lg p-3.5 border-[0.5px] border-border">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-mono bg-muted text-lumen-amber-text px-1.5 py-0.5 rounded-full">
                    {r.type || "capture"}
                  </span>
                  <span className="text-[10px] text-lumen-text-muted">
                    {Math.round(r.similarity * 100)}% match
                  </span>
                </div>
                <h3 className="font-serif text-sm font-medium text-lumen-text-primary leading-snug">
                  {r.title || "Untitled"}
                </h3>
                {r.processed_content && (
                  <p className="text-[12px] text-lumen-text-secondary mt-1 line-clamp-2">
                    {r.processed_content}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchOverlay;
