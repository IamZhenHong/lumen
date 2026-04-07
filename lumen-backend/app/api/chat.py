"""Chat endpoint — context-aware streaming conversation."""
import uuid
from fastapi import APIRouter, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from lib.clients import get_supabase
from lib.llm import stream_llm

router = APIRouter()


class ChatRequest(BaseModel):
    user_id: str
    craft_id: str
    session_id: str | None = None
    message: str
    pinned_capture_ids: list[str] = []


@router.post("")
async def chat(body: ChatRequest):
    sb = get_supabase()

    # Load craft context
    craft = sb.table("crafts").select("*").eq("id", body.craft_id).single().execute()
    craft_data = craft.data

    craft_context = (
        sb.table("craft_context")
        .select("*")
        .eq("craft_id", body.craft_id)
        .execute()
    )

    # Load last 20 captures (titles + concepts only)
    recent_captures = (
        sb.table("captures")
        .select("id, title, user_type, created_at")
        .eq("craft_id", body.craft_id)
        .eq("status", "active")
        .order("created_at", desc=True)
        .limit(20)
        .execute()
    )

    # Load concepts for recent captures
    capture_ids = [c["id"] for c in (recent_captures.data or [])]
    concepts = []
    if capture_ids:
        concepts_result = (
            sb.table("concepts")
            .select("name, capture_id")
            .in_("capture_id", capture_ids)
            .execute()
        )
        concepts = concepts_result.data or []

    # Load pinned captures (full content)
    pinned_content = ""
    if body.pinned_capture_ids:
        pinned = (
            sb.table("captures")
            .select("title, processed_content, raw_content")
            .in_("id", body.pinned_capture_ids)
            .execute()
        )
        for p in pinned.data or []:
            content = p.get("processed_content") or p.get("raw_content", "")
            pinned_content += f"\n--- Pinned: {p.get('title', 'Untitled')} ---\n{content}\n"

    # Build system prompt
    context_parts = []
    for ctx in craft_context.data or []:
        context_parts.append(f"{ctx['context_type']}: {ctx['content']}")

    captures_summary = ""
    for cap in recent_captures.data or []:
        cap_concepts = [c["name"] for c in concepts if c["capture_id"] == cap["id"]]
        concepts_str = ", ".join(cap_concepts) if cap_concepts else "none"
        captures_summary += f"- [{cap.get('user_type', '?')}] {cap.get('title', 'Untitled')} (concepts: {concepts_str})\n"

    system = f"""You are a research partner for someone deeply engaged in their craft.

Craft: {craft_data['name']} — {craft_data.get('niche', '')}
Current focus: {craft_data.get('current_focus', 'Not specified')}
Open questions: {', '.join(craft_data.get('open_questions', []))}

{chr(10).join(context_parts)}

Recent captures in their landscape:
{captures_summary}

{f'Pinned reference material:{pinned_content}' if pinned_content else ''}

You are NOT a generic assistant. You are a thinking partner who knows their knowledge territory.
- Reference specific things they've captured when relevant
- Make connections they might not see
- Push their thinking forward, don't just agree
- Be direct and specific, not vague and encouraging"""

    # Create or load session
    session_id = body.session_id
    messages_history = []

    if session_id:
        # Load existing messages
        msgs = (
            sb.table("messages")
            .select("role, content")
            .eq("session_id", session_id)
            .order("created_at")
            .execute()
        )
        messages_history = [{"role": m["role"], "content": m["content"]} for m in (msgs.data or [])]
    else:
        # Create new session
        session_id = str(uuid.uuid4())
        sb.table("sessions").insert({
            "id": session_id,
            "user_id": body.user_id,
            "craft_id": body.craft_id,
            "status": "active",
            "context_capture_ids": body.pinned_capture_ids,
        }).execute()

    # Add new user message
    messages_history.append({"role": "user", "content": body.message})

    # Save user message
    sb.table("messages").insert({
        "session_id": session_id,
        "role": "user",
        "content": body.message,
    }).execute()

    # Stream response
    def generate():
        full_response = []
        for chunk in stream_llm(system, messages_history):
            full_response.append(chunk)
            yield f"data: {chunk}\n\n"

        # Save assistant message
        assistant_content = "".join(full_response)
        sb.table("messages").insert({
            "session_id": session_id,
            "role": "assistant",
            "content": assistant_content,
        }).execute()

        # Auto-generate title for new sessions
        if not body.session_id:
            try:
                from lib.llm import call_llm
                title = call_llm(
                    "Generate a 3-6 word title for this conversation. Return ONLY the title, nothing else.",
                    f"User: {body.message}\nAssistant: {assistant_content[:500]}",
                    max_tokens=50,
                )
                sb.table("sessions").update({"title": title.strip()}).eq("id", session_id).execute()
            except Exception:
                pass

        yield f"data: [SESSION:{session_id}]\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream")
