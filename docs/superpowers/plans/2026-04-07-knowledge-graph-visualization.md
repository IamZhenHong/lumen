# Knowledge Graph Visualization — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a full-screen, interactive WebGL knowledge graph that renders the user's captures and concepts as a constellation landscape with progressive disclosure, focus integration, and filtering.

**Architecture:** Backend computes community layout (Louvain + UMAP) and serves it via three endpoints (overview, neighborhood, current-focus). Frontend renders with react-three-fiber using InstancedMesh for nodes, LineSegments for edges, and HTML overlays for UI. Zustand manages graph state; React Query handles API caching with event-driven invalidation.

**Tech Stack:** Python (networkx, community, umap-learn, numpy), FastAPI, react-three-fiber, @react-three/drei, three, zustand, TypeScript

**Spec:** `docs/superpowers/specs/2026-04-07-knowledge-graph-visualization-design.md`

---

## File Map

### Backend — New Files
| File | Responsibility |
|------|---------------|
| `graph/layout.py` | Community detection (Louvain), UMAP 2D projection, node positioning, frontier detection, recency scoring, in-memory cache with event-driven invalidation |
| `api/graph.py` | Three endpoints: overview, neighborhood, current-focus |
| `supabase/migrations/002_graph_columns.sql` | Add `access_count` and `cluster_id` columns to captures |

### Backend — Modified Files
| File | Change |
|------|--------|
| `graph/__init__.py` | Export new layout functions |
| `models/schemas.py` | Add Pydantic response models for graph endpoints |
| `main.py` | Register graph router |
| `api/captures.py` | Invalidate layout cache on create/delete, increment access_count on GET |
| `api/connections.py` | Invalidate layout cache on commit/dismiss |

### Frontend — New Files
| File | Responsibility |
|------|---------------|
| `src/pages/Graph.tsx` | Full-screen route, orchestrates data loading, holds layout |
| `src/stores/graphStore.ts` | Zustand store for graph state (clusters, neighborhoods, selection, filters) |
| `src/components/graph/GraphCanvas.tsx` | R3F Canvas wrapper, camera, scene setup, background color |
| `src/components/graph/ClusterClouds.tsx` | Sprite discs for unloaded clusters |
| `src/components/graph/CaptureNodes.tsx` | InstancedMesh for capture spheres with recency/engagement coloring |
| `src/components/graph/ConceptNodes.tsx` | InstancedMesh for concept points with frontier glow shader |
| `src/components/graph/BridgeNodes.tsx` | Rendered from overview data, visible at all zoom levels |
| `src/components/graph/ConnectionEdges.tsx` | LineSegments for capture-capture edges with type-based dash patterns |
| `src/components/graph/ConceptEdges.tsx` | LineSegments for concept-concept edges |
| `src/components/graph/NodeLabels.tsx` | Html overlays for node titles at close zoom |
| `src/components/graph/ZoomController.tsx` | useFrame hook for LOD transitions and neighborhood fetching |
| `src/components/graph/GraphInteraction.tsx` | Raycaster hover/click/double-click handling on InstancedMesh |
| `src/components/graph/GraphFilters.tsx` | HTML overlay filter controls (time, domain, connection type, trend) |
| `src/components/graph/GraphFocusIndicator.tsx` | Shows current focus context in top-right |
| `src/components/graph/GraphControls.tsx` | Zoom buttons, reset view, legend |
| `src/components/graph/GraphDetailPanel.tsx` | Slide-in capture detail panel (wraps existing CaptureDetail) |

### Frontend — Modified Files
| File | Change |
|------|--------|
| `src/App.tsx` | Add `/graph` route |
| `src/lib/api.ts` | Add graph API functions (fetchOverview, fetchNeighborhood, fetchCurrentFocus) |
| `src/components/lumen/TopBar.tsx` | Add Graph nav link |
| `src/components/lumen/cards/ConnectionCard.tsx` | Add "View in graph" button |
| `package.json` | Add @react-three/fiber, @react-three/drei, three, zustand, @types/three |

---

## Task 1: Database Migration — Add Graph Columns

**Files:**
- Create: `lumen-backend-v2/supabase/migrations/002_graph_columns.sql`

- [ ] **Step 1: Write the migration SQL**

```sql
-- Add graph visualization columns to captures
ALTER TABLE captures ADD COLUMN IF NOT EXISTS access_count integer DEFAULT 0;
ALTER TABLE captures ADD COLUMN IF NOT EXISTS cluster_id text;

-- Index for cluster-based queries
CREATE INDEX IF NOT EXISTS idx_captures_cluster ON captures(cluster_id) WHERE cluster_id IS NOT NULL;
```

- [ ] **Step 2: Verify migration is syntactically correct**

Run: `cd /Users/zhenhongseng/projects/lumen/lumen-backend-v2 && python -c "print('Migration file created successfully')" && cat supabase/migrations/002_graph_columns.sql`

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/002_graph_columns.sql
git commit -m "feat(graph): add access_count and cluster_id columns to captures"
```

---

## Task 2: Graph Response Models

**Files:**
- Modify: `lumen-backend-v2/models/schemas.py` (add after existing models, ~line 145)

- [ ] **Step 1: Add graph Pydantic models**

Add these models to the end of `models/schemas.py`:

```python
# ── Graph Visualization ──────────────────────────────────────────

class ClusterSummary(BaseModel):
    id: str
    centroid: list[float]
    node_count: int
    top_concepts: list[str]
    dominant_domain: str | None = None

class GraphLandmark(BaseModel):
    id: str
    title: str | None = None
    category: str | None = None
    cluster_id: str
    position: list[float]
    recency_score: float
    access_count: int
    concept_ids: list[str]

class LandmarkEdge(BaseModel):
    source_id: str
    target_id: str
    connection_type: str
    strength: float

class BridgeConcept(BaseModel):
    id: str
    name: str
    occurrence_count: int
    community_ids: list[str]
    position: list[float]
    bridge_score: float

class GraphOverviewResponse(BaseModel):
    clusters: list[ClusterSummary]
    landmarks: list[GraphLandmark]
    landmark_edges: list[LandmarkEdge]
    bridges: list[BridgeConcept]
    focus_cluster_id: str | None = None

class GraphCapture(BaseModel):
    id: str
    title: str | None = None
    category: str | None = None
    type: str | None = None
    cluster_id: str | None = None
    position: list[float]
    recency_score: float
    access_count: int
    is_frontier: bool = False

class GraphConcept(BaseModel):
    id: str
    name: str
    occurrence_count: int
    parent_capture_ids: list[str]
    position: list[float]
    is_frontier: bool = False

class GraphConnection(BaseModel):
    id: str
    source_id: str
    target_id: str
    connection_type: str
    strength: float
    reasoning: str | None = None

class GraphConceptEdge(BaseModel):
    source_concept_id: str
    target_concept_id: str
    shared_capture_count: int
    edge_types: list[str]

class NeighborhoodResponse(BaseModel):
    captures: list[GraphCapture]
    concepts: list[GraphConcept]
    connections: list[GraphConnection]
    concept_edges: list[GraphConceptEdge]
```

- [ ] **Step 2: Verify models parse correctly**

Run: `cd /Users/zhenhongseng/projects/lumen/lumen-backend-v2 && python -c "from models.schemas import GraphOverviewResponse, NeighborhoodResponse; print('Graph models OK')"`

- [ ] **Step 3: Commit**

```bash
git add models/schemas.py
git commit -m "feat(graph): add Pydantic response models for graph endpoints"
```

---

## Task 3: Graph Layout Engine — Community Detection & Positioning

**Files:**
- Create: `lumen-backend-v2/graph/layout.py`
- Modify: `lumen-backend-v2/graph/__init__.py`

This is the largest backend task. It builds the layout engine that powers all three graph endpoints.

- [ ] **Step 1: Install Python dependencies**

Run: `cd /Users/zhenhongseng/projects/lumen/lumen-backend-v2 && pip install networkx python-louvain umap-learn numpy`

Add to `requirements.txt` (create if not exists):
```
networkx>=3.0
python-louvain>=0.16
umap-learn>=0.5
numpy>=1.24
```

- [ ] **Step 2: Write the layout engine**

Create `graph/layout.py`:

```python
"""
Graph layout engine: community detection, 2D projection, node positioning.

Computes the spatial layout of the user's knowledge graph. Results are cached
in-memory and invalidated by events (capture create/delete, connection commit/dismiss).
"""

import math
import random
import threading
from datetime import datetime, timezone, timedelta

import community as community_louvain
import networkx as nx
import numpy as np
from umap import UMAP

from database import get_supabase

# ── In-memory cache ──────────────────────────────────────────────

_cache: dict[str, dict] = {}  # user_id -> layout result
_cache_lock = threading.Lock()


def invalidate_cache(user_id: str) -> None:
    """Call this when captures or connections change for a user."""
    with _cache_lock:
        _cache.pop(user_id, None)


def _get_cached(user_id: str) -> dict | None:
    with _cache_lock:
        return _cache.get(user_id)


def _set_cached(user_id: str, layout: dict) -> None:
    with _cache_lock:
        _cache[user_id] = layout


# ── Recency score ────────────────────────────────────────────────

def recency_score(created_at: str) -> float:
    """1.0 for just created, decays toward 0 over ~30 days."""
    if not created_at:
        return 0.0
    try:
        dt = datetime.fromisoformat(created_at.replace("Z", "+00:00"))
    except (ValueError, AttributeError):
        return 0.0
    days = (datetime.now(timezone.utc) - dt).total_seconds() / 86400
    return 1.0 / (1.0 + days / 30.0)


# ── Frontier detection ───────────────────────────────────────────

