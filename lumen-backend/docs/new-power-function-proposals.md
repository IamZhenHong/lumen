# New Power Function Proposals

Three additional power functions that emerged from building the core five.

---

## 1. THE TENSION DETECTOR

### What it is
Surfaces contradictions or tensions within the user's own thinking. Not errors — productive tensions where the user holds two conflicting beliefs that could generate creative insight if made explicit.

### Why it emerged
While building the bridge detector, I noticed the `contradicts` connection type exists in the schema but nothing specifically looks for contradictions. The sample data contains a natural tension: "Network effects in B2B are overrated" vs. the implicit assumption in several other captures that distribution and network dynamics are central to B2B success.

### How it would work
1. For each pair of high-importance concepts, compute semantic similarity
2. Pass pairs with moderate similarity (0.5-0.7) to Claude — these are "related but not the same"
3. Claude evaluates: "Do these two ideas contain a productive tension? Is the user holding contradictory positions without realizing it?"
4. Only surface when the tension is genuinely productive (could lead to synthesis) not trivially contradictory

### Claude prompt sketch
```
These two ideas from the user's knowledge landscape are related but potentially in tension:

Idea A: {concept + context}
Idea B: {concept + context}

Is there a productive tension here — two positions the user holds that are genuinely at odds?
If yes: name the tension precisely and suggest what resolving it might reveal.
If no (just different angles on the same thing): return null.
```

### Expected value
High. Productive tensions are where original thinking happens. Most knowledge tools only find agreement/similarity.

### Schedule
Weekly, alongside articulation detection.

---

## 2. THE EVOLUTION TRACKER

### What it is
Detects how the user's thinking on a specific topic has changed over time. Not just "you mentioned X before" — but "your position on X has shifted from A to B, and here's the trajectory."

### Why it emerged
While building the articulation function's chronological analysis, I realized the captures contain an arc: the user's view of "enterprise sales" evolved from "convince them the new way is better" (early captures) to "find people already in pain from the old way" (later captures). This shift is invisible unless you read everything chronologically — which is exactly what the system can do.

### How it would work
1. Identify recurring concepts (concepts that appear across 4+ captures spanning 3+ weeks)
2. For each recurring concept, extract the user's stance/framing at each appearance (chronologically)
3. Claude evaluates: "Has this person's thinking evolved? What changed?"
4. Surface as an evolution card: "Your thinking on {concept} has shifted: you started with X but now lean toward Y"

### Expected value
Very high. Most people don't notice their own intellectual evolution. Showing them the trajectory validates their learning and helps them own the new position more confidently.

### Schedule
Monthly. Needs enough time to accumulate meaningful evolution.

---

## 3. THE SYNTHESIS PROMPT

### What it is
Instead of passively surfacing connections, generates a specific writing/thinking prompt that uses 3-4 of the user's existing captures as raw material. The prompt is designed to push the user to articulate something they haven't yet written down.

### Why it emerged
All five power functions surface insights to the user — but none of them ask the user to generate new knowledge. The captures are inputs; the power functions are analysis; but there's no output loop. A synthesis prompt closes the loop: "Based on these four things you've captured, write about X."

### How it would work
1. Identify a cluster of 3-4 related captures that span time and type (not all notes, not all from the same week)
2. Identify the gap — what connecting thread would tie these together that the user hasn't written yet
3. Generate a specific, actionable prompt: "You've captured [A], [B], [C], and [D]. What's the principle that connects all four? Write it in 2-3 sentences."
4. The user's response becomes a new capture — which then triggers bridge detection, completing the loop

### Expected value
Highest of the three proposals. This is the only function that generates user output rather than system output. It turns Lumen from a knowledge mirror into a thinking tool.

### Schedule
2-3 times per week, when enough unconnected material has accumulated.

### Implementation priority
**Implement this one first.** It's the closest to the core product thesis (the system helps the user think, not just organizes) and it creates a positive feedback loop with all existing power functions.
