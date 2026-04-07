"""THE COHERENCE — Pattern detection across scattered fragments.

Detects when scattered, apparently unrelated fragments are all pointing at
the same underlying idea. Surfaces the emergent insight.
"""
import uuid
from datetime import datetime, timedelta

import numpy as np
from sklearn.cluster import DBSCAN

from lib.clients import get_supabase
from lib.llm import call_llm_json


def _cluster_concepts(embeddings: list[list[float]], eps: float = 0.35, min_samples: int = 3) -> list[list[int]]:
    """Cluster concept embeddings using DBSCAN.

    Args:
        embeddings: List of embedding vectors.
        eps: Maximum distance between two samples in the same neighborhood.
             Using cosine distance (1 - similarity), so eps=0.35 means similarity > 0.65.
        min_samples: Minimum number of samples in a cluster.

    Returns:
        List of clusters, where each cluster is a list of indices.
    """
    if len(embeddings) < min_samples:
        return []

    X = np.array(embeddings)
    # Normalize for cosine distance
    norms = np.linalg.norm(X, axis=1, keepdims=True)
    norms[norms == 0] = 1
    X_normalized = X / norms

    # DBSCAN with cosine distance (via precomputed distance matrix)
    distance_matrix = 1 - np.dot(X_normalized, X_normalized.T)
    np.fill_diagonal(distance_matrix, 0)
    distance_matrix = np.clip(distance_matrix, 0, 2)

    clustering = DBSCAN(eps=eps, min_samples=min_samples, metric="precomputed")
    labels = clustering.fit_predict(distance_matrix)

    clusters: dict[int, list[int]] = {}
    for idx, label in enumerate(labels):
        if label == -1:
            continue  # Noise
        clusters.setdefault(label, []).append(idx)

    return list(clusters.values())


def _synthesize_cluster(
    concepts: list[dict],
    craft_name: str,
    craft_niche: str,
) -> dict | None:
    """Have Claude evaluate if a cluster represents an emergent insight."""
    concepts_text = ""
    for i, c in enumerate(concepts, 1):
        concepts_text += (
            f"\n{i}. Concept: {c['name']}"
            f"\n   Description: {c.get('description', '')}"
            f"\n   From capture: {c.get('capture_title', 'Unknown')}"
            f"\n   Captured: {c.get('created_at', 'Unknown')}\n"
        )

    system = (
        "You are finding emergent patterns in a knowledge landscape. "
        "The user has not connected these ideas explicitly — you are "
        "discovering what they have been building toward without knowing it.\n\n"
        f"Craft: {craft_name} — {craft_niche}"
    )

    user = f"""These concepts keep appearing across different captures:
{concepts_text}

Question: Do these fragments point at a single underlying insight the user has not yet articulated?

If yes: state the insight in 2-3 sentences. Make it specific — not "these are related" but "the underlying principle connecting all of these is X."

If the cluster is just topically similar without a deeper insight: return null.

Return JSON:
{{"insight": "2-3 sentence articulation"}} OR {{"insight": null}}"""

    result = call_llm_json(system, user)
    return result


def detect_coherence(
    craft_id: str,
    time_window_days: int | None = None,
) -> list[dict]:
    """Detect coherence patterns across captures.

    Args:
        craft_id: The craft to analyze.
        time_window_days: If set, only look at captures within this window.
                         None = full history.

    Returns:
        List of insight dicts that were surfaced.
    """
    sb = get_supabase()

    # Get craft context
    craft = sb.table("crafts").select("*").eq("id", craft_id).single().execute()
    if not craft.data:
        return []
    craft_data = craft.data

    # Fetch all active concepts for the craft
    query = sb.table("concepts").select("id, name, description, embedding, capture_id, created_at").eq("craft_id", craft_id)

    if time_window_days:
        cutoff = (datetime.utcnow() - timedelta(days=time_window_days)).isoformat()
        query = query.gte("created_at", cutoff)

    concepts_result = query.execute()
    concepts = concepts_result.data or []

    if len(concepts) < 3:
        return []

    # Get capture titles for context
    capture_ids = list(set(c["capture_id"] for c in concepts))
    captures_result = (
        sb.table("captures")
        .select("id, title, created_at")
        .in_("id", capture_ids)
        .execute()
    )
    capture_map = {c["id"]: c for c in (captures_result.data or [])}

    # Enrich concepts with capture info
    for c in concepts:
        cap = capture_map.get(c["capture_id"], {})
        c["capture_title"] = cap.get("title", "Untitled")

    # Filter concepts that have embeddings
    concepts_with_embeddings = [c for c in concepts if c.get("embedding")]
    if len(concepts_with_embeddings) < 3:
        return []

    embeddings = [c["embedding"] for c in concepts_with_embeddings]

    # Cluster concepts
    clusters = _cluster_concepts(embeddings)

    insights = []
    for cluster_indices in clusters:
        cluster_concepts = [concepts_with_embeddings[i] for i in cluster_indices]

        # Only process clusters with concepts from different captures
        unique_captures = set(c["capture_id"] for c in cluster_concepts)
        if len(unique_captures) < 3:
            continue

        # Synthesize with Claude
        result = _synthesize_cluster(
            cluster_concepts,
            craft_data["name"],
            craft_data.get("niche", ""),
        )

        insight_text = result.get("insight") if result else None
        if not insight_text:
            continue

        # Store as a new capture (uncommitted, expires in 30 days)
        expires = (datetime.utcnow() + timedelta(days=30)).isoformat()
        concept_names = [c["name"] for c in cluster_concepts]
        title = f"Emerging pattern: {', '.join(concept_names[:3])}"

        capture_id = str(uuid.uuid4())
        sb.table("captures").insert({
            "id": capture_id,
            "user_id": craft_data["user_id"] if "user_id" in craft_data else _get_craft_user(sb, craft_id),
            "craft_id": craft_id,
            "raw_content": insight_text,
            "processed_content": insight_text,
            "source_type": "text",
            "user_type": "reflection",
            "title": title,
            "status": "active",
            "committed": False,
            "expires_at": expires,
        }).execute()

        # Create job record
        user_id = craft_data.get("user_id") or _get_craft_user(sb, craft_id)
        sb.table("jobs").insert({
            "user_id": user_id,
            "craft_id": craft_id,
            "job_type": "coherence_detection",
            "status": "complete",
            "input_capture_ids": list(unique_captures),
            "output_capture_id": capture_id,
            "output_data": {"insight": insight_text, "concept_names": concept_names},
            "started_at": datetime.utcnow().isoformat(),
            "completed_at": datetime.utcnow().isoformat(),
        }).execute()

        insights.append({
            "capture_id": capture_id,
            "insight": insight_text,
            "concept_names": concept_names,
            "source_captures": list(unique_captures),
        })

    return insights


def _get_craft_user(sb, craft_id: str) -> str:
    craft = sb.table("crafts").select("user_id").eq("id", craft_id).single().execute()
    return craft.data["user_id"] if craft.data else ""


def detect_coherence_time_windowed(craft_id: str) -> list[dict]:
    """Approach A: Look for patterns within a rolling 2-week window."""
    return detect_coherence(craft_id, time_window_days=14)


def detect_coherence_full_history(craft_id: str) -> list[dict]:
    """Approach B: Look across all time for long-arc patterns."""
    return detect_coherence(craft_id, time_window_days=None)