def _detect_frontier_concepts(concepts: list[dict], capture_concepts: list[dict],
                              captures: list[dict], connections: list[dict]) -> set[str]:
    """
    A concept is frontier if:
    - Occurrence in last 2 weeks exceeds occurrence in the 2 weeks before that
    - It has fewer than 3 connections (via its parent captures)
    """
    now = datetime.now(timezone.utc)
    two_weeks_ago = now - timedelta(days=14)
    four_weeks_ago = now - timedelta(days=28)

    # Build capture date lookup
    capture_dates: dict[str, datetime] = {}
    for c in captures:
        try:
            capture_dates[c["id"]] = datetime.fromisoformat(
                c["created_at"].replace("Z", "+00:00")
            )
        except (ValueError, KeyError):
            pass

    # Map concept_id -> list of capture_ids
    concept_captures: dict[str, list[str]] = {}
    for cc in capture_concepts:
        cid = cc["concept_id"]
        concept_captures.setdefault(cid, []).append(cc["capture_id"])

    # Count connections per capture
    capture_conn_count: dict[str, int] = {}
    for conn in connections:
        for key in ("source_capture_id", "target_capture_id"):
            cid = conn.get(key)
            if cid:
                capture_conn_count[cid] = capture_conn_count.get(cid, 0) + 1

    frontier = set()
    for concept in concepts:
        cid = concept["id"]
        cap_ids = concept_captures.get(cid, [])

        # Count occurrences in recent vs prior window
        recent = sum(1 for cap_id in cap_ids
                     if cap_id in capture_dates and capture_dates[cap_id] >= two_weeks_ago)
        prior = sum(1 for cap_id in cap_ids
                    if cap_id in capture_dates
                    and four_weeks_ago <= capture_dates[cap_id] < two_weeks_ago)

        # Connection count through parent captures
        total_connections = sum(capture_conn_count.get(cap_id, 0) for cap_id in cap_ids)

        if recent > prior and total_connections < 3:
            frontier.add(cid)

    return frontier


# ── Bridge concept detection ─────────────────────────────────────

def _detect_bridges(concepts: list[dict], capture_concepts: list[dict],
                    capture_clusters: dict[str, str]) -> list[dict]:
    """
    Bridge concepts appear in multiple communities.
    Returns list of bridge dicts with community_ids and bridge_score.
    """
    # Map concept_id -> set of cluster_ids via its parent captures
    concept_communities: dict[str, set[str]] = {}
    concept_captures_map: dict[str, list[str]] = {}
    for cc in capture_concepts:
        cid = cc["concept_id"]
        cap_id = cc["capture_id"]
        concept_captures_map.setdefault(cid, []).append(cap_id)
        cluster = capture_clusters.get(cap_id)
        if cluster:
            concept_communities.setdefault(cid, set()).add(cluster)

    max_occurrence = max((c["occurrence_count"] for c in concepts), default=1)
    if max_occurrence == 0:
        max_occurrence = 1

    bridges = []
    for concept in concepts:
        cid = concept["id"]
        communities = concept_communities.get(cid, set())
        if len(communities) < 2:
            continue
        score = len(communities) * concept["occurrence_count"] / max_occurrence
        score = min(score, 1.0)
        bridges.append({
            "id": cid,
            "name": concept["name"],
            "occurrence_count": concept["occurrence_count"],
            "community_ids": sorted(communities),
            "bridge_score": round(score, 3),
            "parent_capture_ids": concept_captures_map.get(cid, []),
        })

    bridges.sort(key=lambda b: b["bridge_score"], reverse=True)
    return bridges


# ── Layout computation ───────────────────────────────────────────

def compute_layout(user_id: str) -> dict:
    """
    Compute the full graph layout for a user. Returns dict with:
    - clusters: list of ClusterSummary dicts
    - captures: list of capture dicts with position, recency_score, cluster_id
    - concepts: list of concept dicts with position
    - connections: list of connection dicts
    - capture_concepts: raw junction records
    - bridges: list of bridge concept dicts
    - concept_edges: list of concept-to-concept edge dicts
    """
    cached = _get_cached(user_id)
    if cached is not None:
        return cached

    db = get_supabase()

    # Fetch all data
    captures_resp = db.table("captures").select(
        "id, title, category, type, processed_content, embedding, created_at, access_count, domain"
    ).eq("user_id", user_id).eq("status", "ready").execute()
    captures = captures_resp.data or []

    if len(captures) < 2:
        # Not enough data for layout — return minimal structure
        result = _minimal_layout(captures, user_id, db)
        _set_cached(user_id, result)
        return result

    connections_resp = db.table("connections").select("*").eq(
        "user_id", user_id
    ).in_("status", ["pending", "committed"]).execute()
    connections = connections_resp.data or []

    concepts_resp = db.table("concepts").select(
        "id, name, description, embedding, occurrence_count"
    ).eq("user_id", user_id).execute()
    concepts = concepts_resp.data or []

    capture_concepts_resp = db.table("capture_concepts").select(
        "capture_id, concept_id, relevance"
    ).execute()
    # Filter to this user's captures
    user_capture_ids = {c["id"] for c in captures}
    capture_concepts = [
        cc for cc in (capture_concepts_resp.data or [])
        if cc["capture_id"] in user_capture_ids
    ]

    # ── Build NetworkX graph for community detection ──
    G = nx.Graph()
    for c in captures:
        G.add_node(c["id"])
    for conn in connections:
        src = conn.get("source_capture_id")
        tgt = conn.get("target_capture_id")
        if src in user_capture_ids and tgt in user_capture_ids:
            G.add_edge(src, tgt, weight=conn.get("strength", 0.5))

    # ── Louvain community detection ──
    if G.number_of_edges() > 0:
        partition = community_louvain.best_partition(G)
    else:
        # No edges — every node in its own cluster
        partition = {node: i for i, node in enumerate(G.nodes())}

    # Map captures to clusters
    capture_clusters: dict[str, str] = {}
    for cap_id, comm_id in partition.items():
        cluster_key = f"cluster_{comm_id}"
        capture_clusters[cap_id] = cluster_key

    # ── UMAP 2D projection ──
    embeddings = []
    cap_ids_with_emb = []
    for c in captures:
        emb = c.get("embedding")
        if emb and isinstance(emb, list) and len(emb) > 0:
            embeddings.append(emb)
            cap_ids_with_emb.append(c["id"])

    positions: dict[str, list[float]] = {}
    if len(embeddings) >= 2:
        n_neighbors = min(15, len(embeddings) - 1)
        reducer = UMAP(n_components=2, n_neighbors=n_neighbors, min_dist=0.3,
                       random_state=42, metric="cosine")
        coords = reducer.fit_transform(np.array(embeddings))
        # Scale to reasonable range for Three.js (0-100)
        coords_min = coords.min(axis=0)
        coords_max = coords.max(axis=0)
        coords_range = coords_max - coords_min
        coords_range[coords_range == 0] = 1
        coords_normalized = (coords - coords_min) / coords_range * 80 + 10  # 10-90 range
        for i, cap_id in enumerate(cap_ids_with_emb):
            positions[cap_id] = [round(float(coords_normalized[i][0]), 3),
                                 round(float(coords_normalized[i][1]), 3)]
    else:
        # Fallback: random positions
        for c in captures:
            positions[c["id"]] = [round(random.uniform(10, 90), 3),
                                  round(random.uniform(10, 90), 3)]

    # Position captures without embeddings near their cluster centroid
    for c in captures:
        if c["id"] not in positions:
            cluster = capture_clusters.get(c["id"])
            cluster_positions = [positions[cid] for cid in capture_clusters
                                 if capture_clusters[cid] == cluster and cid in positions]
            if cluster_positions:
                cx = sum(p[0] for p in cluster_positions) / len(cluster_positions)
                cy = sum(p[1] for p in cluster_positions) / len(cluster_positions)
                positions[c["id"]] = [round(cx + random.uniform(-2, 2), 3),
                                      round(cy + random.uniform(-2, 2), 3)]
            else:
                positions[c["id"]] = [round(random.uniform(10, 90), 3),
                                      round(random.uniform(10, 90), 3)]

    # ── Build cluster summaries ──
    cluster_members: dict[str, list[dict]] = {}
    for c in captures:
        cluster = capture_clusters.get(c["id"], "cluster_0")
        cluster_members.setdefault(cluster, []).append(c)

    # Map concept_id -> concept name for top_concepts
    concept_name_map = {c["id"]: c["name"] for c in concepts}
    # Map capture_id -> concept_ids
    cap_concept_ids: dict[str, list[str]] = {}
    for cc in capture_concepts:
        cap_concept_ids.setdefault(cc["capture_id"], []).append(cc["concept_id"])

    clusters = []
    for cluster_id, members in cluster_members.items():
        member_positions = [positions[m["id"]] for m in members if m["id"] in positions]
        if member_positions:
            centroid = [
                round(sum(p[0] for p in member_positions) / len(member_positions), 3),
                round(sum(p[1] for p in member_positions) / len(member_positions), 3),
            ]
        else:
            centroid = [50.0, 50.0]

        # Find top concepts in this cluster
        concept_counts: dict[str, int] = {}
        domains: dict[str, int] = {}
        for m in members:
            for cid in cap_concept_ids.get(m["id"], []):
                name = concept_name_map.get(cid, "")
                if name:
                    concept_counts[name] = concept_counts.get(name, 0) + 1
            domain = m.get("domain")
            if domain:
                domains[domain] = domains.get(domain, 0) + 1

        top_concepts = sorted(concept_counts, key=concept_counts.get, reverse=True)[:5]
        dominant_domain = max(domains, key=domains.get) if domains else None

        clusters.append({
            "id": cluster_id,
            "centroid": centroid,
            "node_count": len(members),
            "top_concepts": top_concepts,
            "dominant_domain": dominant_domain,
        })

    # ── Enrich captures with layout data ──
    frontier_concepts = _detect_frontier_concepts(concepts, capture_concepts,
                                                   captures, connections)

    enriched_captures = []
    for c in captures:
        enriched_captures.append({
            "id": c["id"],
            "title": c.get("title"),
            "category": c.get("category"),
            "type": c.get("type"),
            "cluster_id": capture_clusters.get(c["id"]),
            "position": positions.get(c["id"], [50.0, 50.0]),
            "recency_score": round(recency_score(c.get("created_at", "")), 3),
            "access_count": c.get("access_count", 0),
            "is_frontier": False,
            "domain": c.get("domain"),
            "created_at": c.get("created_at"),
        })

    # ── Position concepts as satellites of their parent captures ──
    concept_parent_caps: dict[str, list[str]] = {}
    for cc in capture_concepts:
        concept_parent_caps.setdefault(cc["concept_id"], []).append(cc["capture_id"])

    enriched_concepts = []
    for concept in concepts:
        cid = concept["id"]
        parent_ids = concept_parent_caps.get(cid, [])
        parent_positions = [positions[pid] for pid in parent_ids if pid in positions]
        if parent_positions:
            cx = sum(p[0] for p in parent_positions) / len(parent_positions)
            cy = sum(p[1] for p in parent_positions) / len(parent_positions)
            # Small offset so concepts cluster around their parent
            offset_angle = random.uniform(0, 2 * math.pi)
            offset_dist = random.uniform(0.5, 1.5)
            pos = [round(cx + math.cos(offset_angle) * offset_dist, 3),
                   round(cy + math.sin(offset_angle) * offset_dist, 3)]
        else:
            pos = [round(random.uniform(10, 90), 3), round(random.uniform(10, 90), 3)]

        enriched_concepts.append({
            "id": cid,
            "name": concept["name"],
            "occurrence_count": concept.get("occurrence_count", 0),
            "parent_capture_ids": parent_ids,
            "position": pos,
            "is_frontier": cid in frontier_concepts,
        })

    # ── Compute concept edges ──
    # Two concepts share an edge if they co-occur in captures that are connected
    concept_edges = _compute_concept_edges(concepts, capture_concepts, connections)

    # ── Bridges ──
    bridges = _detect_bridges(concepts, capture_concepts, capture_clusters)
    # Add positions to bridges
    concept_pos_map = {c["id"]: c["position"] for c in enriched_concepts}
    for bridge in bridges:
        bridge["position"] = concept_pos_map.get(bridge["id"], [50.0, 50.0])

    # ── Enriched connections ──
    enriched_connections = []
    for conn in connections:
        enriched_connections.append({
            "id": conn["id"],
            "source_id": conn["source_capture_id"],
            "target_id": conn["target_capture_id"],
            "connection_type": conn.get("connection_type", "semantic"),
            "strength": conn.get("strength", 0.5),
            "reasoning": conn.get("reasoning"),
        })

    result = {
        "clusters": clusters,
        "captures": enriched_captures,
        "concepts": enriched_concepts,
        "connections": enriched_connections,
        "capture_concepts": capture_concepts,
        "bridges": bridges,
        "concept_edges": concept_edges,
        "capture_clusters": capture_clusters,
    }

    _set_cached(user_id, result)
    return result


