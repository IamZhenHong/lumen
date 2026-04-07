# Lumen UI/UX Build Log

## Task 0: Visual Reference Research
**Status:** Complete
**Time:** Delegated to background research agent while building began.
**Findings:** Documented in UIUX_RESEARCH.md. Key insight: the strongest dark UIs (Linear, Raycast, Aura) succeed through restraint — hierarchy via weight and spacing, not colour. Lumen's single-accent approach is validated by every reference studied.

## Task 1: Dark Theme Colour Variations
**Status:** Complete
**Built:** Three CSS custom property theme files in `src/themes/`
**Assessment:**
- **Midnight (A):** The correct choice. Warm near-black with amber creates exactly the "studio at 11pm" feeling. The warmth is subtle but essential — it makes the screen feel inhabited rather than empty. Weakness: without the amber punctuation, extended sessions could feel monotonous.
- **Deep Forest (B):** Surprisingly pleasant. The sage green accent has a living quality that amber lacks. However, it shifts the metaphor from "intellectual workshop" toward "natural retreat," which doesn't serve the product's positioning as well. The green is also less distinctive as a hierarchy signal — amber reads immediately as "this matters," green reads as "this is alive."
- **Obsidian (C):** Technically clean but emotionally cold. The indigo accent is beautiful in isolation but creates a clinical feeling that works against the intimacy Lumen needs. This would be excellent for a monitoring tool. It is wrong for a thinking space.
**Recommendation:** Midnight (A). Not close.

## Task 2: Capture Input Variations
**Status:** Complete
**Built:** Three variations in `src/components/variations/capture/`
**Assessment:**
- **Minimal bar (A):** The right default. Lowest cognitive overhead. It says "I'm here when you need me" and nothing more. The expand-on-focus behaviour creates a natural transition from scanning to capturing. This is the one for v1.
- **Open field (B):** The rotating placeholders are effective — they create a sense of invitation without being pushy. But the permanent space cost is too high. The feed is the primary view; the capture input should not compete with it. Worth revisiting as an onboarding state.
- **Command palette (C):** Elegant for power users but adds a mode switch. The moment between "I want to capture" and "the capture field is ready" should be zero. An overlay creates a non-zero gap. Good as an option, wrong as the default.

## Task 3: Feed Layout Variations
**Status:** Complete
**Built:** Three layouts in `src/components/variations/feed/`
**Assessment:**
- **Pinterest masonry (A):** Visually the most interesting. The asymmetric columns create organic rhythm that makes the feed feel alive and accumulated. However, the eye doesn't know where to settle — it's good for discovery browsing but bad for focused review. At 50+ captures, the decision fatigue would be significant.
- **Editorial single column (B):** The strongest for Lumen's purpose. Each card gets full attention. The centered column with 640px max-width creates a reading rhythm. Connection cards being full-width makes them feel more substantial. This layout communicates that every capture matters. Weakness: long scroll depth with many items.
- **Density grid (C):** Maximum information density. For a user with 200+ captures who needs to survey their territory, this is effective. But it loses the contemplative quality that defines Lumen. The three-column grid makes every card feel like an item in a list rather than a thought worth considering. Good for a "landscape view" toggle, wrong as the default.
**Recommendation:** B (Editorial) as default, with A (Masonry) available as an option.

## Task 4: Card Design Variations
**Status:** Complete
**Built:** 15 card components (5 types x 3 variations) in `src/components/variations/cards/`
**Assessment per type:**

### Capture Card
- **A (Standard):** Clean, honest, complete. Nothing to add, nothing to remove. The right default.
- **B (Condensed):** Effective for density but loses concept tags, which are one of Lumen's key intelligence signals. Better as a compact mode than a default.
- **C (Expanded):** The excerpt adds real value — you can decide whether to engage without opening the card. But it makes every card taller, reducing overview. Good for the editorial layout where space is abundant.

### Connection Card
- **A (Split):** Clear and structured. The divider between captures makes the connection legible. But it feels more like a database record than a discovery.
- **B (Narrative):** The best version. Writing the connection as a sentence ("Your thought about X connects to Y") makes it feel like something a thoughtful collaborator noticed. The connection feels discovered, not computed. This is the one.
- **C (Minimal):** Too compressed. Connection cards are the product's proof of intelligence — compressing them undermines the key value proposition. Fast but wrong.

### AI Synthesis
- **A (Clearly provisional):** Right for v1. Users need to know this is AI-generated and uncommitted. The dashed border and reduced opacity create an honest visual hierarchy.
- **B (Integrated):** Too subtle. The risk of a user mistaking AI content for their own content is a trust-breaking moment. Better to err toward clarity.
- **C (Confidence):** Interesting concept. The confidence bar adds useful signal. But it introduces a new visual language that needs explanation. Save for v2 when users understand the system.

