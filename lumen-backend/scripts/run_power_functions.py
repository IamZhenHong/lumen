"""Run all power functions against the seeded data for evaluation.

This simulates what the scheduled jobs would do.
"""
import sys
import os
import json
import time

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from scripts.seed import SEED_CRAFT_ID, SEED_USER_ID
from lib.clients import get_supabase


def run_bridge_evaluation():
    """Run bridge detection on each capture in sequence, simulating real usage."""
    from lib.power_functions.bridge import detect_bridge

    sb = get_supabase()
    captures = (
        sb.table("captures")
        .select("id, title, created_at")
        .eq("craft_id", SEED_CRAFT_ID)
        .eq("committed", True)
        .order("created_at")
        .execute()
    )

    print("\n=== BRIDGE DETECTION EVALUATION ===\n")
    results = []

    for i, cap in enumerate(captures.data or []):
        print(f"[{i+1}/15] Processing: {cap.get('title', 'Untitled')[:50]}...")
        start = time.time()

        try:
            result = detect_bridge(cap["id"], SEED_CRAFT_ID)
            elapsed = time.time() - start

            if result:
                print(f"  -> CONNECTION FOUND ({elapsed:.1f}s)")
                print(f"     Type: {result.get('connection_type')}")
                print(f"     Strength: {result.get('strength')}")
                print(f"     Reasoning: {result.get('reasoning')}")
                results.append({"capture": cap["title"], "found": True, "result": result, "time": elapsed})
            else:
                print(f"  -> No connection ({elapsed:.1f}s)")
                results.append({"capture": cap["title"], "found": False, "time": elapsed})
        except Exception as e:
            print(f"  -> ERROR: {e}")
            results.append({"capture": cap["title"], "found": False, "error": str(e)})

    found = sum(1 for r in results if r["found"])
    print(f"\nSummary: {found}/{len(results)} bridges found")
    avg_time = sum(r.get("time", 0) for r in results) / max(len(results), 1)
    print(f"Average latency: {avg_time:.1f}s")
    return results


def run_coherence_evaluation():
    """Run both coherence approaches and compare."""
    from lib.power_functions.coherence import detect_coherence_time_windowed, detect_coherence_full_history

    print("\n=== COHERENCE DETECTION EVALUATION ===\n")

    print("Approach A: Time-windowed (2 weeks)...")
    start = time.time()
    windowed = detect_coherence_time_windowed(SEED_CRAFT_ID)
    windowed_time = time.time() - start
    print(f"  Found {len(windowed)} insights ({windowed_time:.1f}s)")
    for insight in windowed:
        print(f"  -> {insight['insight'][:100]}...")

    print("\nApproach B: Full history...")
    start = time.time()
    full = detect_coherence_full_history(SEED_CRAFT_ID)
    full_time = time.time() - start
    print(f"  Found {len(full)} insights ({full_time:.1f}s)")
    for insight in full:
        print(f"  -> {insight['insight'][:100]}...")

    return {"windowed": windowed, "full_history": full}


def run_articulation_evaluation():
    """Run articulation detection."""
    from lib.power_functions.articulation import detect_articulation

    print("\n=== ARTICULATION DETECTION EVALUATION ===\n")
    start = time.time()
    result = detect_articulation(SEED_CRAFT_ID)
    elapsed = time.time() - start

    if result:
        print(f"Articulation found ({elapsed:.1f}s):")
        print(f"  Question: {result.get('unnamed_question')}")
        print(f"  Formal name: {result.get('formal_name')}")
        print(f"  Literature: {result.get('literature_hint')}")
        print(f"  Confidence: {result.get('confidence')}")
    else:
        print(f"No articulation found ({elapsed:.1f}s)")

    return result


def run_edge_evaluation():
    """Run edge detection."""
    from lib.power_functions.edge import detect_edge

    print("\n=== EDGE DETECTION EVALUATION ===\n")
    start = time.time()
    result = detect_edge(SEED_CRAFT_ID)
    elapsed = time.time() - start

    if result:
        print(f"Found {len(result)} gaps ({elapsed:.1f}s):")
        for gap in result:
            print(f"  -> {gap['name']}")
            print(f"     Why: {gap['why_it_matters']}")
            print(f"     Start: {gap['starter_question']}")
    else:
        print(f"No gaps found ({elapsed:.1f}s)")

    return result


def run_encounter_evaluation():
    """Run illuminating encounter."""
    from lib.power_functions.illuminating_encounter import find_encounter

    print("\n=== ILLUMINATING ENCOUNTER EVALUATION ===\n")
    start = time.time()
    result = find_encounter(SEED_CRAFT_ID)
    elapsed = time.time() - start

    if result:
        concept = result.get("concept", {})
        print(f"Encounter found ({elapsed:.1f}s):")
        print(f"  Concept: {concept.get('name')}")
        print(f"  Domain: {concept.get('domain')}")
        print(f"  Score: {result.get('score')}")
        print(f"  Framing: {result.get('framing')}")
    else:
        print(f"No encounter found ({elapsed:.1f}s)")

    return result


def run_all():
    """Run all power function evaluations."""
    print("=" * 60)
    print("LUMEN POWER FUNCTIONS — FULL EVALUATION")
    print("=" * 60)

    results = {}

    results["bridge"] = run_bridge_evaluation()
    results["coherence"] = run_coherence_evaluation()
    results["articulation"] = run_articulation_evaluation()
    results["edge"] = run_edge_evaluation()
    results["encounter"] = run_encounter_evaluation()

    print("\n" + "=" * 60)
    print("EVALUATION COMPLETE")
    print("=" * 60)

    return results


if __name__ == "__main__":
    if len(sys.argv) > 1:
        func_name = sys.argv[1]
        funcs = {
            "bridge": run_bridge_evaluation,
            "coherence": run_coherence_evaluation,
            "articulation": run_articulation_evaluation,
            "edge": run_edge_evaluation,
            "encounter": run_encounter_evaluation,
        }
        if func_name in funcs:
            funcs[func_name]()
        else:
            print(f"Unknown function: {func_name}")
            print(f"Available: {', '.join(funcs.keys())}")
    else:
        run_all()