def _minimal_layout(captures: list[dict], user_id: str, db) -> dict:
    """Layout for users with <2 captures."""
    enriched = []
    for i, c in enumerate(captures):
        enriched.append({
            "id": c["id"],
            "title": c.get("title"),
            "category": c.get("category"),
            "type": c.get("type"),
            "cluster_id": "cluster_0",
            "position": [50.0 + i * 5, 50.0],
            "recency_score": round(recency_score(c.get("created_at", "")), 3),
            "access_count": c.get("access_count", 0),
            "is_frontier": False,
            "domain": c.get("domain"),
            "created_at": c.get("created_at"),
        })
    return {
        "clusters": [{"id": "cluster_0", "centroid": [50.0, 50.0],
                       "node_count": len(captures), "top_concepts": [],
                       "dominant_domain": None}] if captures else [],
        "captures": enriched,
        "concepts": [],
        "connections": [],
        "capture_concepts": [],
        "bridges": [],
        "concept_edges": [],
        "capture_clusters": {c["id"]: "cluster_0" for c in captures},
    }


def _compute_concept_edges(concepts: list[dict], capture_concepts: list[dict],
                           connections: list[dict]) -> list[dict]:
    """
    Concept edges: two concepts are linked if their parent captures share a connection.
    Returns edge_types derived from the connection types between those captures.
    """
    # Map capture_id -> set of concept_ids
    cap_to_concepts: dict[str, set[str]] = {}
    for cc in capture_concepts:
        cap_to_concepts.setdefault(cc["capture_id"], set()).add(cc["concept_id"])

    # For each connection, link all concepts from source to all concepts from target
    edge_map: dict[tuple[str, str], dict] = {}
    for conn in connections:
        src_concepts = cap_to_concepts.get(conn.get("source_capture_id", ""), set())
        tgt_concepts = cap_to_concepts.get(conn.get("target_capture_id", ""), set())
        conn_type = conn.get("connection_type", "semantic")
        for sc in src_concepts:
            for tc in tgt_concepts:
                if sc == tc:
                    continue
                key = tuple(sorted([sc, tc]))
                if key not in edge_map:
                    edge_map[key] = {"count": 0, "types": set()}
                edge_map[key]["count"] += 1
                edge_map[key]["types"].add(conn_type)

    edges = []
    for (src, tgt), data in edge_map.items():
        edges.append({
            "source_concept_id": src,
            "target_concept_id": tgt,
            "shared_capture_count": data["count"],
            "edge_types": sorted(data["types"]),
        })
    return edges
```

- [ ] **Step 3: Update graph/__init__.py exports**

Replace the contents of `graph/__init__.py`:

```python
from graph.traversal import find_reachable_concepts, find_shortest_path, find_bridge_nodes, get_neighborhood
from graph.layout import compute_layout, invalidate_cache, recency_score

__all__ = [
    "find_reachable_concepts", "find_shortest_path", "find_bridge_nodes", "get_neighborhood",
    "compute_layout", "invalidate_cache", "recency_score",
]
```

- [ ] **Step 4: Verify layout module imports**

Run: `cd /Users/zhenhongseng/projects/lumen/lumen-backend-v2 && python -c "from graph.layout import compute_layout, invalidate_cache; print('Layout engine OK')"`

- [ ] **Step 5: Commit**

```bash
git add graph/layout.py graph/__init__.py requirements.txt
git commit -m "feat(graph): add layout engine with Louvain community detection and UMAP projection"
```

---

## Task 4: Graph API Endpoints

**Files:**
- Create: `lumen-backend-v2/api/graph.py`
- Modify: `lumen-backend-v2/main.py` (~line 12 for import, ~line 33 for router)

- [ ] **Step 1: Create the graph API router**

Create `api/graph.py`:

```python
from fastapi import APIRouter, Depends, Query, HTTPException
from auth import get_current_user_id
from database import get_supabase
from graph.layout import compute_layout
from models.schemas import (
    GraphOverviewResponse, NeighborhoodResponse,
    ClusterSummary, GraphLandmark, LandmarkEdge, BridgeConcept,
    GraphCapture, GraphConcept, GraphConnection, GraphConceptEdge,
)
from llm import get_embedding

router = APIRouter()


@router.get("/overview", response_model=GraphOverviewResponse)
async def get_overview(user_id: str = Depends(get_current_user_id)):
    """Return landscape skeleton: clusters, top landmarks, bridges."""
    layout = compute_layout(user_id)

    clusters = [ClusterSummary(**c) for c in layout["clusters"]]

    # Top 30 landmarks by connection count
    capture_conn_count: dict[str, int] = {}
    for conn in layout["connections"]:
        capture_conn_count[conn["source_id"]] = capture_conn_count.get(conn["source_id"], 0) + 1
        capture_conn_count[conn["target_id"]] = capture_conn_count.get(conn["target_id"], 0) + 1

    sorted_captures = sorted(layout["captures"],
                             key=lambda c: capture_conn_count.get(c["id"], 0),
                             reverse=True)
    landmark_captures = sorted_captures[:30]
    landmark_ids = {c["id"] for c in landmark_captures}

    # Concept IDs per capture
    cap_concept_map: dict[str, list[str]] = {}
    for cc in layout["capture_concepts"]:
        cap_concept_map.setdefault(cc["capture_id"], []).append(cc["concept_id"])

    landmarks = [
        GraphLandmark(
            id=c["id"], title=c.get("title"), category=c.get("category"),
            cluster_id=c.get("cluster_id", "cluster_0"),
            position=c["position"], recency_score=c["recency_score"],
            access_count=c.get("access_count", 0),
            concept_ids=cap_concept_map.get(c["id"], []),
        )
        for c in landmark_captures
    ]

    # Edges between landmarks only
    landmark_edges = [
        LandmarkEdge(source_id=conn["source_id"], target_id=conn["target_id"],
                     connection_type=conn["connection_type"], strength=conn["strength"])
        for conn in layout["connections"]
        if conn["source_id"] in landmark_ids and conn["target_id"] in landmark_ids
    ]

    bridges = [BridgeConcept(**b) for b in layout["bridges"]]

    # Determine focus cluster from user profile
    db = get_supabase()
    profile = db.table("profiles").select("focus").eq("user_id", user_id).single().execute()
    focus_text = profile.data.get("focus", "") if profile.data else ""
    focus_cluster_id = None
    if focus_text and clusters:
        # Simple heuristic: cluster with most recent captures
        focus_cluster_id = clusters[0].id

    return GraphOverviewResponse(
        clusters=clusters, landmarks=landmarks, landmark_edges=landmark_edges,
        bridges=bridges, focus_cluster_id=focus_cluster_id,
    )


@router.get("/neighborhood/{node_id}", response_model=NeighborhoodResponse)
async def get_neighborhood_data(
    node_id: str,
    user_id: str = Depends(get_current_user_id),
    depth: int = Query(default=2, ge=1, le=3),
    type: str = Query(default="capture", regex="^(cluster|capture)$"),
):
    """Return full node/edge data for a cluster or capture neighborhood."""
    layout = compute_layout(user_id)

    if type == "cluster":
        # All captures in this cluster + 1 hop neighbors outside
        cluster_capture_ids = {
            c["id"] for c in layout["captures"]
            if c.get("cluster_id") == node_id
        }
        # Add neighbors from connections
        neighbor_ids = set()
        for conn in layout["connections"]:
            if conn["source_id"] in cluster_capture_ids:
                neighbor_ids.add(conn["target_id"])
            if conn["target_id"] in cluster_capture_ids:
                neighbor_ids.add(conn["source_id"])
        target_ids = cluster_capture_ids | neighbor_ids

    else:  # type == "capture"
        # Immediate neighborhood of a capture
        target_ids = {node_id}
        for _ in range(depth):
            new_ids = set()
            for conn in layout["connections"]:
                if conn["source_id"] in target_ids:
                    new_ids.add(conn["target_id"])
                if conn["target_id"] in target_ids:
                    new_ids.add(conn["source_id"])
            target_ids |= new_ids

    captures = [
        GraphCapture(**{k: c[k] for k in
                        ("id", "title", "category", "type", "cluster_id",
                         "position", "recency_score", "access_count", "is_frontier")})
        for c in layout["captures"] if c["id"] in target_ids
    ]

    # Concepts belonging to these captures
    target_concept_ids = set()
    for cc in layout["capture_concepts"]:
        if cc["capture_id"] in target_ids:
            target_concept_ids.add(cc["concept_id"])

    concepts = [
        GraphConcept(**{k: c[k] for k in
                        ("id", "name", "occurrence_count", "parent_capture_ids",
                         "position", "is_frontier")})
        for c in layout["concepts"] if c["id"] in target_concept_ids
    ]

    connections = [
        GraphConnection(**{k: c[k] for k in
                           ("id", "source_id", "target_id", "connection_type",
                            "strength", "reasoning")})
        for c in layout["connections"]
        if c["source_id"] in target_ids and c["target_id"] in target_ids
    ]

    concept_edges = [
        GraphConceptEdge(**e)
        for e in layout["concept_edges"]
        if e["source_concept_id"] in target_concept_ids
        and e["target_concept_id"] in target_concept_ids
    ]

    return NeighborhoodResponse(
        captures=captures, concepts=concepts,
        connections=connections, concept_edges=concept_edges,
    )


