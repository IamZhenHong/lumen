"""THE BRIDGE — Connection detection between new capture and existing knowledge.

Surfaces non-obvious connections that bridge time or domain. The moment
that proves the system understands, not just stores.
"""
import uuid
from datetime import datetime

from lib.clients import get_supabase
from lib.embeddings import embed_text
from lib.llm import call_llm_json


def detect_bridge(
    capture_id: str,
    craft_id: str,
    similarity_threshold: float = 0.72,
) -> dict | None:
    """Detect a bridge connection between a new capture and existing knowledge.

    Steps:
    1. Get the new capture's embedding
    2. Cosine similarity search against all existing concept embeddings in same craft
    3. Filter: similarity > threshold, exclude concepts from same capture
    4. Take top 8 candidates
    5. If fewer than 3 candidates: return None
    6. Pass to Claude for quality evaluation
    7. Store connection if found
    """
    sb = get_supabase()

    # Get the new capture
    capture = sb.table("captures").select("*").eq("id", capture_id).single().execute()
    if not capture.data:
        return None
    capture_data = capture.data

    # Get craft context
    craft = sb.table("crafts").select("*").eq("id", craft_id).single().execute()
    if not craft.data:
        return None
    craft_data = craft.data

    # Get capture embedding — embed if missing
    embedding = capture_data.get("embedding")
    if not embedding:
        content = capture_data.get("processed_content") or capture_data["raw_content"]
        embedding = embed_text(content)
        sb.table("captures").update({"embedding": embedding}).eq("id", capture_id).execute()

    # Cosine similarity search against concept embeddings via RPC
    # We need to find concepts in the same craft that are semantically similar
    # but NOT from the same capture
    candidates_result = sb.rpc("match_concepts", {
        "query_embedding": embedding,
        "match_craft_id": craft_id,
        "exclude_capture_id": capture_id,
        "similarity_threshold": similarity_threshold,
        "match_count": 8,
    }).execute()

    candidates = candidates_result.data or []

    if len(candidates) < 3:
        return None

    # Enrich candidates with their parent capture info
    enriched_candidates = []
    for c in candidates:
        parent_capture = (
            sb.table("captures")
            .select("id, title, processed_content, raw_content, created_at")
            .eq("id", c["capture_id"])
            .single()
            .execute()
        )
        if parent_capture.data:
            pc = parent_capture.data
            content = pc.get("processed_content") or pc.get("raw_content", "")
            enriched_candidates.append({
                "concept_name": c["name"],
                "concept_description": c.get("description", ""),
                "capture_id": pc["id"],
                "capture_title": pc.get("title", "Untitled"),
                "capture_excerpt": content[:300],
                "captured_date": pc["created_at"],
                "similarity": c.get("similarity", 0),
            })

    if not enriched_candidates:
        return None

    # Build candidates string for Claude
    candidates_text = ""
    for i, ec in enumerate(enriched_candidates, 1):
        candidates_text += (
            f"\n{i}. Concept: {ec['concept_name']}"
            f"\n   Description: {ec['concept_description']}"
            f"\n   From capture: \"{ec['capture_title']}\""
            f"\n   Excerpt: {ec['capture_excerpt']}"
            f"\n   Captured: {ec['captured_date']}"
            f"\n   Similarity: {ec['similarity']:.3f}\n"
        )

    capture_content = capture_data.get("processed_content") or capture_data["raw_content"]

    # Claude quality evaluation
    system = (
        "You are evaluating potential connections in a knowledge landscape "
        "for someone obsessed with their craft.\n\n"
        f"Craft: {craft_data['name']} — {craft_data.get('niche', '')}\n"
        f"Current focus: {craft_data.get('current_focus', 'Not specified')}"
    )

    user = f"""New capture:
TITLE: {capture_data.get('title', 'Untitled')}
CONTENT: {capture_content}

Candidate connections from previous captures:
{candidates_text}

Find the SINGLE most interesting connection — one that:
- The user is unlikely to already know about
- Bridges time (old thing, newly relevant) OR bridges domain (structural parallel across fields)
- Produces genuine insight neither item contained alone

Quality bar: if you are not confident this connection would make a thoughtful person say "I hadn't thought of it that way" — return null.

Return JSON only:
{{"connection": {{"target_capture_id": "", "connection_type": "semantic|structural|extends|contradicts|instances_of|parallel", "strength": 0.0-1.0, "reasoning": "one sentence why this matters"}}}} OR {{"connection": null}}"""

    result = call_llm_json(system, user)

    connection = result.get("connection")
    if not connection:
        return None

    # Store to connections table
    connection_id = str(uuid.uuid4())
    connection_record = {
        "id": connection_id,
        "craft_id": craft_id,
        "source_id": capture_id,
        "source_type": "capture",
        "target_id": connection["target_capture_id"],
        "target_type": "capture",
        "connection_type": connection["connection_type"],
        "strength": connection["strength"],
        "reasoning": connection["reasoning"],
        "committed": False,
    }
    sb.table("connections").insert(connection_record).execute()

    # Also create a job record
    sb.table("jobs").insert({
        "user_id": capture_data["user_id"],
        "craft_id": craft_id,
        "job_type": "connection_detection",
        "status": "complete",
        "input_capture_ids": [capture_id],
        "output_data": {"connection_id": connection_id},
        "started_at": datetime.utcnow().isoformat(),
        "completed_at": datetime.utcnow().isoformat(),
    }).execute()

    return connection_record


def detect_bridge_with_graph(
    capture_id: str,
    craft_id: str,
    similarity_threshold: float = 0.72,
) -> dict | None:
    """Enhanced bridge detection using graph traversal.

    In addition to vector similarity, also looks for 2-hop structural connections:
    A connects to B which connects to C, where A and C are not semantically similar
    but are structurally linked.
    """
    sb = get_supabase()

    # First, run standard bridge detection
    standard_result = detect_bridge(capture_id, craft_id, similarity_threshold)

    # Then, look for graph-based candidates
    from lib.graph.traversal import find_reachable_concepts, find_bridge_nodes

    capture = sb.table("captures").select("*").eq("id", capture_id).single().execute()
    if not capture.data:
        return standard_result

    # Get concepts from this capture
    capture_concepts = (
        sb.table("concepts")
        .select("id, name")
        .eq("capture_id", capture_id)
        .execute()
    )

    graph_candidates = []
    for concept in capture_concepts.data or []:
        # Find what's reachable within 2 hops from related concepts
        reachable = find_reachable_concepts(concept["id"], max_hops=2)
        graph_candidates.extend(reachable)

    if not graph_candidates and standard_result:
        return standard_result

    # If we found graph candidates, evaluate them alongside standard result
    # For now, prefer standard result — graph enhancement is additive
    return standard_result
