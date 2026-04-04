# PITCH_LOG.md — Lumen Marketing Build Log

## Status: COMPLETE

---

## RECOMMENDATION — Read This First

**Strongest landing page: Variation C — "Built for the Obsessed."**

This will be the most polarising pick. The other pages are objectively "more complete" — Page A has the problem section, Page B has the compound chart, Page D has the interactive demo. But C is the one that will make people share it. The research is unanimous: Superhuman, Arc, Aura, Roam — every breakout tool won by filtering hard, not by explaining broadly. Page C filters harder than any other variation. The prose section will get screenshotted and posted on Twitter. The exclusion section ("Not for casual note-takers...") creates the desire that the other pages try to generate through features.

**For conversion, Page D is the strongest.** The interactive demo makes the product tangible. The closing line — "You just saw what Lumen does in ten seconds. Imagine what it does in ten months." — is the best CTA copy across all four pages.

**Ideal strategy:** C for awareness/identity (social, community building). D for conversion (linked from C's CTA). A for content/SEO (problem recognition). B for investors/accelerators (compounding thesis).

**The word Lumen should own: "understanding."** Not "landscape" (too abstract for people who haven't used it). Not "depth" (too vague). "Understanding" is precise, differentiating, and defensible. "They built for storage. We built for understanding." — that's the line that does the most work.

**What's missing:** Real user testimonials. Real product video. Real founder voice. These are execution gaps, not pitch gaps. The copy and design are ready.

---

## Build Log

### Task 0A-0C: Research (Completed)
- Analysed landing pages: Linear, Raycast, Granola, Perplexity, Reflect, Mem, Notion, Arc, Superhuman, Aura
- Researched: YC application tips, a16z pitch guidelines, new category positioning (Sorensen/Stanford)
- Studied founding stories: Notion (Lego metaphor, Sequoia pitch), Roam (compound interest, #RoamCult), Obsidian (community-first bootstrap), Superhuman (own one word, Tesla analogy)
- Key finding: every successful new-category tool won by owning one word and filtering for power users. The mass market followed.
- Saved to: PITCH_RESEARCH.md

### Task 1: Three Pitch Angles (Completed)
- Angle A: "The Understanding Gap" — problem-first, recognition-based
- Angle B: "The Compounding Mind" — long-term value, investor appeal
- Angle C: "Built for the Obsessed" — identity-first, cult energy
- Key decision: recommended layering all three (A opens, B reveals, C closes) rather than choosing one
- Saved to: PITCH_ANGLES.md

### Task 2: Three Full Narratives (Completed)
- Narrative 1: Early user pitch (400-600 words, landing page copy)
- Narrative 2: Accelerator pitch (YC-style, competitive insight + compounding mechanic)
- Narrative 3: Investor one-pager (market → problem → insight → product → business → vision)
- Key decision: kept all three tightly constrained to banned word list (no "revolutionary", "game-changing", etc.)
- Saved to: PITCH_NARRATIVES.md

### Task 3: 20 Tagline Variations (Completed)
- 5 problem-led, 5 identity-led, 5 outcome-led, 5 contrast-led
- Top 3 recommendations by context (landing page, accelerator, social)
- Surprise: "For the person who reads the references at the bottom of the article" (B3) is potentially the most viral — hyper-specific identity signal
- Saved to: TAGLINES.md

### Task 4: Landing Page A — The Understanding Gap (Completed)
- Hero: "Your understanding is deeper than what you can access"
- Three-column problem section, connection card demo moment, three-step how-it-works
- Honest assessment: solid, professional, covers all bases. Could be any good SaaS page though — lacks the distinctive character of C.
- Saved to: pages/landing_a.html

### Task 5: Landing Page B — The Compounding Mind (Completed)
- Hero: "Five years from now, you'll have something that has never existed before"
- SVG compound curve chart, four-stage landscape visualization, contrast table, feature blocks, quote placeholders
- Honest assessment: strongest page for investors. The compound chart does real conceptual work. The contrast table is clean and effective.
- Saved to: pages/landing_b.html

### Task 6: Landing Page C — Built for the Obsessed (Completed)
- Hero: "For people who can't stop." (three words, almost empty above-fold)
- Prose pursuit section, witness section (emotional core), minimal product section, explicit exclusion section
- Honest assessment: this is the best page. The prose section is the strongest copy in the entire project. The restraint of the design communicates more confidence than anything on the other pages. The exclusion section is a risk — but it's the right risk.
- Saved to: pages/landing_c.html

### Task 7: Landing Page D — The Demo Moment (Completed)
- Simulated capture and connection demo in pure HTML/CSS/JS
- Processing animation → capture card → connection card sequence
- "What you saw" → "What it means at scale" feature explanation
- Honest assessment: the demo works well as a simulation. The closing line is the best single piece of copy: "You just saw what Lumen does in ten seconds. Imagine what it does in ten months." But the demo only truly lands if the user believes the simulation represents reality — which is why a real product video would be transformative.
- Saved to: pages/landing_d.html

### Task 8: Accelerator One-Pager (Completed)
- Light background (#F5F2EE) for readability
- Clean serif text, professional document format
- Covers: problem, insight, product (five power functions named), market, business model (two tiers with pricing), what's built, what's needed
- Key decision: included actual MVP details (FastAPI, Supabase, Claude API) — YC wants to see you've built something real
- Saved to: pages/accelerator_onepager.html

### Task 9: Master Index (Completed)
- Links to all four landing pages with iframe previews
- Links to accelerator one-pager
- All three narratives with expandable full text
- All 20 taglines organized by group with winners highlighted
- Top-3 tagline picks displayed as cards
- Pitch recommendation at top (the first thing you read)
- Saved to: index.html

---

## Files Created

| File | Description |
|------|-------------|
| `marketing/index.html` | Master index — start here |
| `marketing/PITCH_LOG.md` | This file |
| `marketing/PITCH_RESEARCH.md` | All research findings |
| `marketing/PITCH_ANGLES.md` | Three pitch angles developed |
| `marketing/PITCH_NARRATIVES.md` | Three full pitch narratives |
| `marketing/TAGLINES.md` | 20 tagline variations with recommendations |
| `marketing/pages/landing_a.html` | Landing Page A — The Understanding Gap |
| `marketing/pages/landing_b.html` | Landing Page B — The Compounding Mind |
| `marketing/pages/landing_c.html` | Landing Page C — Built for the Obsessed |
| `marketing/pages/landing_d.html` | Landing Page D — The Demo Moment |
| `marketing/pages/accelerator_onepager.html` | Accelerator application one-pager |

---

## Honest Assessment

The pitch is ready. The copy is the strongest asset — it was written for intelligent sceptics, not for people who need to be sold. The design is consistent and restraint was maintained throughout (especially on Page C, which is deliberately almost empty).

Three things would make this significantly better:
1. **Real user quotes** replacing the placeholder testimonials
2. **A 15-second product video** showing the actual connection moment
3. **A founder letter** — one paragraph explaining why this matters personally

These are not things marketing copy can solve. They require the product and the founder.

The one thing I'd change if starting over: I'd build Page C first and let it set the tone for everything else. The other pages are good — but C is the one that captures what makes Lumen different from every other tool in this space. It's not trying to be for everyone. And that is exactly what makes it compelling for the right person.