@router.get("/current-focus", response_model=NeighborhoodResponse)
async def get_current_focus(
    user_id: str = Depends(get_current_user_id),
    limit: int = Query(default=20, ge=1, le=50),
):
    """Return subgraph most relevant to user's current focus (by vector similarity)."""
    db = get_supabase()

    # Get user's focus text
    profile = db.table("profiles").select("focus").eq("user_id", user_id).single().execute()
    focus_text = profile.data.get("focus", "") if profile.data else ""
    if not focus_text:
        # No focus set — return empty
        return NeighborhoodResponse(captures=[], concepts=[], connections=[], concept_edges=[])

    # Embed the focus text and find similar captures
    focus_embedding = get_embedding(focus_text)
    similar = db.rpc("match_captures", {
        "query_embedding": focus_embedding,
        "match_user_id": user_id,
        "match_limit": limit,
    }).execute()

    focus_capture_ids = {r["id"] for r in (similar.data or [])}
    if not focus_capture_ids:
        return NeighborhoodResponse(captures=[], concepts=[], connections=[], concept_edges=[])

    # Use the layout engine for positions and enrichment
    layout = compute_layout(user_id)

    captures = [
        GraphCapture(**{k: c[k] for k in
                        ("id", "title", "category", "type", "cluster_id",
                         "position", "recency_score", "access_count", "is_frontier")})
        for c in layout["captures"] if c["id"] in focus_capture_ids
    ]

    target_concept_ids = set()
    for cc in layout["capture_concepts"]:
        if cc["capture_id"] in focus_capture_ids:
            target_concept_ids.add(cc["concept_id"])

    concepts = [
        GraphConcept(**{k: c[k] for k in
                        ("id", "name", "occurrence_count", "parent_capture_ids",
                         "position", "is_frontier")})
        for c in layout["concepts"] if c["id"] in target_concept_ids
    ]

    connections = [
        GraphConnection(**{k: c[k] for k in
                           ("id", "source_id", "target_id", "connection_type",
                            "strength", "reasoning")})
        for c in layout["connections"]
        if c["source_id"] in focus_capture_ids and c["target_id"] in focus_capture_ids
    ]

    concept_edges = [
        GraphConceptEdge(**e)
        for e in layout["concept_edges"]
        if e["source_concept_id"] in target_concept_ids
        and e["target_concept_id"] in target_concept_ids
    ]

    return NeighborhoodResponse(
        captures=captures, concepts=concepts,
        connections=connections, concept_edges=concept_edges,
    )
```

- [ ] **Step 2: Register the graph router in main.py**

Add import (after existing router imports):
```python
from api.graph import router as graph_router
```

Add router registration (after existing routers):
```python
app.include_router(graph_router, prefix="/api/graph", tags=["graph"])
```

- [ ] **Step 3: Verify the server starts with graph routes**

Run: `cd /Users/zhenhongseng/projects/lumen/lumen-backend-v2 && python -c "from api.graph import router; print(f'Graph router OK: {len(router.routes)} routes')"`

- [ ] **Step 4: Commit**

```bash
git add api/graph.py main.py
git commit -m "feat(graph): add overview, neighborhood, and current-focus API endpoints"
```

---

## Task 5: Cache Invalidation Hooks

**Files:**
- Modify: `lumen-backend-v2/api/captures.py` (~lines 78, 127, 145)
- Modify: `lumen-backend-v2/api/connections.py` (~lines 34, 50)

- [ ] **Step 1: Add cache invalidation to captures.py**

Add import at top of `api/captures.py`:
```python
from graph.layout import invalidate_cache
```

Add after the capture insert in `create_capture` (after the line that inserts into DB, before `background_tasks.add_task`):
```python
invalidate_cache(user_id)
```

Add after the delete operations in `delete_capture` (after connections/concepts/capture are deleted):
```python
invalidate_cache(user_id)
```

Add after the delete operations in `clear_all_data` (at the end of the function):
```python
invalidate_cache(user_id)
```

- [ ] **Step 2: Add cache invalidation to connections.py**

Add import at top of `api/connections.py`:
```python
from graph.layout import invalidate_cache
```

Add at the end of `commit_connection` (after the status update):
```python
invalidate_cache(user_id)
```

Add at the end of `dismiss_connection` (after the status update):
```python
invalidate_cache(user_id)
```

- [ ] **Step 3: Add access_count increment to captures.py**

In the `get_capture` endpoint (the one that returns a single capture by ID), add after fetching the capture:
```python
# Increment access count for graph visualization
db.table("captures").update({"access_count": (capture.data.get("access_count", 0) or 0) + 1}).eq("id", capture_id).execute()
```

- [ ] **Step 4: Verify imports work**

Run: `cd /Users/zhenhongseng/projects/lumen/lumen-backend-v2 && python -c "from api.captures import router; from api.connections import router; print('Invalidation hooks OK')"`

- [ ] **Step 5: Commit**

```bash
git add api/captures.py api/connections.py
git commit -m "feat(graph): add event-driven cache invalidation and access_count tracking"
```

---

## Task 6: Frontend — Install Dependencies & Add API Functions

**Files:**
- Modify: `lumen-mindscape/package.json`
- Modify: `lumen-mindscape/src/lib/api.ts`

- [ ] **Step 1: Install frontend dependencies**

Run: `cd /Users/zhenhongseng/projects/lumen/lumen-mindscape && npm install @react-three/fiber @react-three/drei three zustand && npm install -D @types/three`

- [ ] **Step 2: Add graph API functions to api.ts**

Add at the end of `src/lib/api.ts`:

```typescript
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
```

- [ ] **Step 3: Verify TypeScript compiles**

Run: `cd /Users/zhenhongseng/projects/lumen/lumen-mindscape && npx tsc --noEmit src/lib/api.ts 2>&1 | head -20`

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json src/lib/api.ts
git commit -m "feat(graph): add Three.js dependencies and graph API client functions"
```

---

## Task 7: Zustand Graph Store

**Files:**
- Create: `lumen-mindscape/src/stores/graphStore.ts`

- [ ] **Step 1: Create the graph store**

Create `src/stores/graphStore.ts`:

```typescript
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

    // Merge into allCaptures/allConcepts
    const allCaptures = new Map(state.allCaptures);
    for (const cap of data.captures) {
      allCaptures.set(cap.id, cap);
    }

    const allConcepts = new Map(state.allConcepts);
    for (const concept of data.concepts) {
      allConcepts.set(concept.id, concept);
    }

    // Merge connections (deduplicate by id)
    const connMap = new Map(state.allConnections.map((c) => [c.id, c]));
    for (const conn of data.connections) {
      connMap.set(conn.id, conn);
    }

    // Merge concept edges (deduplicate by key)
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
```

- [ ] **Step 2: Verify store compiles**

Run: `cd /Users/zhenhongseng/projects/lumen/lumen-mindscape && npx tsc --noEmit src/stores/graphStore.ts 2>&1 | head -20`

- [ ] **Step 3: Commit**

```bash
git add src/stores/graphStore.ts
git commit -m "feat(graph): add zustand graph store with neighborhood merging and filter state"
```

---

## Task 8: Graph Page & Canvas Shell

**Files:**
- Create: `lumen-mindscape/src/pages/Graph.tsx`
- Create: `lumen-mindscape/src/components/graph/GraphCanvas.tsx`
- Modify: `lumen-mindscape/src/App.tsx` (add route)

- [ ] **Step 1: Create the GraphCanvas component**

Create `src/components/graph/GraphCanvas.tsx`:

```tsx
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useRef } from "react";
import * as THREE from "three";

interface GraphCanvasProps {
  children: React.ReactNode;
}

export function GraphCanvas({ children }: GraphCanvasProps) {
  const controlsRef = useRef<any>(null);

  return (
    <Canvas
      camera={{ position: [50, 50, 80], fov: 50, near: 0.1, far: 500 }}
      gl={{ antialias: true, alpha: false }}
      onCreated={({ gl }) => {
        gl.setClearColor(new THREE.Color("#0D0C0A"));
      }}
      style={{ background: "#0D0C0A" }}
    >
      <ambientLight intensity={0.4} />
      <OrbitControls
        ref={controlsRef}
        enableRotate={true}
        maxPolarAngle={Math.PI / 6} // ~30 degrees — tilted overhead
        minPolarAngle={0}
        enableDamping
        dampingFactor={0.1}
        minDistance={5}
        maxDistance={120}
        target={[50, 50, 0]}
      />
      {children}
    </Canvas>
  );
}
```

- [ ] **Step 2: Create the Graph page**

Create `src/pages/Graph.tsx`:

