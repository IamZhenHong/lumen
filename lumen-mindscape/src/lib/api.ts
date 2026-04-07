const API_BASE = "/api";

// ---------- Auth / Session ----------

// For MVP: localStorage token. In production: Supabase Auth JWT.
// The token is a JWT that the backend validates.

export function getToken(): string | null {
  return localStorage.getItem("lumen-token");
}

export function setToken(token: string) {
  localStorage.setItem("lumen-token", token);
}

export function clearToken() {
  localStorage.removeItem("lumen-token");
  localStorage.removeItem("lumen-profile");
}

export function isAuthenticated(): boolean {
  return !!getToken();
}

function authHeaders(): Record<string, string> {
  const token = getToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { ...authHeaders(), ...(options.headers || {}) },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `API error: ${res.status}`);
  }
  return res;
}

// ---------- Profile ----------

export async function getProfile() {
  const res = await apiFetch("/profile");
  return res.json();
}

export async function updateProfile(data: {
  craft?: string;
  niche?: string;
  current_focus?: string;
  open_questions?: string[];
}) {
  const res = await apiFetch("/profile", {
    method: "PUT",
    body: JSON.stringify(data),
  });
  return res.json();
}

// ---------- Captures ----------

export async function createCapture(rawContent: string, type: string = "text") {
  const res = await apiFetch("/captures", {
    method: "POST",
    body: JSON.stringify({ raw_content: rawContent, type }),
  });
  return res.json();
}

export async function listCaptures(params?: { status?: string; type?: string; limit?: number }) {
  const searchParams = new URLSearchParams();
  if (params?.status) searchParams.set("status", params.status);
  if (params?.type) searchParams.set("type", params.type);
  if (params?.limit) searchParams.set("limit", String(params.limit));
  const qs = searchParams.toString();
  const res = await apiFetch(`/captures${qs ? `?${qs}` : ""}`);
  return res.json();
}

export async function getCapture(captureId: string) {
  const res = await apiFetch(`/captures/${captureId}`);
  return res.json();
}

export async function deleteCapture(captureId: string) {
  await apiFetch(`/captures/${captureId}`, { method: "DELETE" });
}

export async function clearAllData() {
  await apiFetch("/captures", { method: "DELETE" });
}

// ---------- Feed ----------

export async function fetchFeed(cursor?: string, limit = 20) {
  const params = new URLSearchParams({ limit: String(limit) });
  if (cursor) params.set("cursor", cursor);
  const res = await apiFetch(`/feed?${params}`);
  return res.json();
}

// ---------- Search ----------

export async function searchCaptures(query: string, limit = 10) {
  const params = new URLSearchParams({ q: query, limit: String(limit) });
  const res = await apiFetch(`/search?${params}`);
  return res.json();
}

// ---------- Connections ----------

export async function listConnections(status?: string) {
  const params = status ? `?status=${status}` : "";
  const res = await apiFetch(`/connections${params}`);
  return res.json();
}

export async function commitConnection(connectionId: string) {
  const res = await apiFetch(`/connections/${connectionId}/commit`, { method: "POST" });
  return res.json();
}

export async function dismissConnection(connectionId: string) {
  const res = await apiFetch(`/connections/${connectionId}/dismiss`, { method: "POST" });
  return res.json();
}

// ---------- Syntheses ----------

export async function commitSynthesis(synthesisId: string) {
  const res = await apiFetch(`/syntheses/${synthesisId}/commit`, { method: "POST" });
  return res.json();
}

export async function dismissSynthesis(synthesisId: string) {
  const res = await apiFetch(`/syntheses/${synthesisId}/dismiss`, { method: "POST" });
  return res.json();
}

// ---------- Chat ----------

export async function createChatSession(title?: string) {
  const res = await apiFetch("/chat/sessions", {
    method: "POST",
    body: JSON.stringify({ title }),
  });
  return res.json();
}

export async function listChatSessions() {
  const res = await apiFetch("/chat/sessions");
  return res.json();
}

export async function getChatMessages(sessionId: string) {
  const res = await apiFetch(`/chat/sessions/${sessionId}/messages`);
  return res.json();
}

