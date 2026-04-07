from collections import deque
from database import get_supabase


def find_reachable_concepts(concept_id, max_hops=2):
    db = get_supabase()
    visited = {concept_id}
    result = []
    queue = deque([(concept_id, 0)])
    while queue:
        current_id, depth = queue.popleft()
        if depth >= max_hops:
            continue
        connections = db.table("connections").select("source_capture_id, target_capture_id, connection_type, strength").or_(f"source_capture_id.eq.{current_id},target_capture_id.eq.{current_id}").execute()
        for conn in connections.data:
            neighbor = conn["target_capture_id"] if conn["source_capture_id"] == current_id else conn["source_capture_id"]
            if neighbor not in visited:
                visited.add(neighbor)
                result.append({"id": neighbor, "connection_type": conn["connection_type"], "strength": conn["strength"], "hops": depth + 1})
                queue.append((neighbor, depth + 1))
    return result


def find_shortest_path(start_id, end_id, max_hops=5):
    db = get_supabase()
    visited = {start_id}
    queue = deque([(start_id, [start_id])])
    while queue:
        current_id, path = queue.popleft()
        if len(path) > max_hops:
            continue
        connections = db.table("connections").select("source_capture_id, target_capture_id").or_(f"source_capture_id.eq.{current_id},target_capture_id.eq.{current_id}").execute()
        for conn in connections.data:
            neighbor = conn["target_capture_id"] if conn["source_capture_id"] == current_id else conn["source_capture_id"]
            if neighbor == end_id:
                return path + [neighbor]
            if neighbor not in visited:
                visited.add(neighbor)
                queue.append((neighbor, path + [neighbor]))
    return None


def find_bridge_nodes(user_id, min_connections=3):
    db = get_supabase()
    connections = db.table("connections").select("source_capture_id, target_capture_id, strength").eq("user_id", user_id).execute()
    if not connections.data:
        return []
    node_connections = {}
    for conn in connections.data:
        node_connections.setdefault(conn["source_capture_id"], []).append(conn)
        node_connections.setdefault(conn["target_capture_id"], []).append(conn)
    bridges = []
    for node_id, conns in node_connections.items():
        if len(conns) >= min_connections:
            unique = set()
            total = 0
            for c in conns:
                unique.add(c["target_capture_id"] if c["source_capture_id"] == node_id else c["source_capture_id"])
                total += c.get("strength", 0)
            bridges.append({"id": node_id, "connection_count": len(conns), "unique_connections": len(unique), "avg_strength": total / len(conns)})
    bridges.sort(key=lambda x: x["connection_count"], reverse=True)
    return bridges


def get_neighborhood(node_id, depth=1):
    db = get_supabase()
    nodes = {node_id}
    edges = []
    queue = deque([(node_id, 0)])
    visited = {node_id}
    while queue:
        current_id, d = queue.popleft()
        if d >= depth:
            continue
        connections = db.table("connections").select("id, source_capture_id, target_capture_id, connection_type, strength, reasoning").or_(f"source_capture_id.eq.{current_id},target_capture_id.eq.{current_id}").execute()
        for conn in connections.data:
            edges.append(conn)
            neighbor = conn["target_capture_id"] if conn["source_capture_id"] == current_id else conn["source_capture_id"]
            nodes.add(neighbor)
            if neighbor not in visited:
                visited.add(neighbor)
                queue.append((neighbor, d + 1))
    return {"nodes": list(nodes), "edges": edges}