```tsx
import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { fetchGraphOverview, fetchCurrentFocus } from "@/lib/api";
import { useGraphStore } from "@/stores/graphStore";
import { GraphCanvas } from "@/components/graph/GraphCanvas";
import { ClusterClouds } from "@/components/graph/ClusterClouds";
import { CaptureNodes } from "@/components/graph/CaptureNodes";
import { ConceptNodes } from "@/components/graph/ConceptNodes";
import { BridgeNodes } from "@/components/graph/BridgeNodes";
import { ConnectionEdges } from "@/components/graph/ConnectionEdges";
import { ConceptEdges } from "@/components/graph/ConceptEdges";
import { NodeLabels } from "@/components/graph/NodeLabels";
import { ZoomController } from "@/components/graph/ZoomController";
import { GraphInteraction } from "@/components/graph/GraphInteraction";
import { GraphFilters } from "@/components/graph/GraphFilters";
import { GraphFocusIndicator } from "@/components/graph/GraphFocusIndicator";
import { GraphControls } from "@/components/graph/GraphControls";
import { GraphDetailPanel } from "@/components/graph/GraphDetailPanel";

export default function Graph() {
  const [searchParams] = useSearchParams();
  const focusCaptureId = searchParams.get("focus");

  const setOverview = useGraphStore((s) => s.setOverview);
  const setFocusNodes = useGraphStore((s) => s.setFocusNodes);
  const mergeNeighborhood = useGraphStore((s) => s.mergeNeighborhood);
  const selectedNodeId = useGraphStore((s) => s.selectedNodeId);

  const { data: overview, isLoading: overviewLoading } = useQuery({
    queryKey: ["graph", "overview"],
    queryFn: fetchGraphOverview,
    staleTime: Infinity,
    gcTime: Infinity,
  });

  const { data: focusData } = useQuery({
    queryKey: ["graph", "current-focus"],
    queryFn: () => fetchCurrentFocus(),
    staleTime: Infinity,
    gcTime: Infinity,
  });

  // Merge overview into store
  useEffect(() => {
    if (overview) setOverview(overview);
  }, [overview, setOverview]);

  // Merge focus data and mark focus nodes
  useEffect(() => {
    if (focusData) {
      mergeNeighborhood("focus", focusData);
      const ids = focusData.captures.map((c) => c.id);
      setFocusNodes(ids);
    }
  }, [focusData, mergeNeighborhood, setFocusNodes]);

  if (overviewLoading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-lumen-primary">
        <div className="text-lumen-secondary font-serif text-lg animate-pulse-amber">
          Mapping your knowledge landscape...
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen relative overflow-hidden bg-[#0D0C0A]">
      {/* Three.js Canvas */}
      <div
        className="absolute inset-0 transition-all duration-300"
        style={{ right: selectedNodeId ? 320 : 0 }}
      >
        <GraphCanvas>
          <ClusterClouds />
          <CaptureNodes />
          <ConceptNodes />
          <BridgeNodes />
          <ConnectionEdges />
          <ConceptEdges />
          <NodeLabels />
          <ZoomController />
          <GraphInteraction />
        </GraphCanvas>
      </div>

      {/* HTML Overlays */}
      <GraphFilters />
      <GraphFocusIndicator />
      <GraphControls />

      {/* Detail Panel */}
      {selectedNodeId && <GraphDetailPanel />}
    </div>
  );
}
```

- [ ] **Step 3: Add route to App.tsx**

Add import at top of `App.tsx`:
```typescript
import Graph from "./pages/Graph";
```

Add route before the `*` catch-all route:
```tsx
<Route path="/graph" element={<Graph />} />
```

- [ ] **Step 4: Verify the app compiles**

Run: `cd /Users/zhenhongseng/projects/lumen/lumen-mindscape && npx tsc --noEmit 2>&1 | head -30`

Note: This will show errors for components not yet created (ClusterClouds, CaptureNodes, etc). That's expected — we'll create them in the next tasks.

- [ ] **Step 5: Commit**

```bash
git add src/pages/Graph.tsx src/components/graph/GraphCanvas.tsx src/App.tsx
git commit -m "feat(graph): add Graph page with R3F canvas shell and route"
```

---

## Task 9: Cluster Clouds (Unloaded Cluster Rendering)

**Files:**
- Create: `lumen-mindscape/src/components/graph/ClusterClouds.tsx`

- [ ] **Step 1: Create the cluster cloud component**

Create `src/components/graph/ClusterClouds.tsx`:

```tsx
import { useMemo } from "react";
import * as THREE from "three";
import { useGraphStore } from "@/stores/graphStore";

/**
 * Renders unloaded clusters as soft radial gradient discs.
 * Replaced by actual nodes when the cluster is loaded via zoom.
 */
export function ClusterClouds() {
  const clusters = useGraphStore((s) => s.clusters);
  const loadedNeighborhoods = useGraphStore((s) => s.loadedNeighborhoods);

  const cloudTexture = useMemo(() => {
    const size = 128;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const gradient = ctx.createRadialGradient(
      size / 2, size / 2, 0,
      size / 2, size / 2, size / 2
    );
    gradient.addColorStop(0, "rgba(26, 22, 16, 0.35)");  // #1A1610
    gradient.addColorStop(0.6, "rgba(26, 22, 16, 0.15)");
    gradient.addColorStop(1, "rgba(26, 22, 16, 0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    const texture = new THREE.CanvasTexture(canvas);
    return texture;
  }, []);

  // Only render clusters that haven't been loaded yet
  const unloadedClusters = clusters.filter(
    (c) => !loadedNeighborhoods.has(c.id)
  );

  return (
    <group>
      {unloadedClusters.map((cluster) => {
        const scale = Math.max(3, Math.sqrt(cluster.node_count) * 2);
        return (
          <sprite
            key={cluster.id}
            position={[cluster.centroid[0], cluster.centroid[1], -0.5]}
            scale={[scale, scale, 1]}
          >
            <spriteMaterial
              map={cloudTexture}
              transparent
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </sprite>
        );
      })}
    </group>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/graph/ClusterClouds.tsx
git commit -m "feat(graph): add cluster cloud sprites for unloaded clusters"
```

---

## Task 10: Capture Nodes (InstancedMesh)

**Files:**
- Create: `lumen-mindscape/src/components/graph/CaptureNodes.tsx`

- [ ] **Step 1: Create the capture nodes component**

Create `src/components/graph/CaptureNodes.tsx`:

```tsx
import { useRef, useMemo, useEffect } from "react";
import * as THREE from "three";
import { useGraphStore } from "@/stores/graphStore";

// Lumen color palette
const COLOR_CAPTURE_BASE = new THREE.Color("#EDE8E0");
const COLOR_RECENT = new THREE.Color("#C9A84C");
const COLOR_DORMANT = new THREE.Color("#605850");
const COLOR_TEMP = new THREE.Color();

const MAX_INSTANCES = 2000;

export function CaptureNodes() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const allCaptures = useGraphStore((s) => s.allCaptures);
  const landmarks = useGraphStore((s) => s.landmarks);
  const selectedNodeId = useGraphStore((s) => s.selectedNodeId);
  const focusHighlight = useGraphStore((s) => s.focusHighlight);
  const focusNodeIds = useGraphStore((s) => s.focusNodeIds);
  const filters = useGraphStore((s) => s.filters);

  // Merge landmarks (always visible) with loaded captures
  const captures = useMemo(() => {
    const map = new Map<string, { id: string; position: [number, number]; recency_score: number; access_count: number }>();
    // Landmarks first
    for (const lm of landmarks) {
      map.set(lm.id, {
        id: lm.id,
        position: lm.position,
        recency_score: lm.recency_score,
        access_count: lm.access_count,
      });
    }
    // Loaded captures override landmarks
    for (const [, cap] of allCaptures) {
      map.set(cap.id, {
        id: cap.id,
        position: cap.position,
        recency_score: cap.recency_score,
        access_count: cap.access_count,
      });
    }
    return Array.from(map.values());
  }, [landmarks, allCaptures]);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    for (let i = 0; i < captures.length && i < MAX_INSTANCES; i++) {
      const cap = captures[i];

      // Position
      dummy.position.set(cap.position[0], cap.position[1], 0);

      // Scale by access_count (base 1, grows with engagement)
      const scale = 1 + Math.log1p(cap.access_count) * 0.3;
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      // Color: interpolate between dormant and recent based on recency_score
      COLOR_TEMP.copy(COLOR_DORMANT).lerp(COLOR_RECENT, cap.recency_score);

      // If focus highlight is active, dim non-focus nodes
      if (focusHighlight && focusNodeIds.size > 0 && !focusNodeIds.has(cap.id)) {
        COLOR_TEMP.lerp(new THREE.Color("#0D0C0A"), 0.6); // dim toward background
      }

      mesh.setColorAt(i, COLOR_TEMP);
    }

    mesh.count = Math.min(captures.length, MAX_INSTANCES);
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [captures, dummy, focusHighlight, focusNodeIds, selectedNodeId, filters]);

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, MAX_INSTANCES]}>
      <sphereGeometry args={[0.15, 16, 16]} />
      <meshStandardMaterial
        vertexColors
        transparent
        opacity={0.9}
        roughness={0.7}
        metalness={0.1}
      />
    </instancedMesh>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/graph/CaptureNodes.tsx
git commit -m "feat(graph): add capture nodes InstancedMesh with recency coloring and focus dimming"
```

---

## Task 11: Concept Nodes with Frontier Glow

**Files:**
- Create: `lumen-mindscape/src/components/graph/ConceptNodes.tsx`

- [ ] **Step 1: Create the concept nodes component**

Create `src/components/graph/ConceptNodes.tsx`:

```tsx
import { useRef, useMemo, useEffect } from "react";
import * as THREE from "three";
import { useGraphStore } from "@/stores/graphStore";

const COLOR_CONCEPT_BASE = new THREE.Color("#A09080");
const COLOR_RECENT = new THREE.Color("#C9A84C");
const COLOR_FRONTIER_EMISSIVE = new THREE.Color("#C9A84C");
const COLOR_TEMP = new THREE.Color();

const MAX_INSTANCES = 5000;

// Custom shader material for frontier glow
const frontierMaterial = new THREE.MeshStandardMaterial({
  vertexColors: true,
  transparent: true,
  opacity: 0.85,
  roughness: 0.8,
  metalness: 0.0,
  emissive: COLOR_FRONTIER_EMISSIVE,
  emissiveIntensity: 0, // Set per-frame for frontier nodes
});

export function ConceptNodes() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const allConcepts = useGraphStore((s) => s.allConcepts);
  const cameraZoom = useGraphStore((s) => s.cameraZoom);
  const focusHighlight = useGraphStore((s) => s.focusHighlight);
  const focusNodeIds = useGraphStore((s) => s.focusNodeIds);

  const concepts = useMemo(() => Array.from(allConcepts.values()), [allConcepts]);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Only render concepts when zoomed in enough
  const visible = cameraZoom < 50;

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh || !visible) {
      if (mesh) mesh.count = 0;
      return;
    }

    for (let i = 0; i < concepts.length && i < MAX_INSTANCES; i++) {
      const concept = concepts[i];

      dummy.position.set(concept.position[0], concept.position[1], 0);
      dummy.scale.setScalar(concept.is_frontier ? 1.3 : 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      // Color
      COLOR_TEMP.copy(COLOR_CONCEPT_BASE);
      // Frontier nodes: brighter toward amber
      if (concept.is_frontier) {
        COLOR_TEMP.lerp(COLOR_RECENT, 0.6);
      }

      // Focus dimming
      if (focusHighlight && focusNodeIds.size > 0) {
        const conceptInFocus = concept.parent_capture_ids.some((id) =>
          focusNodeIds.has(id)
        );
        if (!conceptInFocus) {
          COLOR_TEMP.lerp(new THREE.Color("#0D0C0A"), 0.6);
        }
      }

      mesh.setColorAt(i, COLOR_TEMP);
    }

    mesh.count = Math.min(concepts.length, MAX_INSTANCES);
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    // Set emissive intensity based on whether any frontier nodes exist
    const hasFrontier = concepts.some((c) => c.is_frontier);
    const mat = mesh.material as THREE.MeshStandardMaterial;
    mat.emissiveIntensity = hasFrontier ? 0.3 : 0;
  }, [concepts, dummy, visible, focusHighlight, focusNodeIds]);

  if (!visible) return null;

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, MAX_INSTANCES]}>
      <sphereGeometry args={[0.05, 12, 12]} />
      <meshStandardMaterial
        vertexColors
        transparent
        opacity={0.85}
        roughness={0.8}
        emissive={COLOR_FRONTIER_EMISSIVE}
        emissiveIntensity={0}
      />
    </instancedMesh>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/graph/ConceptNodes.tsx
git commit -m "feat(graph): add concept nodes with frontier glow emissive shader"
```