export function streamChat(
  sessionId: string,
  message: string,
  contextCaptureIds: string[] = [],
  onChunk: (text: string) => void,
  onDone: (messageId?: string) => void,
) {
  const token = getToken();
  fetch(`${API_BASE}/chat/sessions/${sessionId}/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      content: message,
      context_capture_ids: contextCaptureIds,
    }),
  }).then(async (res) => {
    if (!res.ok) {
      onChunk("[Error: " + (await res.text()) + "]");
      onDone();
      return;
    }
    const reader = res.body?.getReader();
    if (!reader) { onDone(); return; }
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";
      for (const line of lines) {
        if (!line.startsWith("data: ")) continue;
        const raw = line.slice(6).trim();
        if (!raw) continue;
        try {
          const data = JSON.parse(raw);
          if (data.done) {
            onDone(data.message_id);
            return;
          }
          if (data.token) {
            onChunk(data.token);
          }
        } catch {
          // Non-JSON SSE line, skip
        }
      }
    }
    onDone();
  });
}

// ---------- Power Functions ----------

export async function triggerBridge(captureId: string) {
  const res = await apiFetch("/power-functions/bridge", {
    method: "POST",
    body: JSON.stringify({ capture_id: captureId }),
  });
  return res.json();
}

export async function triggerCoherence() {
  const res = await apiFetch("/power-functions/coherence", { method: "POST" });
  return res.json();
}

export async function triggerArticulation() {
  const res = await apiFetch("/power-functions/articulation", { method: "POST" });
  return res.json();
}

export async function triggerEdge() {
  const res = await apiFetch("/power-functions/edge", { method: "POST" });
  return res.json();
}

export async function triggerEncounter() {
  const res = await apiFetch("/power-functions/encounter", { method: "POST" });
  return res.json();
}

// ---------- Jobs ----------

export async function listJobs(status?: string) {
  const params = status ? `?status=${status}` : "";
  const res = await apiFetch(`/jobs${params}`);
  return res.json();
}

// ---------- Legacy compatibility ----------
// Kept for onboarding flow until Supabase Auth is added

export function getSession(): { userId: string; craftId: string } | null {
  // If we have a token, we're authenticated
  if (getToken()) {
    return { userId: "authenticated", craftId: "default" };
  }
  return null;
}

export function setSession(userId: string, _craftId: string) {
  // In v2, "session" is just the JWT token.
  // This is a shim for the onboarding flow.
  // The real token should be set via setToken() after Supabase Auth login.
}

// ── Graph Visualization ──────────────────────────────────────────

export interface ClusterSummary {
  id: string;
  centroid: [number, number];
  node_count: number;
  top_concepts: string[];
  dominant_domain: string | null;
}

export interface GraphLandmark {
  id: string;
  title: string | null;
  category: string | null;
  cluster_id: string;
  position: [number, number];
  recency_score: number;
  access_count: number;
  concept_ids: string[];
}

export interface LandmarkEdge {
  source_id: string;
  target_id: string;
  connection_type: string;
  strength: number;
}

export interface BridgeConcept {
  id: string;
  name: string;
  occurrence_count: number;
  community_ids: string[];
  position: [number, number];
  bridge_score: number;
}

export interface GraphOverview {
  clusters: ClusterSummary[];
  landmarks: GraphLandmark[];
  landmark_edges: LandmarkEdge[];
  bridges: BridgeConcept[];
  focus_cluster_id: string | null;
}

export interface GraphCapture {
  id: string;
  title: string | null;
  category: string | null;
  type: string | null;
  cluster_id: string | null;
  position: [number, number];
  recency_score: number;
  access_count: number;
  is_frontier: boolean;
}

export interface GraphConcept {
  id: string;
  name: string;
  occurrence_count: number;
  parent_capture_ids: string[];
  position: [number, number];
  is_frontier: boolean;
}

export interface GraphConnection {
  id: string;
  source_id: string;
  target_id: string;
  connection_type: string;
  strength: number;
  reasoning: string | null;
}

export interface GraphConceptEdge {
  source_concept_id: string;
  target_concept_id: string;
  shared_capture_count: number;
  edge_types: string[];
}

export interface Neighborhood {
  captures: GraphCapture[];
  concepts: GraphConcept[];
  connections: GraphConnection[];
  concept_edges: GraphConceptEdge[];
}

export async function fetchGraphOverview(): Promise<GraphOverview> {
  const res = await apiFetch("/graph/overview");
  return res.json();
}

export async function fetchNeighborhood(
  id: string,
  type: "cluster" | "capture" = "capture",
  depth: number = 2
): Promise<Neighborhood> {
  const res = await apiFetch(`/graph/neighborhood/${id}?type=${type}&depth=${depth}`);
  return res.json();
}

export async function fetchCurrentFocus(limit: number = 20): Promise<Neighborhood> {
  const res = await apiFetch(`/graph/current-focus?limit=${limit}`);
  return res.json();
}

// Graph cache invalidation keys
export const GRAPH_QUERY_KEYS = {
  overview: ["graph", "overview"] as const,
  focus: ["graph", "current-focus"] as const,
  neighborhood: (id: string) => ["graph", "neighborhood", id] as const,
  all: ["graph"] as const,
};
