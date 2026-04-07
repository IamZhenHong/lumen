from fastapi import APIRouter, Depends, Query, HTTPException
from auth import get_current_user_id
from database import get_supabase
from graph.layout import compute_layout
from models.schemas import (
    GraphOverviewResponse, NeighborhoodResponse,
    ClusterSummary, GraphLandmark, LandmarkEdge, BridgeConcept,
    GraphCapture, GraphConcept, GraphConnection, GraphConceptEdge,
)
from lib.embeddings import embed_text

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
    focus_cluster_id = None
    try:
        profile = db.table("profiles").select("focus").eq("user_id", user_id).single().execute()
        focus_text = profile.data.get("focus", "") if profile.data else ""
        if focus_text and clusters:
            focus_cluster_id = clusters[0].id
    except Exception:
        pass

    return GraphOverviewResponse(
        clusters=clusters, landmarks=landmarks, landmark_edges=landmark_edges,
        bridges=bridges, focus_cluster_id=focus_cluster_id,
    )


@router.get("/neighborhood/{node_id}", response_model=NeighborhoodResponse)
async def get_neighborhood_data(
    node_id: str,
    user_id: str = Depends(get_current_user_id),
    depth: int = Query(default=2, ge=1, le=3),
    type: str = Query(default="capture"),
):
    """Return full node/edge data for a cluster or capture neighborhood."""
    layout = compute_layout(user_id)

    if type == "cluster":
        cluster_capture_ids = {
            c["id"] for c in layout["captures"]
            if c.get("cluster_id") == node_id
        }
        neighbor_ids = set()
        for conn in layout["connections"]:
            if conn["source_id"] in cluster_capture_ids:
                neighbor_ids.add(conn["target_id"])
            if conn["target_id"] in cluster_capture_ids:
                neighbor_ids.add(conn["source_id"])
        target_ids = cluster_capture_ids | neighbor_ids

    else:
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
    try:
        profile = db.table("profiles").select("focus").eq("user_id", user_id).single().execute()
        focus_text = profile.data.get("focus", "") if profile.data else ""
    except Exception:
        focus_text = ""

    if not focus_text:
        return NeighborhoodResponse(captures=[], concepts=[], connections=[], concept_edges=[])

    # Embed the focus text and find similar captures
    focus_embedding = embed_text(focus_text)
    similar = db.rpc("match_captures", {
        "query_embedding": focus_embedding,
        "match_user_id": user_id,
        "match_limit": limit,
    }).execute()

    focus_capture_ids = {r["id"] for r in (similar.data or [])}
    if not focus_capture_ids:
        return NeighborhoodResponse(captures=[], concepts=[], connections=[], concept_edges=[])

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