### Session Card
- **A (Compact):** Fast to scan but too anonymous. Two-line sessions all look the same.
- **B (Preview):** The amber-bordered excerpt from the last response gives enough context to decide whether to continue. This is the one.
- **C (Tagged):** Topic tags are useful for scanning many sessions. Good complement to B but not a replacement.

### Job Card
- **A (Pulsing border):** The animated dots are slightly playful for Lumen's tone. The pulse demands attention for something that doesn't need it.
- **B (Shimmer):** Visually interesting but more dramatic than warranted. A background job should not be a visual event.
- **C (Minimal spinner):** The right one. A tiny spinner says "working" without demanding attention. The reduced opacity makes it recede into the feed naturally.

## Task 5: Connection Card Animations
**Status:** Complete
**Built:** Three arrival animations + three commit animations in `src/components/variations/animations/`
**Assessment:**
- **Arrival A (Slide down):** Adequate but generic. Any component could slide down.
- **Arrival B (Fade in with border draw):** The best. The simultaneous fade and border draw creates the feeling that the connection materialised — it was always there and is now visible. This is the right metaphor.
- **Arrival C (Amber glow):** The glow is slightly dramatic for Lumen's tone. But the instant appearance is good — it says "this exists" without saying "look at me."
- **Commit 1 (Border solid):** Clean. Dashed to solid is a clear state change. The right choice.
- **Commit 2 (Brief brighten):** The "committed" label adds clutter.
- **Commit 3 (Reflow):** Interesting but the border disappearing removes the connection's visual identity. Better to keep the amber border as a permanent mark.

## Task 6: Onboarding Flow
**Status:** Complete
**Built:** Two onboarding variations in `src/components/variations/onboarding/`
**Assessment:**
- **A (Single question):** Sets the right tone. The spaciousness communicates that each answer matters. The fade between questions creates a conversational rhythm. The "Building your landscape..." transition feels intentional. This is the one.
- **B (Full form):** More efficient for returning users or pragmatic types. But Lumen's first interaction should communicate intellectual depth, not efficiency. The form approach is honest — it shows everything and lets the user move at their pace — but it misses the opportunity to establish the product's character.
**Surprise:** The single-question approach felt better in practice than in theory. The dark space around each question creates a focused, meditative quality.

## Task 7: Chat Panel Variations
**Status:** Complete
**Built:** Three chat panel variations in `src/components/variations/chat/`
**Assessment:**
- **A (Side panel):** The right default. Clear separation between feed and chat. Context chips give visibility into what the system knows. Serif responses with amber left border create the "considered collaborator" feeling.
- **B (Overlay):** The expand mode is a genuine improvement for long working sessions. Worth shipping as an enhancement to A. The keyboard shortcut (Cmd+Shift+C) is a nice power-user feature.
- **C (Integrated):** Honest assessment: this does not work well. Breaking the spatial model (chat is a mode, not a feed item) creates confusion about where to look. Conceptually interesting but practically wrong. The anchor-to-capture idea has merit but needs a different execution.

## Task 8: Typography Configurations
**Status:** Complete
**Built:** Three configurations applied in the showcase typography section.
**Assessment:**
- **A (Considered):** Georgia 14px, 1.7 line-height. The sweet spot. Readable without being precious. Serious without being austere. This is the baseline.
- **B (Editorial):** Playfair Display 16px, 1.8 line-height. Beautiful for reading. Individual cards feel like published notes rather than captured items. The larger type makes connections feel more weighty and significant. Pairs perfectly with the editorial layout. Weakness: the UI retreats behind the content — the tool becomes invisible, which could make navigation harder.
- **C (Dense):** Georgia 13px, 1.55 line-height. Effective for power users but fatiguing for extended reading. The tighter line-height removes the contemplative breathing room. Good as a user setting, wrong as a default.

## Task 9: Showcase Page
**Status:** Complete
**Built:** Master showcase at `/showcase` with all sections, tabbed navigation, live demos, and design recommendation.
**Assessment:** The showcase renders all variations on the correct dark background (#0D0C0A). Tabbed sections allow side-by-side comparison where useful. Animation replay buttons work. Onboarding live demo works. All 15 card variants visible.

## Overall Build Notes
- The colour system is remarkably flexible. All three themes work with the same components because the hierarchy is structural (weight, spacing, size), not chromatic.
- The serif/sans voice system is the most important design decision after colour. Georgia for thinking, Inter for operating — this distinction carries more meaning than any animation or layout choice.
- The connection card is the most important component in the product. It deserves the most visual investment because it proves the system is intelligent. The narrative variation (B) is a clear winner.
- Build completed with all variations rendering correctly on the #0D0C0A background using the Lumen colour system exclusively. No Tailwind defaults were used.