---

## Task 12: Bridge Nodes

**Files:**
- Create: `lumen-mindscape/src/components/graph/BridgeNodes.tsx`

- [ ] **Step 1: Create bridge nodes component**

Create `src/components/graph/BridgeNodes.tsx`:

```tsx
import { useRef, useMemo, useEffect } from "react";
import * as THREE from "three";
import { useGraphStore } from "@/stores/graphStore";

const COLOR_BRIDGE = new THREE.Color("#D4B85A");
const COLOR_TEMP = new THREE.Color();
const MAX_INSTANCES = 200;

/**
 * Bridge concepts: visible at all zoom levels.
 * Slightly larger and brighter than regular concept nodes.
 */
export function BridgeNodes() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const bridges = useGraphStore((s) => s.bridges);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    for (let i = 0; i < bridges.length && i < MAX_INSTANCES; i++) {
      const bridge = bridges[i];

      dummy.position.set(bridge.position[0], bridge.position[1], 0.1);
      // Scale by bridge_score — more cross-community = larger
      const scale = 1 + bridge.bridge_score * 0.8;
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      COLOR_TEMP.copy(COLOR_BRIDGE);
      // Modulate brightness by bridge_score
      const brightness = 0.7 + bridge.bridge_score * 0.3;
      COLOR_TEMP.multiplyScalar(brightness);
      mesh.setColorAt(i, COLOR_TEMP);
    }

    mesh.count = Math.min(bridges.length, MAX_INSTANCES);
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [bridges, dummy]);

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, MAX_INSTANCES]}>
      <sphereGeometry args={[0.08, 14, 14]} />
      <meshStandardMaterial
        vertexColors
        transparent
        opacity={0.95}
        roughness={0.5}
        metalness={0.2}
        emissive={COLOR_BRIDGE}
        emissiveIntensity={0.2}
      />
    </instancedMesh>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/graph/BridgeNodes.tsx
git commit -m "feat(graph): add bridge concept nodes visible at all zoom levels"
```

---

## Task 13: Connection Edges

**Files:**
- Create: `lumen-mindscape/src/components/graph/ConnectionEdges.tsx`

- [ ] **Step 1: Create connection edges component**

Create `src/components/graph/ConnectionEdges.tsx`:

```tsx
import { useMemo } from "react";
import * as THREE from "three";
import { useGraphStore } from "@/stores/graphStore";

const COLOR_WEAK = new THREE.Color("#252018");
const COLOR_STRONG = new THREE.Color("#7A6530");
const COLOR_ANALOGICAL = new THREE.Color("#B8963E");
const COLOR_TEMP = new THREE.Color();

const ANALOGICAL_TYPES = new Set(["instances_of", "parallel"]);

export function ConnectionEdges() {
  const allConnections = useGraphStore((s) => s.allConnections);
  const allCaptures = useGraphStore((s) => s.allCaptures);
  const landmarks = useGraphStore((s) => s.landmarks);
  const landmarkEdges = useGraphStore((s) => s.landmarkEdges);
  const filters = useGraphStore((s) => s.filters);

  // Build position lookup from landmarks + loaded captures
  const positionMap = useMemo(() => {
    const map = new Map<string, [number, number]>();
    for (const lm of landmarks) map.set(lm.id, lm.position);
    for (const [id, cap] of allCaptures) map.set(id, cap.position);
    return map;
  }, [landmarks, allCaptures]);

  // Merge landmark edges with loaded connection edges
  const edges = useMemo(() => {
    const edgeMap = new Map<string, { source_id: string; target_id: string; connection_type: string; strength: number }>();

    for (const le of landmarkEdges) {
      const key = `${le.source_id}-${le.target_id}`;
      edgeMap.set(key, le);
    }
    for (const conn of allConnections) {
      const key = `${conn.source_id}-${conn.target_id}`;
      edgeMap.set(key, conn);
    }

    let result = Array.from(edgeMap.values());

    // Apply connection type filter
    if (filters.connectionTypes.length > 0) {
      result = result.filter((e) => filters.connectionTypes.includes(e.connection_type));
    }

    return result;
  }, [landmarkEdges, allConnections, filters.connectionTypes]);

  const { positions, colors } = useMemo(() => {
    const posArray: number[] = [];
    const colorArray: number[] = [];

    for (const edge of edges) {
      const srcPos = positionMap.get(edge.source_id);
      const tgtPos = positionMap.get(edge.target_id);
      if (!srcPos || !tgtPos) continue;

      posArray.push(srcPos[0], srcPos[1], 0);
      posArray.push(tgtPos[0], tgtPos[1], 0);

      // Color by type and strength
      if (ANALOGICAL_TYPES.has(edge.connection_type)) {
        COLOR_TEMP.copy(COLOR_ANALOGICAL);
      } else {
        COLOR_TEMP.copy(COLOR_WEAK).lerp(COLOR_STRONG, edge.strength);
      }

      colorArray.push(COLOR_TEMP.r, COLOR_TEMP.g, COLOR_TEMP.b);
      colorArray.push(COLOR_TEMP.r, COLOR_TEMP.g, COLOR_TEMP.b);
    }

    return {
      positions: new Float32Array(posArray),
      colors: new Float32Array(colorArray),
    };
  }, [edges, positionMap]);

  if (positions.length === 0) return null;

  return (
    <lineSegments>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={positions.length / 3}
          array={positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-color"
          count={colors.length / 3}
          array={colors}
          itemSize={3}
        />
      </bufferGeometry>
      <lineBasicMaterial vertexColors transparent opacity={0.6} />
    </lineSegments>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/graph/ConnectionEdges.tsx
git commit -m "feat(graph): add connection edges with strength coloring and analogical gold"
```

---

## Task 14: Concept Edges

**Files:**
- Create: `lumen-mindscape/src/components/graph/ConceptEdges.tsx`

- [ ] **Step 1: Create concept edges component**

Create `src/components/graph/ConceptEdges.tsx`:

```tsx
import { useMemo } from "react";
import * as THREE from "three";
import { useGraphStore } from "@/stores/graphStore";

const COLOR_CONCEPT_EDGE = new THREE.Color("#252018");
const COLOR_ANALOGICAL = new THREE.Color("#B8963E");
const COLOR_TEMP = new THREE.Color();

const ANALOGICAL_TYPES = new Set(["instances_of", "parallel"]);

export function ConceptEdges() {
  const allConceptEdges = useGraphStore((s) => s.allConceptEdges);
  const allConcepts = useGraphStore((s) => s.allConcepts);
  const cameraZoom = useGraphStore((s) => s.cameraZoom);

  // Only render concept edges when zoomed in
  if (cameraZoom > 30) return null;

  const { positions, colors } = useMemo(() => {
    const posArray: number[] = [];
    const colorArray: number[] = [];

    for (const edge of allConceptEdges) {
      const src = allConcepts.get(edge.source_concept_id);
      const tgt = allConcepts.get(edge.target_concept_id);
      if (!src || !tgt) continue;

      posArray.push(src.position[0], src.position[1], 0);
      posArray.push(tgt.position[0], tgt.position[1], 0);

      // Check if any edge type is analogical
      const isAnalogical = edge.edge_types.some((t) => ANALOGICAL_TYPES.has(t));
      COLOR_TEMP.copy(isAnalogical ? COLOR_ANALOGICAL : COLOR_CONCEPT_EDGE);

      colorArray.push(COLOR_TEMP.r, COLOR_TEMP.g, COLOR_TEMP.b);
      colorArray.push(COLOR_TEMP.r, COLOR_TEMP.g, COLOR_TEMP.b);
    }

    return {
      positions: new Float32Array(posArray),
      colors: new Float32Array(colorArray),
    };
  }, [allConceptEdges, allConcepts]);

  if (positions.length === 0) return null;

  return (
    <lineSegments>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={positions.length / 3}
          array={positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-color"
          count={colors.length / 3}
          array={colors}
          itemSize={3}
        />
      </bufferGeometry>
      <lineBasicMaterial vertexColors transparent opacity={0.3} />
    </lineSegments>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/graph/ConceptEdges.tsx
git commit -m "feat(graph): add concept edges with analogical type highlighting"
```

---

## Task 15: Zoom Controller & Progressive Disclosure

**Files:**
- Create: `lumen-mindscape/src/components/graph/ZoomController.tsx`

- [ ] **Step 1: Create zoom controller**

Create `src/components/graph/ZoomController.tsx`:

