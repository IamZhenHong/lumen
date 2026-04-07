# Lumen UI Exploration — Design Log

## Recommendation

**Onboarding: Variation C — "The Manifesto"**
The manifesto creates the right first impression. Most knowledge tools open with a generic form. The prose page immediately signals that this product understands who you are. The form itself is identical to B, but the emotional threshold of clicking "Begin" creates investment. A (single question) is elegant but feels slow when you know what you want to type. B (full form) is efficient but forgettable.

**Feed: Variation A — "Pinterest Masonry"**
The unequal two-column layout creates visual rhythm that a single column or three-column grid cannot. The 58/38 split gives connection cards room to breathe on the left while captures accumulate naturally on the right. B (editorial) is beautiful for reading but hides too much content below the fold — a knowledge worker with 50+ captures needs density. C (three columns) has the density but becomes noisy; the eye has no clear entry point. A splits the difference: enough density to feel alive, enough asymmetry to feel curated.

**Connection Card: Arrival B (materialise) + Commit 2 (brighten)**
Arrival B is the right choice because the border drawing from top to bottom gives the card a sense of being constructed, which matches what the system actually did — it built this connection from your data. A (slide down) is too generic; every notification slides down. C (instant with glow) is dramatic but the glow feels decorative, violating the design system. For commit: Option 2 (brighten then normalise) is the most satisfying because the brief brightness provides tactile feedback without transforming the card beyond recognition.

**Chat Panel: Variation B — "Expandable"**
The expandable panel gives users control over their focus mode. The 40% default keeps the feed visible for context while chatting. Expanding to 75% for deep sessions acknowledges that some conversations need full attention. A (fixed) works but feels rigid. C (inline thread) is conceptually interesting — anchoring a chat to a capture is a powerful idea — but in practice it creates awkward scroll dynamics and the thread line feels fragile at long conversation lengths. Consider extracting C's anchor-to-capture concept as a feature within B.

**What surprised me:** How much the serif/sans-serif split affects perceived seriousness. When the reasoning text in connection cards is set in italic Playfair Display, it reads as considered thought. In sans-serif it would read as a notification. The typography rule is doing more work than any colour or layout choice.

**What did not work:** The 70% opacity on uncommitted synthesis cards makes them too hard to read. The intent — signalling uncommitted state — is correct, but opacity should be 85% minimum. Also, the monospace concept pills at 10px are too small on high-density screens; they should be 11px.

---

## Design Principles

Lumen's interface is a workspace, not a dashboard — every element either contains meaning or creates space for meaning; decoration is absence. Amber is reserved for moments where the system has found something worth your attention. The design earns trust through restraint.

---

## Build Log

### Screen 1: Onboarding (3 variations)

**Variation A — "The single question"**
One question at a time with fade transitions between steps. Previous answers stack above in muted text. No progress indicator. The dark space around the question communicates that it's worth thinking about. Borderless input with just a bottom rule.

*Assessment:* Elegant and meditative. The pacing works for someone who wants to be thoughtful about their answers. However, for someone who already knows their craft well (most of our users), it feels artificially slow. The stacking of previous answers is a nice touch — it creates a sense of accumulation.

**Variation B — "The full form"**
All fields visible. 11px uppercase section labels (YOUR CRAFT, TERRITORY, CURRENT FOCUS, OPEN QUESTIONS). Input borders at #252018 default, amber dim on focus. Full-width amber submit button.

*Assessment:* Clean and functional. Gets the job done without ceremony. The amber focus borders on inputs provide just enough visual feedback. But there's nothing here that makes someone stop and think "this product gets me." It could be any SaaS onboarding.

**Variation C — "The manifesto"**
Opens with centred prose in large serif text. Four short paragraphs that speak directly to the user about being deep in something most people don't understand. "Begin" button in amber outline reveals the form.

*Assessment:* This is the one. The prose creates an emotional beat before the form — it says "we know who you are" before asking "tell us about yourself." The "Begin" button creates a micro-commitment. After testing: the transition from manifesto to form feels right at 0.6s fade. The prose needs to be perfect — any false note breaks the spell.

### Screen 2: Feed (3 variations, 5 card types)

**Card types built:**
1. **Capture card** — Serif title, type badge (mono pill), source badge, concept tags, timestamp. Hover reveals bg-tertiary. Content preview clamps to 3 lines.
2. **Connection card** — 3px solid amber left border. "Connection found" header with amber dot. Source/target captures separated by divider with ↕ arrow. Reasoning in italic serif. Commit/Dismiss actions.
3. **AI Synthesis card** — Dashed amber-dim border. 70% opacity. "AI · uncommitted" label top right. Serif content.
4. **Session card** — 2px left border #3A3020. "Session" label. Serif title. Excerpt. "Continue →" in amber.
5. **Job in progress** — Pulsing amber border animation. Three animated dots + status text.

**Variation A — "Pinterest masonry"**
Two columns at 58%/38%. Connection cards placed at top of left column. Synthesis and second connection in right column. Natural card heights create masonry effect. Peripheral section at bottom with 70% opacity.

