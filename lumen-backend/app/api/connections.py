"""Connection signal endpoint — confirm or dismiss connections."""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from lib.clients import get_supabase

router = APIRouter()


class SignalRequest(BaseModel):
    signal: str  # "confirmed" or "dismissed"


@router.post("/{connection_id}/signal")
async def signal_connection(connection_id: str, body: SignalRequest):
    if body.signal not in ("confirmed", "dismissed"):
        raise HTTPException(400, "Signal must be 'confirmed' or 'dismissed'")

    sb = get_supabase()

    # Verify connection exists
    conn = sb.table("connections").select("*").eq("id", connection_id).single().execute()
    if not conn.data:
        raise HTTPException(404, "Connection not found")

    update_data = {"user_signal": body.signal}

    if body.signal == "confirmed":
        update_data["committed"] = True
        update_data["expires_at"] = None
    elif body.signal == "dismissed":
        # Log dismissed signal for user model learning
        try:
            craft_id = conn.data["craft_id"]
            craft = sb.table("crafts").select("user_id").eq("id", craft_id).single().execute()
            if craft.data:
                user_id = craft.data["user_id"]
                # Upsert user_model with dismissed signal
                existing = sb.table("user_model").select("*").eq("user_id", user_id).execute()
                if existing.data:
                    signals = existing.data[0].get("interaction_signals", {})
                    dismissed = signals.get("dismissed_connections", [])
                    dismissed.append({
                        "connection_id": connection_id,
                        "connection_type": conn.data.get("connection_type"),
                    })
                    signals["dismissed_connections"] = dismissed[-50:]  # Keep last 50
                    sb.table("user_model").update({"interaction_signals": signals}).eq("user_id", user_id).execute()
                else:
                    sb.table("user_model").insert({
                        "user_id": user_id,
                        "interaction_signals": {"dismissed_connections": [{"connection_id": connection_id}]},
                    }).execute()
        except Exception:
            pass  # Non-critical — don't fail the signal

    sb.table("connections").update(update_data).eq("id", connection_id).execute()

    return {"success": True}
