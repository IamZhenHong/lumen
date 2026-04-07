"""
Scheduled power function execution.
Usage: python jobs/scheduler.py <coherence|articulation|edge|encounter|all>
"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from database import get_supabase


def get_all_user_ids():
    return [r["id"] for r in get_supabase().table("profiles").select("id").execute().data]


def run_coherence_job():
    from agents.synthesis_agent import detect_coherence
    print("Running coherence detection...")
    for uid in get_all_user_ids():
        try:
            insights = detect_coherence(uid)
            print(f"  User {uid[:8]}...: {len(insights)} insights")
        except Exception as e:
            print(f"  User {uid[:8]}... ERROR: {e}")


def run_articulation_job():
    from agents.articulation_agent import detect_articulation
    print("Running articulation detection...")
    for uid in get_all_user_ids():
        try:
            result = detect_articulation(uid)
            print(f"  User {uid[:8]}...: {'found' if result else 'none'}")
        except Exception as e:
            print(f"  User {uid[:8]}... ERROR: {e}")


def run_edge_job():
    from agents.edge_agent import detect_edge
    print("Running edge detection...")
    for uid in get_all_user_ids():
        try:
            gaps = detect_edge(uid)
            print(f"  User {uid[:8]}...: {len(gaps) if gaps else 0} gaps")
        except Exception as e:
            print(f"  User {uid[:8]}... ERROR: {e}")


def run_encounter_job():
    from agents.encounter_agent import find_encounter
    print("Running illuminating encounter...")
    for uid in get_all_user_ids():
        try:
            result = find_encounter(uid)
            print(f"  User {uid[:8]}...: {'found' if result else 'none'}")
        except Exception as e:
            print(f"  User {uid[:8]}... ERROR: {e}")


JOBS = {"coherence": run_coherence_job, "articulation": run_articulation_job, "edge": run_edge_job, "encounter": run_encounter_job}

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(f"Usage: python {sys.argv[0]} <{'|'.join(JOBS)}|all>")
        sys.exit(1)
    job = sys.argv[1]
    if job == "all":
        for fn in JOBS.values():
            fn()
    elif job in JOBS:
        JOBS[job]()
    else:
        print(f"Unknown job: {job}")
        sys.exit(1)
