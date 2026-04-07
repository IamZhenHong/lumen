from typing import TypedDict
from langgraph.graph import StateGraph, END
from agents.nodes.router import detect_capture_type
from agents.nodes.extractors import extract_text, extract_url
from agents.nodes.embedder import embed_capture
from agents.nodes.concepts import identify_concepts, dedup_and_store_concepts
from agents.nodes.connections import detect_connections
from database import get_supabase


class CaptureState(TypedDict):
    capture_id: str
    user_id: str
    raw_content: str
    capture_type: str
    processed_content: str | None
    title: str | None
    category: str | None
    source: str | None
    domain: str | None
    embedding: list[float] | None
    concepts: list[dict] | None
    connections: list[dict] | None
    craft_context: dict
    error: str | None


def route_node(state: CaptureState) -> CaptureState:
    detected = detect_capture_type(state["raw_content"])
    return {**state, "capture_type": detected}


def _build_craft_str(ctx: dict) -> str:
    parts = []
    if ctx.get("craft"):
        parts.append(f"Craft: {ctx['craft']}")
    if ctx.get("niche"):
        parts.append(f"Niche: {ctx['niche']}")
    if ctx.get("current_focus"):
        parts.append(f"Current focus: {ctx['current_focus']}")
    if ctx.get("open_questions"):
        parts.append(f"Open questions: {', '.join(ctx['open_questions'])}")
    return "\n".join(parts) if parts else "No craft context available"


def extract_node(state: CaptureState) -> CaptureState:
    db = get_supabase()
    db.table("captures").update({"status": "processing"}).eq("id", state["capture_id"]).execute()
    craft_str = _build_craft_str(state["craft_context"])

    if state["capture_type"] == "url":
        result = extract_url(state["raw_content"], craft_str)
    else:
        result = extract_text(state["raw_content"], craft_str)

    return {
        **state,
        "processed_content": result.get("processed_content", state["raw_content"]),
        "title": result.get("title"), "category": result.get("category", "uncategorized"),
        "source": result.get("source"), "domain": result.get("domain"),
    }


def embed_node(state: CaptureState) -> CaptureState:
    content = state["processed_content"] or state["raw_content"]
    embedding = embed_capture(content)
    db = get_supabase()
    db.table("captures").update({"embedding": embedding}).eq("id", state["capture_id"]).execute()
    return {**state, "embedding": embedding}


def concept_node(state: CaptureState) -> CaptureState:
    content = state["processed_content"] or state["raw_content"]
    craft_str = _build_craft_str(state["craft_context"])
    concepts = identify_concepts(content, craft_str)
    dedup_and_store_concepts(concepts, state["user_id"], state["capture_id"])
    return {**state, "concepts": concepts}


def connection_node(state: CaptureState) -> CaptureState:
    if not state.get("embedding"):
        return {**state, "connections": []}
    connection = detect_connections(
        state["capture_id"], state["user_id"],
        state["processed_content"] or state["raw_content"],
        state.get("title", ""), state["embedding"], state["craft_context"],
    )
    return {**state, "connections": [connection] if connection else []}


def finalize_node(state: CaptureState) -> CaptureState:
    db = get_supabase()
    db.table("captures").update({
        "status": "ready", "processed_content": state.get("processed_content"),
        "title": state.get("title"), "category": state.get("category", "uncategorized"),
        "source": state.get("source"), "domain": state.get("domain"),
    }).eq("id", state["capture_id"]).execute()
    return state


def build_capture_graph() -> StateGraph:
    graph = StateGraph(CaptureState)
    graph.add_node("route", route_node)
    graph.add_node("extract", extract_node)
    graph.add_node("embed", embed_node)
    graph.add_node("concepts", concept_node)
    graph.add_node("connections", connection_node)
    graph.add_node("finalize", finalize_node)
    graph.set_entry_point("route")
    graph.add_edge("route", "extract")
    graph.add_edge("extract", "embed")
    graph.add_edge("embed", "concepts")
    graph.add_edge("concepts", "connections")
    graph.add_edge("connections", "finalize")
    graph.add_edge("finalize", END)
    return graph.compile()


capture_pipeline = build_capture_graph()
