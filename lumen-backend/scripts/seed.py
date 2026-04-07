"""Seed script — populate the database with realistic sample data.

Idempotent: safe to run multiple times.
Inserts craft, 15 captures, concepts, and embeddings.
"""
import sys
import os
import uuid
from datetime import datetime, timedelta

# Add project root to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from lib.config import SUPABASE_URL, SUPABASE_SERVICE_KEY
from lib.clients import get_supabase
from lib.embeddings import embed_text, embed_texts
from lib.llm import call_llm_json

# Fixed values for idempotency
SEED_EMAIL = "seed@lumen.dev"
SEED_CRAFT_ID = "00000000-0000-0000-0000-000000000010"

CAPTURES = [
    {
        "raw_content": "Figma succeeded by removing the design expertise requirement entirely. Not by making design easier — by making the expertise requirement disappear.",
        "user_type": "reference",
        "days_ago": 56,
    },
    {
        "raw_content": "Enterprise buyers don't evaluate products the same way SMB buyers do. SMB: does this solve my problem? Enterprise: does adopting this require my team to change how they work?",
        "user_type": "note",
        "days_ago": 42,
    },
    {
        "raw_content": "The innovator's dilemma applied to sales: your strongest product advocates are often the worst enterprise champions because they adopted early precisely because they were willing to change.",
        "user_type": "reflection",
        "days_ago": 35,
    },
    {
        "raw_content": "Notion's PLG motion worked because it required individual behaviour change, not organisational behaviour change. One person could adopt it without asking permission.",
        "user_type": "reference",
        "days_ago": 28,
    },
    {
        "raw_content": "Network effects in B2B are overrated. What matters is switching cost after adoption, not before.",
        "user_type": "note",
        "days_ago": 28,
    },
    {
        "raw_content": "The cost of behaviour change is always underestimated in enterprise sales forecasts. We keep confusing 'they love the demo' with 'they will change how they work.'",
        "user_type": "reflection",
        "days_ago": 21,
    },
    {
        "raw_content": "Crossing the chasm is really about finding buyers who are already in pain from the old way. Not convincing people the new way is better.",
        "user_type": "reference",
        "days_ago": 21,
    },
    {
        "raw_content": "Our best customers all share one trait: they were already doing a manual version of what we automate. We didn't change their behaviour. We replaced a painful step.",
        "user_type": "note",
        "days_ago": 14,
    },
    {
        "raw_content": "Distribution is upstream of product. Most B2B startups solve the wrong problem first.",
        "user_type": "inspiration",
        "days_ago": 14,
    },
    {
        "raw_content": "Conway's Law: systems reflect the communication structure of the organisations that build them. Applies to products too — your product reflects how your team thinks.",
        "user_type": "reference",
        "days_ago": 10,
    },
    {
        "raw_content": "Churn is always a product-market fit problem in disguise. If people leave, the promise and the reality diverged somewhere.",
        "user_type": "note",
        "days_ago": 8,
    },
    {
        "raw_content": "The job-to-be-done framework misses something: people also hire products to signal identity. Enterprise buyers hire products to signal competence to their CFO.",
        "user_type": "reflection",
        "days_ago": 6,
    },
    {
        "raw_content": "Sequoia's memo on adapting to endurance: the companies that survive downturns are the ones with the lowest cost of customer success, not the highest NPS.",
        "user_type": "reference",
        "days_ago": 4,
    },
    {
        "raw_content": "Why do we keep pitching to champions when the blocker is always the economic buyer? We are optimising the wrong relationship.",
        "user_type": "note",
        "days_ago": 2,
    },
    {
        "raw_content": "Stripe's secret was not the API. It was removing the need for a business bank account to accept payments. They eliminated a prerequisite, not just friction.",
        "user_type": "reference",
        "days_ago": 1,
    },
]


