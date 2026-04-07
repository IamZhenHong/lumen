import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import TopBar from "@/components/lumen/TopBar";
import FocusStrip from "@/components/lumen/FocusStrip";
import CaptureInput from "@/components/lumen/CaptureInput";
import CaptureCard from "@/components/lumen/cards/CaptureCard";
import ConnectionCard from "@/components/lumen/cards/ConnectionCard";
import AISynthesisCard from "@/components/lumen/cards/AISynthesisCard";
import JobCard from "@/components/lumen/cards/JobCard";
import ChatPanel from "@/components/lumen/ChatPanel";
import SearchOverlay from "@/components/lumen/SearchOverlay";
import PowerFunctionsPanel from "@/components/lumen/PowerFunctionsPanel";
import { MessageCircle, Zap, Trash2 } from "lucide-react";
import { fetchFeed, createCapture, deleteCapture, clearAllData, commitConnection, dismissConnection, commitSynthesis, dismissSynthesis, getProfile, isAuthenticated, GRAPH_QUERY_KEYS } from "@/lib/api";

interface FeedItem {
  type: string;
  data: any;
  sort_key: string;
}

const MOCK_PROFILE = {
  craft: "Systems Design",
  niche: "Distributed consensus algorithms",
  current_focus: "Byzantine fault tolerance in asynchronous networks",
  open_questions: [
    "Can we achieve consensus without synchrony assumptions?",
    "What's the practical ceiling for BFT node count?",
  ],
};

