# Knowledge Graph Visualization — Design Spec

## Overview

A full-screen, interactive knowledge graph visualization for Lumen that renders the user's captures and concepts as a constellation/topographic landscape. Built with react-three-fiber (Three.js) for WebGL rendering and HTML/React overlays for UI controls and detail panels.

The graph shows two layers simultaneously: captures as landmark nodes and the concept fabric connecting them underneath. The visual encodes recency (color), engagement (size), frontier status (glow), and connection strength (edge opacity). The user arrives, sees the shape of their thinking, zooms from birds-eye to street-level, clicks nodes to read and act.

---

## Backend

### New Endpoints

#### `GET /api/graph/overview`

Returns the landscape skeleton for initial render. Payload must load in under a second.

**Response:**

```json
{
  "clusters": [
    {
      "id": "cluster_0",
      "centroid": [0.42, 0.71],
      "node_count": 23,
      "top_concepts": ["epistemology", "mental models"],
      "dominant_domain": "philosophy"
    }
  ],
  "landmarks": [
    {
      "id": "capture_uuid",
      "title": "On the nature of understanding",
      "category": "reflection",
      "cluster_id": "cluster_0",
      "position": [0.38, 0.65],
      "recency_score": 0.85,
      "access_count": 12,
      "concept_ids": ["concept_1", "concept_2"]
    }
  ],
  "landmark_edges": [
    {
      "source_id": "capture_uuid_a",
      "target_id": "capture_uuid_b",
      "connection_type": "extends",
      "strength": 0.82
    }
  ],
  "bridges": [
    {
      "id": "concept_uuid",
      "name": "structural analogy",
      "occurrence_count": 14,
      "community_ids": ["cluster_0", "cluster_2", "cluster_5"],
      "position": [0.55, 0.48],
      "bridge_score": 0.92
    }
  ],
  "focus_cluster_id": "cluster_0"
}
```

Landmarks: top 20-30 most connected captures across all clusters.

Bridges: concepts that appear in multiple communities. These are the most navigationally interesting points in the landscape — they connect otherwise separate clusters. `bridge_score` is computed as `len(community_ids) * occurrence_count / max_occurrence`, normalized 0-1. Bridges render at the overview zoom level as slightly larger, slightly brighter concept nodes so the user can spot them immediately and feel pulled toward them. They are visible even when their parent clusters are still rendered as abstract clouds.

#### `GET /api/graph/neighborhood/{id}?depth=2&type=cluster|capture`

Returns full node/edge data for a cluster or capture neighborhood.

**Response:**

```json
{
  "captures": [
    {
      "id": "uuid",
      "title": "...",
      "category": "note",
      "type": "text",
      "cluster_id": "cluster_0",
      "position": [0.4, 0.68],
      "recency_score": 0.7,
      "access_count": 5,
      "is_frontier": false
    }
  ],
  "concepts": [
    {
      "id": "uuid",
      "name": "epistemology",
      "occurrence_count": 8,
      "parent_capture_ids": ["uuid_a", "uuid_b"],
      "position": [0.41, 0.69],
      "is_frontier": true
    }
  ],
  "connections": [
    {
      "id": "uuid",
      "source_id": "uuid",
      "target_id": "uuid",
      "connection_type": "semantic",
      "strength": 0.75,
      "reasoning": "Both explore how mental models shape perception"
    }
  ],
  "concept_edges": [
    {
      "source_concept_id": "uuid",
      "target_concept_id": "uuid",
      "shared_capture_count": 3,
      "edge_types": ["semantic", "structural"]
    }
  ]
}
```

- `type=cluster`: Returns all nodes within the cluster plus 1 hop of neighbors outside it.
- `type=capture`: Returns the immediate neighborhood of a specific capture.

#### `GET /api/graph/current-focus`

Returns the subgraph most relevant to the user's current focus setting. Same response shape as neighborhood. This is what the graph shows on first open before the user does anything.

Relevance is computed by vector similarity between the user's `current_focus` text (embedded) and each capture's embedding — not by recency. The current focus is a semantic concept, not a time window. A capture from three months ago that is highly relevant to "building a piece where harmonic progression is determined by cellular automaton rules" should rank above a capture from yesterday about an unrelated topic. Returns the top N captures by similarity (default 20) plus their concept satellites and connections.

### Community Detection & Layout (`graph/layout.py`)