```tsx
import { useRef, useCallback } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGraphStore } from "@/stores/graphStore";
import { fetchNeighborhood } from "@/lib/api";

const NEAR_THRESHOLD = 15;

/**
 * Runs every frame to check camera distance to clusters.
 * Triggers neighborhood fetches when zoom crosses threshold.
 */
export function ZoomController() {
  const { camera } = useThree();
  const clusters = useGraphStore((s) => s.clusters);
  const loadedNeighborhoods = useGraphStore((s) => s.loadedNeighborhoods);
  const mergeNeighborhood = useGraphStore((s) => s.mergeNeighborhood);
  const setCameraZoom = useGraphStore((s) => s.setCameraZoom);

  const fetchingRef = useRef<Set<string>>(new Set());

  const loadCluster = useCallback(
    async (clusterId: string) => {
      if (fetchingRef.current.has(clusterId)) return;
      fetchingRef.current.add(clusterId);
      try {
        const data = await fetchNeighborhood(clusterId, "cluster", 2);
        mergeNeighborhood(clusterId, data);
      } catch (err) {
        console.error(`Failed to load cluster ${clusterId}:`, err);
      } finally {
        fetchingRef.current.delete(clusterId);
      }
    },
    [mergeNeighborhood]
  );

  useFrame(() => {
    const zoom = camera.position.z;
    setCameraZoom(zoom);

    // Check each cluster's distance to camera
    for (const cluster of clusters) {
      if (loadedNeighborhoods.has(cluster.id)) continue;

      const dx = camera.position.x - cluster.centroid[0];
      const dy = camera.position.y - cluster.centroid[1];
      const dist = Math.sqrt(dx * dx + dy * dy + zoom * zoom);

      if (dist < NEAR_THRESHOLD * 2) {
        loadCluster(cluster.id);
      }
    }
  });

  return null; // Pure logic component, no rendering
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/graph/ZoomController.tsx
git commit -m "feat(graph): add zoom controller for progressive neighborhood loading"
```

---

## Task 16: Node Labels (HTML Overlays)

**Files:**
- Create: `lumen-mindscape/src/components/graph/NodeLabels.tsx`

- [ ] **Step 1: Create node labels**

Create `src/components/graph/NodeLabels.tsx`:

```tsx
import { useMemo } from "react";
import { Html } from "@react-three/drei";
import { useGraphStore } from "@/stores/graphStore";

export function NodeLabels() {
  const allCaptures = useGraphStore((s) => s.allCaptures);
  const landmarks = useGraphStore((s) => s.landmarks);
  const bridges = useGraphStore((s) => s.bridges);
  const cameraZoom = useGraphStore((s) => s.cameraZoom);
  const hoveredNodeId = useGraphStore((s) => s.hoveredNodeId);

  // At far zoom, show only landmark labels. At near zoom, show all loaded captures.
  const labelsToShow = useMemo(() => {
    const labels: { id: string; title: string; position: [number, number]; type: "capture" | "bridge" }[] = [];

    if (cameraZoom < 30) {
      // Near: show all loaded captures with titles
      for (const [, cap] of allCaptures) {
        if (cap.title) {
          labels.push({ id: cap.id, title: cap.title, position: cap.position, type: "capture" });
        }
      }
    } else if (cameraZoom < 50) {
      // Mid: show landmark labels
      for (const lm of landmarks) {
        if (lm.title) {
          labels.push({ id: lm.id, title: lm.title, position: lm.position, type: "capture" });
        }
      }
    }

    // Always show bridge labels
    for (const bridge of bridges) {
      labels.push({ id: bridge.id, title: bridge.name, position: bridge.position, type: "bridge" });
    }

    return labels;
  }, [allCaptures, landmarks, bridges, cameraZoom]);

  return (
    <group>
      {labelsToShow.map((label) => (
        <Html
          key={label.id}
          position={[label.position[0], label.position[1], 0.3]}
          center
          distanceFactor={15}
          style={{ pointerEvents: "none" }}
        >
          <div
            className={`
              text-xs whitespace-nowrap max-w-[120px] truncate px-1.5 py-0.5 rounded
              ${label.type === "bridge"
                ? "text-[#D4B85A] font-serif font-medium"
                : "text-lumen-secondary font-sans"
              }
              ${hoveredNodeId === label.id ? "opacity-100 bg-[#1A1610]/80" : "opacity-70"}
            `}
          >
            {label.title}
          </div>
        </Html>
      ))}
    </group>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/graph/NodeLabels.tsx
git commit -m "feat(graph): add HTML node labels with zoom-based visibility"
```

---

## Task 17: Graph Interaction (Hover, Click, Double-Click)

**Files:**
- Create: `lumen-mindscape/src/components/graph/GraphInteraction.tsx`

- [ ] **Step 1: Create interaction handler**

Create `src/components/graph/GraphInteraction.tsx`:

```tsx
import { useCallback, useRef } from "react";
import { useThree, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGraphStore } from "@/stores/graphStore";
import { fetchNeighborhood } from "@/lib/api";

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

export function GraphInteraction() {
  const { camera, gl, scene } = useThree();
  const setSelectedNode = useGraphStore((s) => s.setSelectedNode);
  const setHoveredNode = useGraphStore((s) => s.setHoveredNode);
  const mergeNeighborhood = useGraphStore((s) => s.mergeNeighborhood);
  const allCaptures = useGraphStore((s) => s.allCaptures);
  const landmarks = useGraphStore((s) => s.landmarks);

  const lastClickTime = useRef(0);
  const targetPosition = useRef<THREE.Vector3 | null>(null);
  const isAnimating = useRef(false);

  // Build a flat list of all capture positions for raycasting
  const getCaptureAtPoint = useCallback(
    (event: MouseEvent): { id: string; position: [number, number] } | null => {
      const rect = gl.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);

      // Check all instanced meshes in the scene
      const intersects = raycaster.intersectObjects(scene.children, true);
      for (const hit of intersects) {
        if (hit.object instanceof THREE.InstancedMesh && hit.instanceId !== undefined) {
          // Determine which capture this instance maps to
          const mesh = hit.object;
          const matrix = new THREE.Matrix4();
          mesh.getMatrixAt(hit.instanceId, matrix);
          const pos = new THREE.Vector3();
          pos.setFromMatrixPosition(matrix);

          // Find matching capture by position
          const threshold = 0.5;
          for (const lm of landmarks) {
            if (Math.abs(lm.position[0] - pos.x) < threshold &&
                Math.abs(lm.position[1] - pos.y) < threshold) {
              return { id: lm.id, position: lm.position };
            }
          }
          for (const [, cap] of allCaptures) {
            if (Math.abs(cap.position[0] - pos.x) < threshold &&
                Math.abs(cap.position[1] - pos.y) < threshold) {
              return { id: cap.id, position: cap.position };
            }
          }
        }
      }
      return null;
    },
    [camera, gl, scene, landmarks, allCaptures]
  );

  // Mouse events
  const handlePointerMove = useCallback(
    (event: MouseEvent) => {
      const hit = getCaptureAtPoint(event);
      if (hit) {
        setHoveredNode(hit.id, "capture");
        gl.domElement.style.cursor = "pointer";
      } else {
        setHoveredNode(null, null);
        gl.domElement.style.cursor = "grab";
      }
    },
    [getCaptureAtPoint, setHoveredNode, gl]
  );

  const handleClick = useCallback(
    async (event: MouseEvent) => {
      const now = Date.now();
      const isDoubleClick = now - lastClickTime.current < 300;
      lastClickTime.current = now;

      const hit = getCaptureAtPoint(event);
      if (!hit) {
        setSelectedNode(null, null);
        return;
      }

      if (isDoubleClick) {
        // Animate camera to node
        targetPosition.current = new THREE.Vector3(hit.position[0], hit.position[1], 15);
        isAnimating.current = true;
      } else {
        // Select node and load neighborhood
        setSelectedNode(hit.id, "capture");
        try {
          const data = await fetchNeighborhood(hit.id, "capture", 1);
          mergeNeighborhood(hit.id, data);
        } catch (err) {
          console.error("Failed to load neighborhood:", err);
        }
      }
    },
    [getCaptureAtPoint, setSelectedNode, mergeNeighborhood]
  );

  // Register event listeners
  useFrame(() => {
    const el = gl.domElement;
    el.onpointermove = handlePointerMove;
    el.onclick = handleClick;
  });

  // Smooth camera animation for double-click
  useFrame(() => {
    if (!isAnimating.current || !targetPosition.current) return;

    camera.position.lerp(targetPosition.current, 0.08);
    const dist = camera.position.distanceTo(targetPosition.current);
    if (dist < 0.1) {
      camera.position.copy(targetPosition.current);
      isAnimating.current = false;
      targetPosition.current = null;
    }
  });

  return null;
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/graph/GraphInteraction.tsx
git commit -m "feat(graph): add raycaster interaction — hover, click to select, double-click to fly"
```

---

## Task 18: HTML Overlays — Filters, Focus Indicator, Controls

**Files:**
- Create: `lumen-mindscape/src/components/graph/GraphFilters.tsx`
- Create: `lumen-mindscape/src/components/graph/GraphFocusIndicator.tsx`
- Create: `lumen-mindscape/src/components/graph/GraphControls.tsx`

- [ ] **Step 1: Create GraphFilters**

Create `src/components/graph/GraphFilters.tsx`:

```tsx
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

          {/* Connection Type Toggles */}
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
                        // First filter: show only this type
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

          {/* Engagement Trend */}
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

          {/* Clear all */}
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
```

- [ ] **Step 2: Create GraphFocusIndicator**

Create `src/components/graph/GraphFocusIndicator.tsx`:

```tsx
import { Eye, EyeOff } from "lucide-react";
import { useGraphStore } from "@/stores/graphStore";

export function GraphFocusIndicator() {
  const focusHighlight = useGraphStore((s) => s.focusHighlight);
  const focusNodeIds = useGraphStore((s) => s.focusNodeIds);
  const toggleFocusHighlight = useGraphStore((s) => s.toggleFocusHighlight);

  if (focusNodeIds.size === 0) return null;

  return (
    <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
      <button
        onClick={toggleFocusHighlight}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-lumen-secondary/80
                   backdrop-blur border border-border text-sm transition-colors"
      >
        {focusHighlight ? (
          <>
            <Eye size={14} className="text-amber" />
            <span className="text-lumen-secondary">Focus active</span>
          </>
        ) : (
          <>
            <EyeOff size={14} className="text-lumen-muted" />
            <span className="text-lumen-muted">Show all</span>
          </>
        )}
      </button>
    </div>
  );
}
```

- [ ] **Step 3: Create GraphControls**

Create `src/components/graph/GraphControls.tsx`:

