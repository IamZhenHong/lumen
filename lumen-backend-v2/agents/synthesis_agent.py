import numpy as np
from sklearn.cluster import DBSCAN
from scipy.spatial.distance import cosine
from lib.llm import call_llm_json
from database import get_supabase
import config

COHERENCE_SYSTEM = """You are finding emergent patterns in a knowledge landscape. The user has not connected these ideas explicitly — you are discovering what they have been building toward without knowing it.

Craft: {craft} — {niche}"""

COHERENCE_USER = """These concepts keep appearing across different captures:
{cluster_text}

Question: Do these fragments point at a single underlying insight the user has not yet articulated?

If yes: state the insight in 2-3 sentences. Make it specific — not "these are related" but "the underlying principle connecting all of these is X."

If the cluster is just topically similar without a deeper insight: return null.

Return JSON:
{{"insight": "2-3 sentence articulation"}} OR {{"insight": null}}"""


def detect_coherence(user_id, time_window_days=None):
    db = get_supabase()
    concepts = db.table("concepts").select("id, name, description, embedding").eq("user_id", user_id).execute().data
    concepts_with_emb = [c for c in concepts if c.get("embedding")]

    if len(concepts_with_emb) < config.COHERENCE_DBSCAN_MIN_SAMPLES:
        return []

    import json as _json

    def _parse_emb(emb):
        if isinstance(emb, str):
            return _json.loads(emb)
        return emb

    embeddings = np.array([_parse_emb(c["embedding"]) for c in concepts_with_emb])
    norms = np.linalg.norm(embeddings, axis=1, keepdims=True)
    norms[norms == 0] = 1
    embeddings = embeddings / norms

    n = len(embeddings)
    distance_matrix = np.zeros((n, n))
    for i in range(n):
        for j in range(i + 1, n):
            d = cosine(embeddings[i], embeddings[j])
            distance_matrix[i][j] = d
            distance_matrix[j][i] = d

    clustering = DBSCAN(eps=config.COHERENCE_DBSCAN_EPS, min_samples=config.COHERENCE_DBSCAN_MIN_SAMPLES, metric="precomputed").fit(distance_matrix)
    unique_labels = set(clustering.labels_) - {-1}

    if not unique_labels:
        return []

    profile = db.table("profiles").select("craft, niche").eq("id", user_id).single().execute()
    profile_data = profile.data or {}
    insights = []

    for label in unique_labels:
        cluster_indices = [i for i, l in enumerate(clustering.labels_) if l == label]
        cluster_concepts = [concepts_with_emb[i] for i in cluster_indices]

        concept_ids = [c["id"] for c in cluster_concepts]
        capture_links = db.table("capture_concepts").select("capture_id, concept_id").in_("concept_id", concept_ids).execute()
        unique_captures = set(cl["capture_id"] for cl in capture_links.data)

        if len(unique_captures) < config.COHERENCE_MIN_CAPTURES_PER_CLUSTER:
            continue

        cluster_text = "".join(f"- {c['name']}: {c.get('description', '')}\n" for c in cluster_concepts)
        system = COHERENCE_SYSTEM.format(craft=profile_data.get("craft", ""), niche=profile_data.get("niche", ""))
        result = call_llm_json(system, COHERENCE_USER.format(cluster_text=cluster_text))

        insight = result.get("insight")
        if insight:
            synth = db.table("syntheses").insert({
                "user_id": user_id, "type": "coherence", "content": insight,
                "source_capture_ids": list(unique_captures), "status": "pending",
            }).execute()
            insights.append({"id": synth.data[0]["id"], "insight": insight})

    return insights
