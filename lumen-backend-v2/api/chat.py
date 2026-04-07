import json
from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from auth import get_current_user_id
from database import get_supabase
from models.schemas import ChatSessionCreate, ChatSessionResponse, ChatMessageSend
from agents.chat_agent import build_chat_context, generate_session_title
from lib.llm import stream_llm

router = APIRouter()


@router.post("/sessions", response_model=ChatSessionResponse, status_code=201)
async def create_session(
    body: ChatSessionCreate,
    user_id: str = Depends(get_current_user_id),
):
    db = get_supabase()
    result = db.table("chat_sessions").insert({"user_id": user_id, "title": body.title}).execute()
    return result.data[0]


@router.get("/sessions")
async def list_sessions(user_id: str = Depends(get_current_user_id)):
    db = get_supabase()
    return db.table("chat_sessions").select("*").eq("user_id", user_id).order("updated_at", desc=True).execute().data


@router.get("/sessions/{session_id}/messages")
async def get_messages(session_id: str, user_id: str = Depends(get_current_user_id)):
    db = get_supabase()
    return (
        db.table("chat_messages").select("*")
        .eq("session_id", session_id).eq("user_id", user_id)
        .order("created_at", desc=False).execute().data
    )


@router.post("/sessions/{session_id}/messages")
async def send_message(
    session_id: str,
    body: ChatMessageSend,
    user_id: str = Depends(get_current_user_id),
):
    db = get_supabase()

    db.table("chat_messages").insert({
        "session_id": session_id, "user_id": user_id,
        "role": "user", "content": body.content,
        "context_capture_ids": body.context_capture_ids,
    }).execute()

    history = (
        db.table("chat_messages").select("role, content")
        .eq("session_id", session_id).order("created_at", desc=False).execute()
    )
    messages = [{"role": m["role"], "content": m["content"]} for m in history.data]

    system, _ = build_chat_context(user_id, body.context_capture_ids)

    def generate():
        full_response = ""
        for chunk in stream_llm(system, messages):
            full_response += chunk
            yield f"data: {json.dumps({'token': chunk, 'done': False})}\n\n"

        result = db.table("chat_messages").insert({
            "session_id": session_id, "user_id": user_id,
            "role": "assistant", "content": full_response,
        }).execute()

        yield f"data: {json.dumps({'token': '', 'done': True, 'message_id': result.data[0]['id']})}\n\n"

        if len(messages) <= 2:
            title = generate_session_title(body.content)
            db.table("chat_sessions").update({"title": title, "updated_at": "now()"}).eq("id", session_id).execute()

    return StreamingResponse(generate(), media_type="text/event-stream")
