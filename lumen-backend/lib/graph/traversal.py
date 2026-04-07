"""Graph traversal service using recursive SQL on the connections table.

Implements:
a) Find all concepts reachable from a given concept within N hops
b) Find the shortest path between two concepts
c) Find bridge nodes (high betweenness — connected to many clusters)
"""
from lib.clients import get_supabase


def find_reachable_concepts(concept_id: str, max_hops: int = 2) -> list[dict]:
    """Find all concepts reachable from a given concept within N hops.

    Uses a BFS approach via iterative queries (Supabase doesn't support
    recursive CTEs through the client, so we do it application-side).
    """
    sb = get_supabase()
    visited = set()
    current_frontier = {concept_id}
    all_reachable = []

    for hop in range(max_hops):
        if not current_frontier:
            break

        next_frontier = set()

        for node_id in current_frontier:
            if node_id in visited:
                continue
            visited.add(node_id)

            # Find connections where this node is source or target
            as_source = (
                sb.table("connections")
                .select("target_id, target_type, connection_type, strength")
                .eq("source_id", node_id)
                .execute()
            )
            as_target = (
                sb.table("connections")
                .select("source_id, source_type, connection_type, strength")
                .eq("target_id", node_id)
                .execute()
            )

            for conn in as_source.data or []:
                tid = conn["target_id"]
                if tid not in visited:
                    next_frontier.add(tid)
                    all_reachable.append({
                        "concept_id": tid,
                        "type": conn["target_type"],
                        "connection_type": conn["connection_type"],
                        "strength": conn["strength"],
                        "hops": hop + 1,
                    })

            for conn in as_target.data or []:
                sid = conn["source_id"]
                if sid not in visited:
                    next_frontier.add(sid)
                    all_reachable.append({
                        "concept_id": sid,
                        "type": conn["source_type"],
                        "connection_type": conn["connection_type"],
                        "strength": conn["strength"],
                        "hops": hop + 1,
                    })

        current_frontier = next_frontier

    return all_reachable


def find_shortest_path(start_id: str, end_id: str, max_hops: int = 5) -> list[str] | None:
    """Find the shortest path between two concepts using BFS."""
    sb = get_supabase()

    if start_id == end_id:
        return [start_id]

    visited = {start_id}
    queue = [(start_id, [start_id])]

    for _ in range(max_hops):
        next_queue = []
        for node_id, path in queue:
            # Get all neighbors
            as_source = (
                sb.table("connections")
                .select("target_id")
                .eq("source_id", node_id)
                .execute()
            )
            as_target = (
                sb.table("connections")
                .select("source_id")
                .eq("target_id", node_id)
                .execute()
            )

            neighbors = []
            for conn in as_source.data or []:
                neighbors.append(conn["target_id"])
            for conn in as_target.data or []:
                neighbors.append(conn["source_id"])

            for neighbor in neighbors:
                if neighbor == end_id:
                    return path + [neighbor]
                if neighbor not in visited:
                    visited.add(neighbor)
                    next_queue.append((neighbor, path + [neighbor]))

        queue = next_queue
        if not queue:
            break

    return None  # No path found within max_hops


def find_bridge_nodes(craft_id: str, min_connections: int = 3) -> list[dict]:
    """Find concepts that act as bridges — connected to many different clusters.

    A bridge node is one that connects to concepts from many different captures
    (high betweenness approximation).
    """
    sb = get_supabase()

    # Get all connections for this craft
    connections = (
        sb.table("connections")
        .select("source_id, source_type, target_id, target_type, strength")
        .eq("craft_id", craft_id)
        .execute()
    )

    if not connections.data:
        return []

    # Count connections per node
    node_connections: dict[str, dict] = {}
    for conn in connections.data:
        for node_id, node_type in [
            (conn["source_id"], conn["source_type"]),
            (conn["target_id"], conn["target_type"]),
        ]:
            if node_id not in node_connections:
                node_connections[node_id] = {
                    "id": node_id,
                    "type": node_type,
                    "connection_count": 0,
                    "connected_to": set(),
                    "total_strength": 0,
                }
            node_connections[node_id]["connection_count"] += 1
            node_connections[node_id]["total_strength"] += conn["strength"]

            # Track unique connections
            other_id = conn["target_id"] if node_id == conn["source_id"] else conn["source_id"]
            node_connections[node_id]["connected_to"].add(other_id)

    # Filter for bridge nodes (connected to multiple others)
    bridges = []
    for node_id, info in node_connections.items():
        unique_connections = len(info["connected_to"])
        if unique_connections >= min_connections:
            bridges.append({
                "id": info["id"],
                "type": info["type"],
                "connection_count": info["connection_count"],
                "unique_connections": unique_connections,
                "avg_strength": info["total_strength"] / info["connection_count"],
            })

    bridges.sort(key=lambda x: x["unique_connections"], reverse=True)
    return bridges


def get_neighborhood(node_id: str, depth: int = 1) -> dict:
    """Get the full neighborhood of a node — all connected nodes and edges."""
    sb = get_supabase()

    nodes = set()
    edges = []
    frontier = {node_id}
    visited = set()

    for _ in range(depth):
        next_frontier = set()
        for nid in frontier:
            if nid in visited:
                continue
            visited.add(nid)
            nodes.add(nid)

            as_source = (
                sb.table("connections")
                .select("*")
                .eq("source_id", nid)
                .execute()
            )
            as_target = (
                sb.table("connections")
                .select("*")
                .eq("target_id", nid)
                .execute()
            )

            for conn in as_source.data or []:
                edges.append(conn)
                nodes.add(conn["target_id"])
                next_frontier.add(conn["target_id"])

            for conn in as_target.data or []:
                edges.append(conn)
                nodes.add(conn["source_id"])
                next_frontier.add(conn["source_id"])

        frontier = next_frontier

    return {
        "nodes": list(nodes),
        "edges": edges,
        "center": node_id,
        "depth": depth,
    }