def seed():
    sb = get_supabase()
    now = datetime.utcnow()

    print("=== Lumen Seed Script ===\n")

    # 1. Create or verify user
    print("1. Checking user...")
    existing_user = sb.table("users").select("id").eq("email", SEED_EMAIL).execute()
    if existing_user.data:
        user_id = existing_user.data[0]["id"]
        print(f"   User already exists: {user_id}")
    else:
        # Create auth user (Supabase trigger auto-inserts into public.users)
        import httpx
        res = httpx.post(
            f"{SUPABASE_URL}/auth/v1/admin/users",
            headers={
                "apikey": SUPABASE_SERVICE_KEY,
                "Authorization": f"Bearer {SUPABASE_SERVICE_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "email": SEED_EMAIL,
                "password": "seed-password-123",
                "email_confirm": True,
            },
        )
        if res.status_code not in (200, 201):
            print(f"   Error creating auth user: {res.status_code}: {res.text}")
            return
        user_id = res.json()["id"]
        print(f"   Created seed user: {user_id}")

    # 2. Create or verify craft
    print("2. Checking craft...")
    existing_craft = sb.table("crafts").select("id").eq("id", SEED_CRAFT_ID).execute()
    if not existing_craft.data:
        sb.table("crafts").insert({
            "id": SEED_CRAFT_ID,
            "user_id": user_id,
            "name": "Entrepreneurship",
            "niche": "B2B SaaS for creative professionals",
            "current_focus": "Understanding why strong SMB users churn at enterprise",
            "open_questions": [
                "Why does behaviour change cost more than product value?",
                "What makes enterprise buyers different from SMB buyers?",
                "How did Figma cross the enterprise chasm?",
            ],
            "domain_context": "Building a B2B SaaS product that has strong SMB traction but struggles with enterprise adoption. The core challenge is understanding why users who love the product individually fail to champion it organizationally.",
        }).execute()
        print("   Created craft: Entrepreneurship")
    else:
        print("   Craft already exists")

    # 3. Seed captures
    print("3. Seeding captures...")
    existing_captures = (
        sb.table("captures")
        .select("id")
        .eq("craft_id", SEED_CRAFT_ID)
        .execute()
    )

    if existing_captures.data and len(existing_captures.data) >= 15:
        print(f"   {len(existing_captures.data)} captures already exist, skipping")
    else:
        # Delete existing captures for clean re-seed
        if existing_captures.data:
            for cap in existing_captures.data:
                sb.table("concepts").delete().eq("capture_id", cap["id"]).execute()
            sb.table("captures").delete().eq("craft_id", SEED_CRAFT_ID).execute()
            print("   Cleaned existing captures for re-seed")

        # Generate embeddings for all captures in batch
        print("   Embedding all captures...")
        capture_texts = [c["raw_content"] for c in CAPTURES]
        capture_embeddings = embed_texts(capture_texts)

        capture_ids = []
        for i, capture_data in enumerate(CAPTURES):
            capture_id = str(uuid.uuid4())
            capture_ids.append(capture_id)
            created_at = (now - timedelta(days=capture_data["days_ago"])).isoformat()

            sb.table("captures").insert({
                "id": capture_id,
                "user_id": user_id,
                "craft_id": SEED_CRAFT_ID,
                "raw_content": capture_data["raw_content"],
                "processed_content": capture_data["raw_content"],
                "source_type": "text",
                "user_type": capture_data["user_type"],
                "title": capture_data["raw_content"][:60] + "...",
                "embedding": capture_embeddings[i],
                "status": "active",
                "committed": True,
                "created_at": created_at,
            }).execute()
            print(f"   [{i+1}/15] Inserted capture: {capture_data['raw_content'][:50]}...")

        # 4. Extract and seed concepts for each capture
        print("\n4. Extracting concepts...")
        all_concept_texts = []
        all_concept_metadata = []

        for i, capture_data in enumerate(CAPTURES):
            print(f"   [{i+1}/15] Extracting concepts...")
            try:
                result = call_llm_json(
                    "You extract key concepts from knowledge captures about B2B SaaS entrepreneurship.",
                    f"""Extract 2-4 key concepts from this capture:

"{capture_data['raw_content']}"

Return JSON:
{{"concepts": [{{"name": "concept name", "description": "one sentence", "importance_score": 0.5}}]}}"""
                )
                for concept in result.get("concepts", []):
                    all_concept_texts.append(f"{concept['name']}: {concept['description']}")
                    all_concept_metadata.append({
                        "capture_id": capture_ids[i],
                        "name": concept["name"],
                        "description": concept["description"],
                        "importance_score": concept.get("importance_score", 0.5),
                    })
            except Exception as e:
                print(f"   Warning: concept extraction failed for capture {i+1}: {e}")

        # Batch embed all concepts
        if all_concept_texts:
            print(f"\n   Embedding {len(all_concept_texts)} concepts...")
            concept_embeddings = embed_texts(all_concept_texts)

            print("   Inserting concepts...")
            for j, meta in enumerate(all_concept_metadata):
                sb.table("concepts").insert({
                    "capture_id": meta["capture_id"],
                    "craft_id": SEED_CRAFT_ID,
                    "name": meta["name"],
                    "description": meta["description"],
                    "importance_score": meta["importance_score"],
                    "embedding": concept_embeddings[j],
                }).execute()
            print(f"   Inserted {len(all_concept_metadata)} concepts")

    # 5. Verify
    print("\n5. Verification:")
    caps = sb.table("captures").select("id", count="exact").eq("craft_id", SEED_CRAFT_ID).execute()
    concepts = sb.table("concepts").select("id", count="exact").eq("craft_id", SEED_CRAFT_ID).execute()
    print(f"   Captures: {caps.count}")
    print(f"   Concepts: {concepts.count}")

    # Verify embeddings
    caps_with_emb = (
        sb.table("captures")
        .select("id, embedding")
        .eq("craft_id", SEED_CRAFT_ID)
        .not_.is_("embedding", "null")
        .execute()
    )
    print(f"   Captures with embeddings: {len(caps_with_emb.data or [])}")

    print("\n=== Seed complete ===")
    return SEED_CRAFT_ID


if __name__ == "__main__":
    seed()
