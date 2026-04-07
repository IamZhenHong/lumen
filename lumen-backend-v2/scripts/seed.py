"""Seed script for development. Usage: python scripts/seed.py"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from database import get_supabase
from lib.embeddings import embed_texts

SEED_USER_ID = None  # Set to your Supabase auth user ID

SAMPLE_CAPTURES = [
    "The best distributed systems don't eliminate failure — they make failure cheap. This is why retry budgets matter more than retry logic.",
    "Reading about how ant colonies solve the traveling salesman problem. No individual ant knows the global solution, but stigmergic traces create one.",
    "Interesting tension: the more observable a system becomes, the more its behavior changes under observation. Heisenberg for infrastructure.",
    "Conway's Law keeps showing up in unexpected places. The API boundaries between our teams' services mirror the communication patterns in our org chart.",
    "Technical debt is really epistemic debt — it's not that the code is bad, it's that the understanding embedded in the code no longer matches reality.",
]

def seed():
    if not SEED_USER_ID:
        print("Set SEED_USER_ID in this script to your Supabase auth user ID")
        return
    db = get_supabase()
    print(f"Seeding for user {SEED_USER_ID}...")
    profile = db.table("profiles").select("id").eq("id", SEED_USER_ID).execute()
    if not profile.data:
        db.table("profiles").insert({
            "id": SEED_USER_ID, "craft": "software architecture", "niche": "distributed systems",
            "current_focus": "building resilient microservice architectures",
            "open_questions": ["How do you balance consistency and availability in practice?"],
        }).execute()
        print("  Created profile")
    embeddings = embed_texts(SAMPLE_CAPTURES)
    for i, (content, emb) in enumerate(zip(SAMPLE_CAPTURES, embeddings)):
        result = db.table("captures").insert({
            "user_id": SEED_USER_ID, "type": "text", "raw_content": content,
            "processed_content": content, "title": f"Seed capture {i+1}",
            "category": "note", "status": "ready", "embedding": emb,
        }).execute()
        print(f"    Capture {i+1}: {result.data[0]['id'][:8]}...")
    print("Done!")

if __name__ == "__main__":
    seed()