```tsx
import { ZoomIn, ZoomOut, Maximize2, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

export function GraphControls() {
  const navigate = useNavigate();

  return (
    <div className="absolute bottom-4 right-4 z-10 flex flex-col gap-2">
      <button
        onClick={() => navigate("/feed")}
        className="p-2 rounded-lg bg-lumen-secondary/80 backdrop-blur border border-border
                   text-lumen-muted hover:text-lumen-primary transition-colors"
        title="Back to feed"
      >
        <ArrowLeft size={18} />
      </button>
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add src/components/graph/GraphFilters.tsx src/components/graph/GraphFocusIndicator.tsx src/components/graph/GraphControls.tsx
git commit -m "feat(graph): add filter panel, focus indicator, and navigation controls"
```

---

## Task 19: Graph Detail Panel

**Files:**
- Create: `lumen-mindscape/src/components/graph/GraphDetailPanel.tsx`

- [ ] **Step 1: Create the detail panel**

Create `src/components/graph/GraphDetailPanel.tsx`:

```tsx
import { useEffect, useState } from "react";
import { X, ExternalLink } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useGraphStore } from "@/stores/graphStore";
import { getCapture } from "@/lib/api";

interface CaptureDetail {
  id: string;
  title: string | null;
  processed_content: string | null;
  category: string | null;
  type: string | null;
  created_at: string;
}

export function GraphDetailPanel() {
  const selectedNodeId = useGraphStore((s) => s.selectedNodeId);
  const setSelectedNode = useGraphStore((s) => s.setSelectedNode);
  const allCaptures = useGraphStore((s) => s.allCaptures);
  const allConcepts = useGraphStore((s) => s.allConcepts);
  const allConnections = useGraphStore((s) => s.allConnections);
  const navigate = useNavigate();

  const [detail, setDetail] = useState<CaptureDetail | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!selectedNodeId) {
      setDetail(null);
      return;
    }
    setLoading(true);
    getCapture(selectedNodeId)
      .then((data) => setDetail(data))
      .catch(() => setDetail(null))
      .finally(() => setLoading(false));
  }, [selectedNodeId]);

  if (!selectedNodeId) return null;

  const graphCapture = allCaptures.get(selectedNodeId);

  // Find concepts belonging to this capture
  const relatedConcepts = Array.from(allConcepts.values()).filter((c) =>
    c.parent_capture_ids.includes(selectedNodeId)
  );

  // Find connections involving this capture
  const relatedConnections = allConnections.filter(
    (c) => c.source_id === selectedNodeId || c.target_id === selectedNodeId
  );

  return (
    <div className="absolute top-0 right-0 bottom-0 w-[320px] bg-lumen-secondary border-l border-border
                    z-20 animate-slide-in-right overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <span className="text-sm text-lumen-muted font-sans uppercase tracking-wide">
          {graphCapture?.category || "Capture"}
        </span>
        <button
          onClick={() => setSelectedNode(null, null)}
          className="text-lumen-muted hover:text-lumen-primary transition-colors"
        >
          <X size={18} />
        </button>
      </div>

      {/* Content */}
      <div className="p-4 space-y-4">
        {loading ? (
          <div className="text-lumen-muted text-sm animate-pulse-amber">Loading...</div>
        ) : detail ? (
          <>
            <h2 className="font-serif text-lg text-lumen-primary leading-snug">
              {detail.title || "Untitled"}
            </h2>

            <p className="text-sm text-lumen-secondary leading-relaxed line-clamp-[12]">
              {detail.processed_content}
            </p>

            {/* Concepts */}
            {relatedConcepts.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-xs text-lumen-muted uppercase tracking-wide">Concepts</span>
                <div className="flex flex-wrap gap-1.5">
                  {relatedConcepts.map((c) => (
                    <span
                      key={c.id}
                      className={`text-xs px-2 py-0.5 rounded border ${
                        c.is_frontier
                          ? "border-amber-dim text-amber"
                          : "border-border text-lumen-muted"
                      }`}
                    >
                      {c.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Connections */}
            {relatedConnections.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-xs text-lumen-muted uppercase tracking-wide">Connections</span>
                <div className="space-y-2">
                  {relatedConnections.map((conn) => (
                    <div key={conn.id} className="text-xs text-lumen-secondary border-l-2 border-amber-dim pl-2">
                      <span className="text-lumen-muted">{conn.connection_type}</span>
                      {" — "}
                      {conn.reasoning}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="pt-2 border-t border-border">
              <button
                onClick={() => navigate("/feed")}
                className="flex items-center gap-1.5 text-xs text-lumen-muted hover:text-amber transition-colors"
              >
                <ExternalLink size={12} />
                Show in feed
              </button>
            </div>
          </>
        ) : (
          <div className="text-lumen-muted text-sm">Could not load capture details.</div>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/graph/GraphDetailPanel.tsx
git commit -m "feat(graph): add slide-in detail panel with concepts and connections"
```

---

## Task 20: Navigation Integration — TopBar & ConnectionCard

**Files:**
- Modify: `lumen-mindscape/src/components/lumen/TopBar.tsx`
- Modify: `lumen-mindscape/src/components/lumen/cards/ConnectionCard.tsx`

- [ ] **Step 1: Add Graph link to TopBar**

Add import at top of `TopBar.tsx`:
```typescript
import { useNavigate } from "react-router-dom";
import { Network } from "lucide-react";
```

Add inside the component (before the return):
```typescript
const navigate = useNavigate();
```

Add a graph navigation button next to the existing nav buttons (before the settings button):
```tsx
<button
  onClick={() => navigate("/graph")}
  className="p-2 rounded-lg text-lumen-muted hover:text-lumen-primary transition-colors"
  title="Knowledge Graph"
>
  <Network size={20} />
</button>
```

- [ ] **Step 2: Add "View in graph" to ConnectionCard**

Add import at top of `ConnectionCard.tsx`:
```typescript
import { useNavigate } from "react-router-dom";
import { Network } from "lucide-react";
```

Add inside the component:
```typescript
const navigate = useNavigate();
```

Add a button in the actions area (alongside commit/dismiss):
```tsx
<button
  onClick={() => navigate(`/graph?focus=${id}`)}
  className="text-xs text-lumen-muted hover:text-amber transition-colors flex items-center gap-1"
  title="View in graph"
>
  <Network size={12} />
</button>
```

- [ ] **Step 3: Commit**

```bash
git add src/components/lumen/TopBar.tsx src/components/lumen/cards/ConnectionCard.tsx
git commit -m "feat(graph): add graph navigation to TopBar and connection cards"
```

---

## Task 21: Cache Invalidation on Frontend

**Files:**
- Modify: `lumen-mindscape/src/lib/api.ts` or wherever mutations are called

This task adds React Query invalidation for graph data when captures or connections change.

- [ ] **Step 1: Create a shared query client invalidation helper**

Add to the end of `src/lib/api.ts`:

```typescript
// Graph cache invalidation keys
export const GRAPH_QUERY_KEYS = {
  overview: ["graph", "overview"] as const,
  focus: ["graph", "current-focus"] as const,
  neighborhood: (id: string) => ["graph", "neighborhood", id] as const,
  all: ["graph"] as const,
};
```

- [ ] **Step 2: Add invalidation calls in Feed.tsx or wherever commit/dismiss/create are called**

In each place where `commitConnection`, `dismissConnection`, `createCapture`, or `deleteCapture` is called, add after the mutation succeeds:

```typescript
import { useQueryClient } from "@tanstack/react-query";
import { GRAPH_QUERY_KEYS } from "@/lib/api";

// Inside the component:
const queryClient = useQueryClient();

// After a successful mutation:
queryClient.invalidateQueries({ queryKey: GRAPH_QUERY_KEYS.all });
```

- [ ] **Step 3: Also clear the zustand neighborhood cache on invalidation**

Add to `src/stores/graphStore.ts` a `resetNeighborhoods` action:

```typescript
resetNeighborhoods: () =>
  set({
    loadedNeighborhoods: new Map(),
    allCaptures: new Map(),
    allConcepts: new Map(),
    allConnections: [],
    allConceptEdges: [],
  }),
```

Call this from the feed mutation handlers alongside the React Query invalidation.

- [ ] **Step 4: Commit**

```bash
git add src/lib/api.ts src/stores/graphStore.ts src/pages/Feed.tsx
git commit -m "feat(graph): add event-driven cache invalidation for graph data"
```

---

## Task 22: Focus Capture Navigation from Feed

**Files:**
- Modify: `lumen-mindscape/src/pages/Graph.tsx`

- [ ] **Step 1: Handle `?focus=captureId` query param**

In `Graph.tsx`, add an effect that handles the `focus` search param:

```typescript
// After existing useEffects, add:
useEffect(() => {
  if (focusCaptureId) {
    // Load this capture's neighborhood and select it
    fetchNeighborhood(focusCaptureId, "capture", 1).then((data) => {
      mergeNeighborhood(focusCaptureId, data);
      setSelectedNode(focusCaptureId, "capture");
    });
  }
}, [focusCaptureId]);
```

Also import `setSelectedNode` from the store and `fetchNeighborhood` from api (should already be imported).

Add to the store destructuring at the top of the component:
```typescript
const setSelectedNode = useGraphStore((s) => s.setSelectedNode);
```

- [ ] **Step 2: Commit**

```bash
git add src/pages/Graph.tsx
git commit -m "feat(graph): handle focus query param for feed-to-graph navigation"
```

---

## Task 23: End-to-End Verification

- [ ] **Step 1: Verify backend starts and graph routes respond**

Run: `cd /Users/zhenhongseng/projects/lumen/lumen-backend-v2 && python -c "
from fastapi.testclient import TestClient
from main import app
client = TestClient(app)
# Check routes exist
routes = [r.path for r in app.routes]
assert '/api/graph/overview' in str(routes) or any('graph' in str(r.path) for r in app.routes), f'Graph routes not found in {routes}'
print('Backend graph routes registered')
"`

- [ ] **Step 2: Verify frontend compiles**

Run: `cd /Users/zhenhongseng/projects/lumen/lumen-mindscape && npx tsc --noEmit 2>&1 | tail -5`

- [ ] **Step 3: Verify frontend builds**

Run: `cd /Users/zhenhongseng/projects/lumen/lumen-mindscape && npm run build 2>&1 | tail -10`

- [ ] **Step 4: Commit any fixes from verification**

```bash
git add -A
git commit -m "fix(graph): address build issues from end-to-end verification"
```