const Feed = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showSearch, setShowSearch] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [showPower, setShowPower] = useState(false);
  const [feedItems, setFeedItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [capturing, setCapturing] = useState(false);
  const [profile, setProfile] = useState(MOCK_PROFILE);

  // Load profile from backend
  useEffect(() => {
    const stored = localStorage.getItem("lumen-profile");
    if (stored) {
      try { setProfile(JSON.parse(stored)); } catch {}
    }
    getProfile().then((p) => {
      const mapped = {
        craft: p.craft || "",
        niche: p.niche || "",
        current_focus: p.current_focus || "",
        open_questions: p.open_questions || [],
      };
      setProfile(mapped);
      localStorage.setItem("lumen-profile", JSON.stringify(mapped));
    }).catch(() => {});
  }, []);

  const loadFeed = useCallback(async () => {
    try {
      const data = await fetchFeed();
      setFeedItems(data.items || []);
    } catch (err) {
      console.error("Feed load error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  const handleCapture = async (text: string) => {
    setCapturing(true);
    try {
      const isUrl = text.trim().startsWith("http");
      const result = await createCapture(text, isUrl ? "url" : "text");
      const newId = result.id;

      // Invalidate graph cache after capture creation
      queryClient.invalidateQueries({ queryKey: GRAPH_QUERY_KEYS.all });

      // Wait 3s for pipeline, then check. Retry a few times with backoff.
      const delays = [3000, 4000, 5000, 5000, 5000];
      let found = false;
      for (const delay of delays) {
        await new Promise((r) => setTimeout(r, delay));
        try {
          const data = await fetchFeed();
          const items = data.items || [];
          if (items.some((item: any) => item.type === "capture" && item.data.id === newId)) {
            setFeedItems(items);
            found = true;
            break;
          }
        } catch {}
      }
      if (!found) loadFeed();
      setCapturing(false);
    } catch (err) {
      console.error("Capture error:", err);
      setCapturing(false);
    }
  };

  const handleCommitConnection = async (connectionId: string) => {
    try {
      await commitConnection(connectionId);
      queryClient.invalidateQueries({ queryKey: GRAPH_QUERY_KEYS.all });
      loadFeed();
    } catch (err) {
      console.error("Commit error:", err);
    }
  };

  const handleDismissConnection = async (connectionId: string) => {
    try {
      await dismissConnection(connectionId);
      queryClient.invalidateQueries({ queryKey: GRAPH_QUERY_KEYS.all });
      loadFeed();
    } catch (err) {
      console.error("Dismiss error:", err);
    }
  };

  const handleCommitSynthesis = async (synthesisId: string) => {
    try {
      await commitSynthesis(synthesisId);
      queryClient.invalidateQueries({ queryKey: GRAPH_QUERY_KEYS.all });
      loadFeed();
    } catch (err) {
      console.error("Commit synthesis error:", err);
    }
  };

  const handleDismissSynthesis = async (synthesisId: string) => {
    try {
      await dismissSynthesis(synthesisId);
      queryClient.invalidateQueries({ queryKey: GRAPH_QUERY_KEYS.all });
      loadFeed();
    } catch (err) {
      console.error("Dismiss synthesis error:", err);
    }
  };

  const handleDeleteCapture = async (captureId: string) => {
    try {
      await deleteCapture(captureId);
      queryClient.invalidateQueries({ queryKey: GRAPH_QUERY_KEYS.all });
      loadFeed();
    } catch (err) {
      console.error("Delete error:", err);
    }
  };

  const handleClearAll = async () => {
    if (!confirm("Delete ALL captures, connections, and syntheses? This cannot be undone.")) return;
    try {
      await clearAllData();
      queryClient.invalidateQueries({ queryKey: GRAPH_QUERY_KEYS.all });
      setFeedItems([]);
    } catch (err) {
      console.error("Clear all error:", err);
      loadFeed();
    }
  };

  const connections = feedItems.filter((i) => i.type === "connection");
  const captures = feedItems.filter((i) => i.type === "capture");
  const syntheses = feedItems.filter((i) => i.type === "synthesis");

  return (
    <div className="min-h-screen bg-background relative">
      <TopBar
        craftName={profile.craft || "Systems Design"}
        onSearchClick={() => setShowSearch(true)}
        onSettingsClick={() => navigate("/settings")}
      />
      <FocusStrip
        craftName={profile.craft || "Systems Design"}
        currentFocus={profile.current_focus || ""}
        openQuestions={profile.open_questions || []}
      />
      <CaptureInput onCapture={handleCapture} />

      {capturing && (
        <div className="px-4 py-2">
          <JobCard label="Processing capture..." />
        </div>
      )}

      <div className="px-4 py-3">
        {loading ? (
          <div className="text-center py-12">
            <p className="text-[13px] text-lumen-text-muted">Loading your landscape...</p>
          </div>
        ) : feedItems.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-[13px] text-lumen-text-secondary">Your landscape is empty.</p>
            <p className="text-[12px] text-lumen-text-muted mt-1">Paste a thought, a link, or a quote above to begin.</p>
          </div>
        ) : (
          <div className="flex gap-3">
            <div className="w-full md:w-[58%] space-y-3">
              {connections.map((item) => (
                <ConnectionCard
                  key={item.data.id}
                  id={item.data.id}
                  sourceCapture={item.data.source_capture || { title: "Source capture" }}
                  targetCapture={item.data.target_capture || { title: "Connected capture" }}
                  reasoning={item.data.reasoning}
                  timestamp={timeAgo(item.sort_key)}
                  connectionType={item.data.connection_type}
                  strength={item.data.strength}
                  committed={item.data.status === "committed"}
                  onCommit={() => handleCommitConnection(item.data.id)}
                  onDismiss={() => handleDismissConnection(item.data.id)}
                />
              ))}

              {syntheses.map((item) => (
                <AISynthesisCard
                  key={item.data.id}
                  id={item.data.id}
                  content={item.data.content}
                  type={item.data.type || "synthesis"}
                  committed={item.data.status === "committed"}
                  onCommit={() => handleCommitSynthesis(item.data.id)}
                  onDismiss={() => handleDismissSynthesis(item.data.id)}
                />
              ))}

              {captures
                .filter((_, i) => i % 2 === 0)
                .map((item) => (
                  <CaptureCard
                    key={item.data.id}
                    id={item.data.id}
                    title={item.data.title || "Untitled"}
                    type={item.data.category || "note"}
                    source={item.data.type === "url" ? "URL" : "TEXT"}
                    timestamp={timeAgo(item.sort_key)}
                    content={item.data.processed_content}
                    rawContent={item.data.raw_content}
                    concepts={[]}
                    domain={item.data.domain}
                    onDelete={() => handleDeleteCapture(item.data.id)}
                  />
                ))}
            </div>

            <div className="hidden md:block w-[38%] space-y-3">
              {captures
                .filter((_, i) => i % 2 === 1)
                .map((item) => (
                  <CaptureCard
                    key={item.data.id}
                    id={item.data.id}
                    title={item.data.title || "Untitled"}
                    type={item.data.category || "note"}
                    source={item.data.type === "url" ? "URL" : "TEXT"}
                    timestamp={timeAgo(item.sort_key)}
                    content={item.data.processed_content}
                    rawContent={item.data.raw_content}
                    concepts={[]}
                    domain={item.data.domain}
                    onDelete={() => handleDeleteCapture(item.data.id)}
                  />
                ))}
            </div>
          </div>
        )}
      </div>

      <div className="fixed bottom-4 right-4 md:bottom-6 md:right-6 flex flex-col gap-2 z-20">
        <button
          onClick={handleClearAll}
          className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center text-lumen-text-muted hover:text-destructive transition-colors"
          title="Clear all data"
        >
          <Trash2 size={18} />
        </button>
        <button
          onClick={() => setShowPower(true)}
          className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center text-lumen-text-muted hover:text-lumen-amber transition-colors"
          title="Power Functions"
        >
          <Zap size={18} />
        </button>
        <button
          onClick={() => navigate("/chat")}
          className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center text-lumen-text-muted hover:text-lumen-amber transition-colors"
          title="Chat"
        >
          <MessageCircle size={18} />
        </button>
      </div>

      {showChat && (
        <div className="fixed right-0 top-0 bottom-0 w-full md:w-[40%] z-30">
          <ChatPanel onClose={() => setShowChat(false)} craftName={profile.craft || "Systems Design"} />
        </div>
      )}

      {showSearch && <SearchOverlay onClose={() => setShowSearch(false)} />}

      {showPower && (
        <PowerFunctionsPanel
          onClose={() => setShowPower(false)}
          onComplete={() => loadFeed()}
        />
      )}
    </div>
  );
};

function timeAgo(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.floor(days / 7);
  return `${weeks}w ago`;
}

export default Feed;