*Assessment:* This layout has the best information density-to-readability ratio. The unequal columns create visual hierarchy — the wider left column draws the eye first, making it natural to place high-priority items (connections) there. The asymmetry feels intentional and curated rather than algorithmic.

**Variation B — "Editorial"**
Single column, max 640px, centred. Connection cards at full width with extra margin for emphasis. All content stacks vertically.

*Assessment:* Beautiful reading experience. Connection cards feel important because they take the full width. But it takes too much scrolling to see all content. A user with 15 captures would need to scroll 5+ screen heights. This works for a daily digest email, not for a primary workspace.

**Variation C — "Density"**
Three equal columns. Compact cards with less padding and smaller type. More information per screen.

*Assessment:* Functional as a research dashboard but loses the warmth of the design system. With three columns and compact cards, everything feels equally important — there's no hierarchy. The eye scans without settling. Connection cards with truncated reasoning lose their most important element.

### Screen 3: Connection Card Animations

**Arrival animations:**
- **A (Quiet arrival):** slideDown 300ms ease-out. Dot pulses once via scale animation. Simple and clean.
- **B (Materialise):** fadeIn 500ms + border drawBorderDown 400ms with 100ms delay. The border draws from top to bottom using clip-path.
- **C (Instant with glow):** Appears immediately. glowFade animation over 2s — amber box-shadow fades from 0.3 to 0 opacity.

*Assessment:* B is the most satisfying. The delay between fade-in start and border draw creates a two-beat rhythm that feels like something is being revealed rather than just appearing. A is clean but forgettable — slide-down is what every notification does. C's glow is eye-catching on first view but feels decorative on repeat.

**Commit animations:**
- **Option 1:** Border transitions from dashed amber to solid. Opacity lifts from 0.7 to 1.0 over 300ms.
- **Option 2:** Background briefly brightens to bg-tertiary, then normalises over 400ms. "Committed" label fades in with green colour.
- **Option 3:** Card reflows — amber border and connection header disappear over 500ms, concept tags fade in, card becomes a normal capture card.

*Assessment:* Option 2 provides the best feedback. The brightness flash is subtle but physically satisfying — it feels like something clicked into place. Option 1 is conceptually correct (uncommitted=dashed, committed=solid) but the visual change is too subtle. Option 3 is conceptually interesting — the connection card "becoming" a normal card — but losing the reasoning text feels like losing information.

### Screen 4: Chat Panel (3 variations)

**Shared elements across all variations:**
- Pinned captures as horizontal pills (#2A2218 bg, #A09060 text, 11px, 20px radius, x to remove)
- "/ to search and add" hint
- User messages: 13px sans-serif, "You" label in 11px muted
- Assistant messages: 14px serif, "Lumen" label in 11px amber, 1px amber-dim left border full height
- Realistic conversation demonstrating craft-aware responses

**Variation A — "Side panel"**
Fixed right panel at 40% width. Feed visible on left (dimmed). Header with craft name and "New session" button.

*Assessment:* Clean split-pane layout. The feed being visible on the left provides ambient context. The 40% width is tight for long assistant responses but workable. The fixed width feels somewhat rigid.

**Variation B — "Expandable"**
Same as A but with toggle between 40% and 75%. When expanded, feed collapses to narrow strip showing capture titles only. Keyboard shortcut hint (Cmd+Shift+C).

*Assessment:* This solves A's rigidity problem. The 40% mode is for quick questions while browsing the feed. The 75% mode is for deep exploration sessions. The transition animation (flex transition 0.3s) is smooth. The collapsed feed strip maintains spatial awareness without distraction.

**Variation C — "Inline thread"**
No separate panel. Chat appears inline in the feed anchored to a specific capture. Capture card at top with "Thread anchor" label and amber-dim border. Thread line (1px amber-dim) connects to messages below. Context captures visible above at 40% opacity.

*Assessment:* The most conceptually interesting variation. Anchoring a chat to a capture creates a direct relationship between conversation and knowledge. The thread line creates visual continuity. However, at long conversation lengths (10+ turns), the thread line becomes very tall and the scroll behaviour becomes awkward. Also, this model only supports single-capture conversations — what about general queries? Consider this as a feature within B rather than the primary chat interface.

---

## Design System Notes

- The #0D0C0A warm near-black background is noticeably warmer than pure #000. Correct choice — pure black is harsh.
- Amber (#C9A84C) at full saturation is used sparingly: connection dot, craft label, commit buttons, Lumen chat label. Everywhere else uses amber-dim (#7A6530).
- The serif (Playfair Display) / sans (Inter) split creates an immediate visual hierarchy between "thinking content" and "operational UI." This is the most important design decision in the entire system.
- Border at #252018 is barely visible — correct. Cards should feel like they emerge from the background, not sit on top of it.
- Weight 400 and 500 only. Tested with 600 on labels — too heavy, breaks the quiet tone.