- **Community detection**: Louvain algorithm on the connections graph (`networkx` + `community` package). Groups captures into clusters based on connection topology.
- **2D projection**: Cluster centroids computed by projecting member capture embeddings to 2D via UMAP. Semantically similar clusters are spatially near each other.
- **Node positioning**: Individual node positions are offsets from their cluster centroid, spread by a single-pass force simulation server-side (not iterative — just separation).
- **Concept positioning**: Concepts positioned as small offsets from their parent capture(s). If a concept belongs to multiple captures, positioned at the centroid of those captures with a small jitter.
- **Frontier detection**: A concept is "frontier" if occurrence in last 2 weeks exceeds prior 2 weeks AND it has fewer than 3 connections. Computed per request.
- **Recency score**: `1.0 / (1 + days_since_created / 30)` — decays over ~30 days.
- **Cache**: Layout cached in-memory. Invalidated by events, not timers — cache is recomputed when a new capture arrives, a capture is deleted, or a connection is committed/dismissed. Stale graph data that omits a connection the user just committed would feel broken. Overview endpoint serves from cache.

### Database Changes

- Add `access_count` integer column to `captures` table (default 0). Incremented when user opens capture detail view.
- Add `cluster_id` text column to `captures` table (nullable). Populated by layout computation.

---

## Frontend

### Dependencies

- `@react-three/fiber` — React renderer for Three.js
- `@react-three/drei` — Helpers (OrbitControls, Html, etc.)
- `three` — Three.js core
- `zustand` — Lightweight state management for graph-specific state

### Component Architecture

```
pages/Graph.tsx                       // Full-screen /graph route
└── GraphCanvas.tsx                   // R3F Canvas, camera, scene
    ├── ClusterClouds.tsx             // Sprite discs for unloaded clusters
    ├── CaptureNodes.tsx              // InstancedMesh — capture spheres
    ├── ConceptNodes.tsx              // InstancedMesh — concept points
    ├── ConnectionEdges.tsx           // LineSegments — capture-capture edges
    ├── ConceptEdges.tsx              // LineSegments — concept-concept edges
    └── NodeLabels.tsx                // Html overlays for node titles at close zoom
├── GraphFilters.tsx                  // HTML overlay — filter controls
├── GraphFocusIndicator.tsx           // HTML overlay — current focus context
├── GraphControls.tsx                 // HTML overlay — zoom, reset, legend
└── CaptureDetailPanel.tsx            // Slide-in panel on node click (reused from feed)
```

### Rendering

**InstancedMesh (two meshes):**

- `CaptureNodes`: `SphereGeometry` (radius ~0.15). Instance attributes: position (vec3), color (vec3), scale (float from `access_count`), opacity (float). One instance per loaded capture.
- `ConceptNodes`: `SphereGeometry` (radius ~0.05). Positioned as satellites offset from parent capture. Color base `#A09080`, shifting toward `#C9A84C` when recent.

**Frontier nodes:** Custom `ShaderMaterial` with emissive term (~0.3). Reads as subtle luminosity against `#0D0C0A` background. Not a point light — emissive in the fragment shader.

**Edges:**

- `ConnectionEdges`: `LineSegments` with `vertexColors`. Color mapped from strength: `#252018` (weak) to `#7A6530` (strong). Connection type encoded as dash pattern via `LineDashedMaterial` — solid (semantic), dashed (contradicts), dotted (extends/structural). Analogical edges (`instances_of`, `parallel`) render with a distinct warm gold color (`#B8963E`) regardless of strength — these are the rarest and most valuable connections (cross-domain structural analogies) and must be visually distinguishable at a glance from topic-cluster semantic edges.
- `ConceptEdges`: Thinner, lower opacity. Only rendered when zoomed into a neighborhood. `edge_types` array from the response determines rendering — if a concept edge carries an analogical type, it gets the same warm gold treatment as analogical capture edges.

**Cluster clouds (unloaded):** `Sprite` with radial gradient texture. Color `#1A1610`, opacity ~0.3, scaled by `node_count`. Positioned at cluster centroid. Replaced by actual nodes when cluster is loaded via zoom.

### Color Palette

All colors from the Lumen design system:

| Element | Color | Hex |
|---------|-------|-----|
| Background | Dark warm black | `#0D0C0A` |
| Capture nodes (base) | Warm light | `#EDE8E0` |
| Concept nodes (base) | Warm mid gray | `#A09080` |
| Recent/active nodes | Amber | `#C9A84C` |
| Dormant nodes | Warm dark | `#605850` |
| Weak edges | Dark warm | `#252018` |
| Strong edges | Gold dark | `#7A6530` |
| Cluster clouds | Subtle warm | `#1A1610` |
| Analogical edges | Warm gold | `#B8963E` |
| Bridge concepts | Bright warm | `#D4B85A` |
| Frontier glow | Emissive amber | `#C9A84C` at 0.3 emissive |

### Camera & Zoom (Level of Detail)

`OrbitControls` constrained to near-2D (max polar angle ~30 degrees — tilted overhead, not free 3D).

