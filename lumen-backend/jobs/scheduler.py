"""Background job scheduler for power functions.

In production, this would use Inngest, Celery, or APScheduler.
For this implementation, we use a simple approach that can be triggered
via API endpoints or cron jobs.

Each job is idempotent and checks for minimum data thresholds before running.
"""
import sys
import os
from datetime import datetime

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from lib.clients import get_supabase


def get_all_active_crafts() -> list[dict]:
    """Get all crafts that have active captures."""
    sb = get_supabase()
    crafts = sb.table("crafts").select("id, user_id, name").execute()
    return crafts.data or []


def run_coherence_job():
    """Daily coherence detection — runs at 2am.

    Cron: 0 2 * * *
    """
    print(f"[{datetime.utcnow().isoformat()}] Running coherence detection...")
    from lib.power_functions.coherence import detect_coherence_full_history

    for craft in get_all_active_crafts():
        try:
            results = detect_coherence_full_history(craft["id"])
            print(f"  Craft '{craft['name']}': {len(results)} insights found")
        except Exception as e:
            print(f"  Craft '{craft['name']}': ERROR — {e}")


def run_articulation_job():
    """Weekly articulation detection — runs Monday 6am.

    Cron: 0 6 * * 1
    """
    print(f"[{datetime.utcnow().isoformat()}] Running articulation detection...")
    from lib.power_functions.articulation import detect_articulation

    for craft in get_all_active_crafts():
        try:
            result = detect_articulation(craft["id"])
            status = "found" if result else "none"
            print(f"  Craft '{craft['name']}': {status}")
        except Exception as e:
            print(f"  Craft '{craft['name']}': ERROR — {e}")


def run_edge_job():
    """Bi-weekly edge detection — runs Wednesday 8am.

    Cron: 0 8 * * 3 (every Wednesday, effectively bi-weekly via internal check)
    """
    print(f"[{datetime.utcnow().isoformat()}] Running edge detection...")
    from lib.power_functions.edge import detect_edge

    for craft in get_all_active_crafts():
        try:
            result = detect_edge(craft["id"])
            count = len(result) if result else 0
            print(f"  Craft '{craft['name']}': {count} gaps found")
        except Exception as e:
            print(f"  Craft '{craft['name']}': ERROR — {e}")


def run_encounter_job():
    """Illuminating encounter — runs Tuesday and Friday 7am.

    Cron: 0 7 * * 2,5
    """
    print(f"[{datetime.utcnow().isoformat()}] Running illuminating encounter...")
    from lib.power_functions.illuminating_encounter import find_encounter

    for craft in get_all_active_crafts():
        try:
            result = find_encounter(craft["id"])
            status = f"found: {result['concept']['name']}" if result else "none"
            print(f"  Craft '{craft['name']}': {status}")
        except Exception as e:
            print(f"  Craft '{craft['name']}': ERROR — {e}")


def run_all_jobs():
    """Run all scheduled jobs (for testing)."""
    run_coherence_job()
    run_articulation_job()
    run_edge_job()
    run_encounter_job()


if __name__ == "__main__":
    import sys
    if len(sys.argv) > 1:
        job = sys.argv[1]
        jobs = {
            "coherence": run_coherence_job,
            "articulation": run_articulation_job,
            "edge": run_edge_job,
            "encounter": run_encounter_job,
            "all": run_all_jobs,
        }
        if job in jobs:
            jobs[job]()
        else:
            print(f"Unknown job: {job}")
    else:
        run_all_jobs()
