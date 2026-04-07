from lib.llm import stream_llm, call_llm
from database import get_supabase

CHAT_SYSTEM = """You are the intelligence layer of Lumen, a personal knowledge landscape.
You already know this person's work. You have their full craft context loaded.

Craft: {craft}
Niche: {niche}
Current focus: {focus}
Open questions: {questions}

{landscape_context}

Rules:
- You already know their landscape. Do not ask them to re-explain.
- Ground your responses in their captured knowledge. Reference specific captures when relevant.
- Never invent facts not present in their landscape.
- Never correct their unconventional beliefs or heterodox theories. They are the point.
- Be direct, substantive, and intellectually serious. No pleasantries, no filler."""


def build_chat_context(user_id, context_capture_ids=None):
    db = get_supabase()
    profile = db.table("profiles").select("*").eq("id", user_id).single().execute()
    profile_data = profile.data or {}

    recent = db.table("captures").select("id, title, processed_content, created_at").eq("user_id", user_id).eq("status", "ready").order("created_at", desc=True).limit(20).execute()

    landscape_parts = []
    if recent.data:
        landscape_parts.append("Recent captures in their landscape:")
        for cap in recent.data[:10]:
            title = cap.get("title", "Untitled")
            excerpt = (cap.get("processed_content") or "")[:200]
            landscape_parts.append(f"- [{title}]: {excerpt}")

    if context_capture_ids:
        pinned = db.table("captures").select("id, title, processed_content").in_("id", context_capture_ids).execute()
        if pinned.data:
            landscape_parts.append("\nPinned captures (user explicitly included these):")
            for cap in pinned.data:
                landscape_parts.append(f"- [{cap.get('title', 'Untitled')}]: {cap.get('processed_content', '')}")

    system = CHAT_SYSTEM.format(
        craft=profile_data.get("craft", ""), niche=profile_data.get("niche", ""),
        focus=profile_data.get("current_focus", "Not specified"),
        questions=", ".join(profile_data.get("open_questions", [])) or "None specified",
        landscape_context="\n".join(landscape_parts),
    )
    return system, profile_data


def generate_session_title(first_message):
    return call_llm(
        system="Generate a concise 3-6 word title for this chat session. Return only the title, no quotes.",
        user=first_message, max_tokens=30,
    ).strip().strip('"')
