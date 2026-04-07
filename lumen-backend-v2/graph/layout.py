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

def _detect_frontier_concepts(concepts, capture_concepts, captures, connections):
    now = datetime.now(timezone.utc)
    two_weeks_ago = now - timedelta(days=14)
    four_weeks_ago = now - timedelta(days=28)

    capture_dates = {}
    for c in captures:
        try:
            capture_dates[c["id"]] = datetime.fromisoformat(
                c["created_at"].replace("Z", "+00:00")
            )
        except (ValueError, KeyError):
            pass

    concept_captures = {}
    for cc in capture_concepts:
        cid = cc["concept_id"]
        concept_captures.setdefault(cid, []).append(cc["capture_id"])

    capture_conn_count = {}
    for conn in connections:
        for key in ("source_capture_id", "target_capture_id"):
            cid = conn.get(key)
            if cid:
                capture_conn_count[cid] = capture_conn_count.get(cid, 0) + 1

    frontier = set()
    for concept in concepts:
        cid = concept["id"]
        cap_ids = concept_captures.get(cid, [])

        recent = sum(1 for cap_id in cap_ids
                     if cap_id in capture_dates and capture_dates[cap_id] >= two_weeks_ago)
        prior = sum(1 for cap_id in cap_ids
                    if cap_id in capture_dates
                    and four_weeks_ago <= capture_dates[cap_id] < two_weeks_ago)

        total_connections = sum(capture_conn_count.get(cap_id, 0) for cap_id in cap_ids)

        if recent > prior and total_connections < 3:
            frontier.add(cid)

    return frontier


# ── Bridge concept detection ─────────────────────────────────────

def _detect_bridges(concepts, capture_concepts, capture_clusters):
    concept_communities = {}
    concept_captures_map = {}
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
    user_capture_ids = {c["id"] for c in captures}
    capture_concepts = [
        cc for cc in (capture_concepts_resp.data or [])
        if cc["capture_id"] in user_capture_ids
    ]

    # Build NetworkX graph
    G = nx.Graph()
    for c in captures:
        G.add_node(c["id"])
    for conn in connections:
        src = conn.get("source_capture_id")
        tgt = conn.get("target_capture_id")
        if src in user_capture_ids and tgt in user_capture_ids:
            G.add_edge(src, tgt, weight=conn.get("strength", 0.5))

    # Louvain community detection
    if G.number_of_edges() > 0:
        partition = community_louvain.best_partition(G)
    else:
        partition = {node: i for i, node in enumerate(G.nodes())}

    capture_clusters = {}
    for cap_id, comm_id in partition.items():
        capture_clusters[cap_id] = f"cluster_{comm_id}"

    # UMAP 2D projection
    embeddings = []
    cap_ids_with_emb = []
    for c in captures:
        emb = c.get("embedding")
        if emb and isinstance(emb, list) and len(emb) > 0:
            embeddings.append(emb)
            cap_ids_with_emb.append(c["id"])

    positions = {}
    if len(embeddings) >= 2:
        n_neighbors = min(15, len(embeddings) - 1)
        reducer = UMAP(n_components=2, n_neighbors=n_neighbors, min_dist=0.3,
                       random_state=42, metric="cosine")
        coords = reducer.fit_transform(np.array(embeddings))
        coords_min = coords.min(axis=0)
        coords_max = coords.max(axis=0)
        coords_range = coords_max - coords_min
        coords_range[coords_range == 0] = 1
        coords_normalized = (coords - coords_min) / coords_range * 80 + 10
        for i, cap_id in enumerate(cap_ids_with_emb):
            positions[cap_id] = [round(float(coords_normalized[i][0]), 3),
                                 round(float(coords_normalized[i][1]), 3)]
    else:
        for c in captures:
            positions[c["id"]] = [round(random.uniform(10, 90), 3),
                                  round(random.uniform(10, 90), 3)]

    # Position captures without embeddings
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

    # Build cluster summaries
    cluster_members = {}
    for c in captures:
        cluster = capture_clusters.get(c["id"], "cluster_0")
        cluster_members.setdefault(cluster, []).append(c)

    concept_name_map = {c["id"]: c["name"] for c in concepts}
    cap_concept_ids = {}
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

        concept_counts = {}
        domains = {}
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

    # Enrich captures
    frontier_concepts = _detect_frontier_concepts(concepts, capture_concepts, captures, connections)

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

    # Position concepts as satellites
    concept_parent_caps = {}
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

    # Concept edges
    concept_edges = _compute_concept_edges(concepts, capture_concepts, connections)

    # Bridges
    bridges = _detect_bridges(concepts, capture_concepts, capture_clusters)
    concept_pos_map = {c["id"]: c["position"] for c in enriched_concepts}
    for bridge in bridges:
        bridge["position"] = concept_pos_map.get(bridge["id"], [50.0, 50.0])

    # Enriched connections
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


def _minimal_layout(captures, user_id, db):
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


def _compute_concept_edges(concepts, capture_concepts, connections):
    cap_to_concepts = {}
    for cc in capture_concepts:
        cap_to_concepts.setdefault(cc["capture_id"], set()).add(cc["concept_id"])

    edge_map = {}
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