| Zoom Level | Camera Z | What Renders | Data Source |
|------------|----------|--------------|-------------|
| Far | > 50 | Cluster clouds + landmark nodes + bridge concepts | `overview` |
| Mid | 15–50 | Cluster clouds fading, landmark labels, landmark edges | `overview` |
| Near | < 15 | Full nodes, concept satellites, all edges, node title labels | `neighborhood` |

`useFrame` hook checks camera distance to each cluster centroid. When a cluster crosses the "near" threshold, triggers `GET /api/graph/neighborhood/{clusterId}?depth=2&type=cluster`.

### Focus Integration

On mount, `GET /api/graph/current-focus` preloads the focus-relevant subgraph. Those nodes render at full opacity and slightly larger scale. Everything else at 40% opacity. "Show all" button removes dimming.

The focus strip from the feed page is reflected in `GraphFocusIndicator.tsx` — shows the current craft/focus text as a subtle label in the top-right.

### Interaction

- **Hover**: Raycaster on InstancedMesh detects hovered instance index. Floating Html tooltip: title, category, top concepts.
- **Click**: Sets `selectedNodeId`. Opens `CaptureDetailPanel` (320px, right edge). Triggers `GET /api/graph/neighborhood/{captureId}?depth=1&type=capture`. Selected node full brightness, neighbors 80%, rest 30%.
- **Double-click**: Smooth camera animation to center on clicked node (lerp over 500ms).
- **Panel open**: Graph viewport width shrinks by 320px. Nothing hidden behind panel.

### Filters (`GraphFilters.tsx`)

Positioned top-left. Collapsed to icon row by default, expands on click. Uses existing shadcn/ui components.

| Filter | Control | Behavior |
|--------|---------|----------|
| Time range | Range slider | Nodes outside range fade to 0 opacity, edges disappear. Cluster clouds resize. |
| Domain | Multi-select dropdown | Dims nodes outside selected domains. |
| Connection type | Toggle buttons | Hides edges of toggled-off types. |
| Engagement trend | Two-state toggle (rising/dormant) | Matching nodes brighten, non-matching dim. |

All filters are client-side on loaded data. They modify InstancedMesh buffer attributes directly. No API calls. Instant.

### State Management

```typescript
interface GraphState {
  // Data
  clusters: ClusterSummary[]
  landmarks: GraphNode[]
  loadedNeighborhoods: Map<string, Neighborhood>

  // Interaction
  selectedNodeId: string | null
  hoveredNodeId: string | null
  cameraZoom: number

  // Filters
  filters: {
    timeRange: [Date, Date] | null
    domains: string[]
    connectionTypes: string[]
    trendFilter: 'rising' | 'dormant' | null
  }

  // Focus
  focusHighlight: boolean
  focusNodeIds: Set<string>
}
```

`zustand` for graph state. React Query for API calls with `staleTime: Infinity` and `gcTime: Infinity` for all graph endpoints.

### Cache Strategy

- `loadedNeighborhoods` persists in zustand for the session. Never re-fetched unless invalidated.
- Cache invalidation is event-driven: when a new capture is created, a capture is deleted, or a connection is committed/dismissed (detected via existing React Query mutation callbacks), all graph queries are invalidated. Next `/graph` visit re-fetches overview and clears loaded neighborhoods.
- Navigating away from `/graph` and back within the same session does not re-fetch if no invalidation event occurred.

### Data Flow

```
Mount /graph
  ├── GET /api/graph/current-focus → preload focus subgraph, highlight those nodes
  ├── GET /api/graph/overview → load clusters + landmarks
  └── Render: focus nodes highlighted, clusters as clouds, landmarks as spheres

Zoom toward cluster
  └── Camera distance < 15 to cluster centroid
      └── GET /api/graph/neighborhood/{clusterId}?depth=2&type=cluster
          └── Merge into loadedNeighborhoods → replace cloud with nodes + edges

Click capture node
  ├── selectedNodeId set → CaptureDetailPanel opens
  ├── GET /api/graph/neighborhood/{captureId}?depth=1&type=capture
  └── Dim all except selected + neighbors

Apply filter
  └── Client-side: update instance buffer attributes → instant visual change

Clear selection
  └── Close panel, restore opacity, return to previous zoom state
```

### Route & Navigation

- New route `/graph` in `App.tsx`.
- Nav link in existing `TopBar`.
- From feed: "View in graph" action on connection cards navigates to `/graph?focus={captureId}`. Graph opens centered on that node with its neighborhood loaded.

---

## Non-Goals (Explicitly Out of Scope)

- 3D free-rotation (constrained to tilted overhead)
- Real-time collaborative graph editing
- Graph editing/manual node creation from the graph view
- Mobile-optimized graph (desktop-first, mobile deferred)
- Export/share graph as image
- Animation of graph growth over time (playback)
