import { create } from "zustand";
import type {
  GraphOverview,
  Neighborhood,
  ClusterSummary,
  GraphLandmark,
  BridgeConcept,
  GraphCapture,
  GraphConcept,
  GraphConnection,
  GraphConceptEdge,
  LandmarkEdge,
} from "@/lib/api";

interface GraphFilters {
  timeRange: [Date, Date] | null;
  domains: string[];
  connectionTypes: string[];
  trendFilter: "rising" | "dormant" | null;
}

interface GraphState {
  // Data
  clusters: ClusterSummary[];
  landmarks: GraphLandmark[];
  landmarkEdges: LandmarkEdge[];
  bridges: BridgeConcept[];
  focusClusterId: string | null;
  loadedNeighborhoods: Map<string, Neighborhood>;

  // All loaded captures/concepts/connections (merged from neighborhoods)
  allCaptures: Map<string, GraphCapture>;
  allConcepts: Map<string, GraphConcept>;
  allConnections: GraphConnection[];
  allConceptEdges: GraphConceptEdge[];

  // Interaction
  selectedNodeId: string | null;
  selectedNodeType: "capture" | "concept" | null;
  hoveredNodeId: string | null;
  hoveredNodeType: "capture" | "concept" | null;
  cameraZoom: number;

  // Filters
  filters: GraphFilters;

  // Focus
  focusHighlight: boolean;
  focusNodeIds: Set<string>;

  // Actions
  setOverview: (overview: GraphOverview) => void;
  mergeNeighborhood: (id: string, data: Neighborhood) => void;
  setFocusNodes: (nodeIds: string[]) => void;
  setSelectedNode: (id: string | null, type: "capture" | "concept" | null) => void;
  setHoveredNode: (id: string | null, type: "capture" | "concept" | null) => void;
  setCameraZoom: (zoom: number) => void;
  setFilters: (filters: Partial<GraphFilters>) => void;
  toggleFocusHighlight: () => void;
  resetNeighborhoods: () => void;
  clearAll: () => void;
}

export const useGraphStore = create<GraphState>((set, get) => ({
  // Data
  clusters: [],
  landmarks: [],
  landmarkEdges: [],
  bridges: [],
  focusClusterId: null,
  loadedNeighborhoods: new Map(),

  allCaptures: new Map(),
  allConcepts: new Map(),
  allConnections: [],
  allConceptEdges: [],

  // Interaction
  selectedNodeId: null,
  selectedNodeType: null,
  hoveredNodeId: null,
  hoveredNodeType: null,
  cameraZoom: 80,

  // Filters
  filters: {
    timeRange: null,
    domains: [],
    connectionTypes: [],
    trendFilter: null,
  },

  // Focus
  focusHighlight: true,
  focusNodeIds: new Set(),

  // Actions
  setOverview: (overview) =>
    set({
      clusters: overview.clusters,
      landmarks: overview.landmarks,
      landmarkEdges: overview.landmark_edges,
      bridges: overview.bridges,
      focusClusterId: overview.focus_cluster_id,
    }),

  mergeNeighborhood: (id, data) => {
    const state = get();
    const neighborhoods = new Map(state.loadedNeighborhoods);
    neighborhoods.set(id, data);

    const allCaptures = new Map(state.allCaptures);
    for (const cap of data.captures) {
      allCaptures.set(cap.id, cap);
    }

    const allConcepts = new Map(state.allConcepts);
    for (const concept of data.concepts) {
      allConcepts.set(concept.id, concept);
    }

    const connMap = new Map(state.allConnections.map((c) => [c.id, c]));
    for (const conn of data.connections) {
      connMap.set(conn.id, conn);
    }

    const ceMap = new Map(
      state.allConceptEdges.map((e) => [
        `${e.source_concept_id}-${e.target_concept_id}`,
        e,
      ])
    );
    for (const ce of data.concept_edges) {
      ceMap.set(`${ce.source_concept_id}-${ce.target_concept_id}`, ce);
    }

    set({
      loadedNeighborhoods: neighborhoods,
      allCaptures,
      allConcepts,
      allConnections: Array.from(connMap.values()),
      allConceptEdges: Array.from(ceMap.values()),
    });
  },

  setFocusNodes: (nodeIds) =>
    set({ focusNodeIds: new Set(nodeIds), focusHighlight: true }),

  setSelectedNode: (id, type) =>
    set({ selectedNodeId: id, selectedNodeType: type }),

  setHoveredNode: (id, type) =>
    set({ hoveredNodeId: id, hoveredNodeType: type }),

  setCameraZoom: (zoom) => set({ cameraZoom: zoom }),

  setFilters: (partial) =>
    set((state) => ({ filters: { ...state.filters, ...partial } })),

  toggleFocusHighlight: () =>
    set((state) => ({ focusHighlight: !state.focusHighlight })),

  resetNeighborhoods: () =>
    set({
      loadedNeighborhoods: new Map(),
      allCaptures: new Map(),
      allConcepts: new Map(),
      allConnections: [],
      allConceptEdges: [],
    }),

  clearAll: () =>
    set({
      clusters: [],
      landmarks: [],
      landmarkEdges: [],
      bridges: [],
      focusClusterId: null,
      loadedNeighborhoods: new Map(),
      allCaptures: new Map(),
      allConcepts: new Map(),
      allConnections: [],
      allConceptEdges: [],
      selectedNodeId: null,
      selectedNodeType: null,
      hoveredNodeId: null,
      hoveredNodeType: null,
      focusHighlight: true,
      focusNodeIds: new Set(),
      filters: {
        timeRange: null,
        domains: [],
        connectionTypes: [],
        trendFilter: null,
      },
    }),
}));
