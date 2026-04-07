# Lumen UI/UX Design Research

Visual design reference research for Lumen -- a dark, minimal, serious personal knowledge landscape app. Compiled April 2026.

---

## 1. Dark Minimal UI Design (2024-2025): Five Strong References

### 1a. Spotify (Dark-First Design System)

Spotify's dark UI was designed to make content "stand out like in a cinema when you dim the lights." The dark canvas pulls your eye toward color and movement, creating an intentional, cinematic quality. Their 2025 updates further improved contrast, reduced visual clutter, and enhanced readability. Their "Encore" design system family uses a signature green accent (#1DB954) measured at a 10.9:1 contrast ratio against black foreground, proving that a single bold accent on a dark surface can carry the entire brand identity. Subtle micro-animations on play/pause make the dark UI feel alive without becoming distracting.

**Relevant to Lumen:** The "cinema dimming" principle is directly applicable -- Lumen's dark surface should recede so that knowledge content (text, connections, nodes) becomes the visual focus. The discipline of a single strong accent color on a near-black field is worth adopting. Reject Spotify's heavy use of album art and large imagery; Lumen's content is textual and structural, not visual media.

### 1b. Things 3 (Minimal Task Clarity)

Things 3 is a two-time Apple Design Award winner praised for "imitating the accessibility of paper in a digital application." The app trims away all visual fat, never feels messy or overbearing regardless of list length, and uses lovely unfolding animations that keep your place. Unlike competitors, Things refuses to let users get distracted by customizing the tool itself. Dark mode is available but secondary; the design philosophy works across both modes because it relies on spacing, typography, and structural clarity rather than surface decoration.

**Relevant to Lumen:** Things proves that severe restraint in visual elements creates a sense of calm authority. The principle that the tool should never become a "design project" for the user is critical -- Lumen should resist the temptation to offer extensive theming or cosmetic customization. Lumen should adopt the "unfolding animation" approach for progressive disclosure of knowledge graph connections. Reject the task-list metaphor and linear vertical scanning; Lumen needs spatial, landscape-oriented layouts.

### 1c. Obsidian Minimal Theme (Knowledge Tool Darkness)

The Minimal theme for Obsidian by Stephan Ango (kepano) is a distraction-free, highly customizable theme that offers low contrast, high contrast, and true black OLED modes. It uses muted colors that highlight only links and text formatting while keeping pages simple and uncluttered. The design centers on the principle that in a knowledge tool, the writing surface must disappear entirely so only the user's own words remain.

**Relevant to Lumen:** This is the closest existing reference to Lumen's domain -- a dark knowledge management tool. The key lesson is that link/connection highlighting should use muted, warm tones rather than aggressive neon colors. The true-black OLED option is worth supporting. Reject the theme's reliance on Markdown rendering aesthetics; Lumen's landscape view requires a fundamentally different spatial approach to information display, not a document-centric one.

### 1d. Arc Browser (Dark Spatial Interface)

Arc uses a dark sidebar with color-coded spaces, collapsible navigation, and a clean content area that gives the webpage maximum room. The spatial model of "Spaces" lets users organize browsing contexts visually, with each space having its own color identity against the dark chrome. The interface dissolves when not needed and reveals structure on demand.

**Relevant to Lumen:** Arc's "spaces" concept maps well to Lumen's knowledge landscapes -- discrete contexts that have their own visual identity within a consistent dark frame. The principle of chrome that dissolves and reveals on demand is directly applicable to Lumen's navigation. Take the restrained color-coding per context. Reject Arc's browser-centric layout assumptions and its tendency toward visual playfulness (boosts, easel) that would undermine Lumen's serious tone.

### 1e. Figma Dark Mode (Creative Tool Precision)

Figma's dark mode is optimized to reduce eye strain during extended creative sessions. It achieves high contrast between UI chrome and the canvas without letting either dominate. The dark surrounding frame makes the canvas content area feel expansive and central. Controls and panels use subtle elevation differences (slightly lighter dark grays) rather than borders to define regions.

**Relevant to Lumen:** Figma proves that a dark frame around a working canvas makes the content feel like the only thing that matters -- this "frame and canvas" model should guide Lumen's layout where the knowledge landscape is the canvas and navigation/controls are the receding dark frame. Take the elevation-through-lightness approach over hard borders. Reject the toolbar-heavy interface; Lumen should minimize persistent chrome far more aggressively than a creative tool requires.

---

## 2. Aura App (Zach Pogrob) -- Visual Philosophy

Zach Pogrob spent 12 hours a day in Figma over 7 months to develop Aura's UI/UX. The app is described not as a running app but as something that "uses running and social media for a much greater purpose." Its design has been widely imitated -- Pogrob himself noted that "pretty much all" fitness apps have copied features and UX from Aura 1.0.

### What Makes the Aura Aesthetic Work

Aura's design philosophy rests on four pillars: no advertising, no influencers, no run clubs, no watermark. This extends to the visual design -- the interface strips away every element that signals "marketing" or "engagement optimization." The result is a product that feels personal rather than commercial. The aesthetic projects exclusivity through restraint; the waitlist gating mechanism creates anticipation that the design then fulfills by being genuinely minimal and considered.

The Aura approach works because it aligns brand values with visual execution. The dark, clean interface is not decoration -- it is the direct expression of the philosophy that the tool exists for a deeper purpose than surface-level metrics. The design earns trust by refusing to compete for attention.

**Relevant to Lumen:** Aura demonstrates that when a product has a serious philosophical position, the design must embody that position at every pixel. Lumen's "personal knowledge landscape" mission demands the same alignment -- no engagement tricks, no gamification patterns, no social validation UI. Take the principle of exclusivity through removal (fewer elements, not more). Take the discipline of saying "this is not an X app" as a design constraint that eliminates entire categories of UI patterns. Reject the fitness/social context entirely; Lumen is a solitary intellectual tool, not a community product.

---

## 3. Linear App -- Design System in Dark Mode

### Information Density

Linear is one of the most information-dense productivity tools that still feels calm. Their core approach: "not every element of the interface should carry equal visual weight -- parts central to the user's task should stay in focus, ones that support orientation and navigation should recede." They adjusted sidebar, tabs, headers, and panels to reduce visual noise while maintaining alignment and increasing hierarchy density. Key layout principles include no zig-zagging content, one-dimensional scrolling, consistently aligned text, minimal CTAs, and minimal subject matters per view.

### Typography

Linear uses **Inter Display** for headings (adding expression while preserving readability) and regular **Inter** for body text. This two-weight approach from the same family creates clear typographic hierarchy without introducing visual discord. The typeface choice is deliberate -- Inter reads as "professional to engineers" and avoids the friendliness of geometric sans-serifs.

### Color in Dark Mode

Linear rebuilt their theme system using the **LCH color space** instead of HSL, because LCH is perceptually uniform -- "a red and a yellow color with lightness 50 will appear roughly equally light to the human eye." Their entire custom theme system derives from just three parameters: base color, accent color, and contrast level. This simplicity enables automatic high-contrast accessibility themes. They shifted from cool, blue-tinted grays toward warmer grays while maintaining crispness, and they limited how much accent color (blue) appeared in the chrome to prevent it from competing with content.

### Core Design Principles

1. **"Don't compete for attention you haven't earned."** Navigation recedes; task content takes visual precedence. The sidebar became "a few notches dimmer."
2. **"Structure should be felt, not seen."** Borders and separators were softened with rounded edges and reduced contrast -- providing organization without visual clutter.

**Relevant to Lumen:** Linear is the strongest single reference for Lumen's information architecture. The LCH color space approach should be adopted directly for Lumen's theme system. The "attention you haven't earned" principle should become a mantra -- every UI element in Lumen must justify its visual weight. Take the warm-gray shift, the Inter typography stack, and the three-parameter theme model. Take the "structure felt not seen" principle for the knowledge landscape grid/graph. Reject Linear's list-and-board paradigm; Lumen needs spatial/landscape views that Linear does not attempt.

---

## 4. Raycast -- Card Design and Dense Information

### Design Philosophy

Raycast operates on three principles: **fast, simple, and delightful**. The team aims to implement these across all aspects, from major features to micro-interactions.

### How They Handle Dense Information Without Clutter

The search bar is the centerpiece -- enlarged to "reflect its importance, grab the user's attention and set it apart from the search results below." Below it, results use increased leading icon sizes for faster visual scanning. Rather than hiding functionality, Raycast consolidated actions, notifications, and navigation into a visible bottom action bar that doubles as a keyboard shortcut learning tool.

Their **Compact Mode** is the key innovation for density: it "blends all other elements for a minimal appearance" during the primary workflow loop (open, search, select). This is progressive disclosure at the interaction level -- full information is available but the default state shows only what the current action requires.

### Card and List Design

Raycast uses a consistent icon set (designed by James McDonald) with uniform stroke widths and corner radii, creating visual rhythm across diverse content types. The dark theme adapts colors automatically. The UI is primarily text-based despite extensive functionality, proving that density can be achieved through typography and spacing alone without elaborate card chrome.

**Relevant to Lumen:** Raycast demonstrates that a command-palette-first interaction model can handle enormous functional density while feeling minimal. Lumen should adopt the principle of Compact Mode -- a default minimal state that reveals detail on demand. The bottom action bar pattern (visible shortcuts that teach the user) is worth adapting for Lumen's keyboard-driven interactions. Take the uniform icon system approach and the text-primary density model. Reject the launcher/command-palette metaphor itself; Lumen is a persistent workspace, not a transient overlay. Reject the utility-app aesthetic; Lumen needs more emotional weight and gravity.

---

## 5. Are.na -- Minimal, Serious Aesthetic

### Design Philosophy

Are.na deliberately rejects algorithmic curation and social validation mechanics. The platform eliminates likes, shares, favorites, and recommendations, creating a "no algorithm, no ads" environment. The company is sustained entirely by its members, with "their only business being to make Are.na an experience worth paying for."

### Interface Approach

The design is described as reminiscent of "older HTML-designed websites, evoking nostalgia" -- deliberately sparse to the point of austerity. Content is organized into Channels (folders) and Blocks (content units), enforcing intentional, active curation over passive consumption. The platform's "lack of like, share, and comment buttons keeps users focused on their own decisions, encouraging them to be more intentional and proactive."

Are.na's design focuses on "the horizontality of the platform and on the details and single actions to make those as intuitive as possible." Designers value it because "inspiration isn't always visual -- it's often conceptual," allowing users to pair quotes with images, academic papers with music videos. The bird's-eye view lets users "lay all the things they are looking at out on a table" and discover associations between different pieces of information.

### Design Tension

Critics note the visual plainness could undermine emotional resonance. The austerity serves the philosophy but risks feeling lifeless. "Great designers use aesthetic sensibilities to drive visceral responses" (Don Norman via Pratt IXD critique), and Are.na's spartan interface may sacrifice that.

**Relevant to Lumen:** Are.na is philosophically the closest reference to Lumen -- a serious tool for personal knowledge curation that refuses engagement optimization. The "bird's-eye view" metaphor for associating diverse content types is directly relevant to Lumen's landscape concept. The principle that removing social validation mechanics forces intentionality should guide Lumen's feature decisions. Take the mixed-content-type philosophy (text alongside images alongside links). Take the resistance to algorithmic suggestion. Reject Are.na's visual austerity to the point of blandness -- Lumen should feel serious but not lifeless. Where Are.na errs toward institutional spareness, Lumen should add subtle warmth through typography, micro-animation, and carefully considered dark-mode atmospherics.

---

## 6. Readwise Reader -- Dark Mode Feed Design

### Visual Strategy

Readwise Reader employs a "dual-identity" approach: the marketing site uses dramatic cosmic aesthetics (aurora gradients, floating orbs on pure black #000000), while the actual reading interface is "brutally minimal" -- clean surfaces that prioritize content over visual flourish. This separation is instructive: the brand can have visual drama while the working interface remains austere.

### Handling Mixed Content Types

Reader normalizes disparate formats -- articles, PDFs, newsletters, YouTube transcripts, EPUBs, Twitter threads -- through one consistent reading interface. Users control fonts, sizing, spacing, and themes because "optimal reading conditions are personal and context-dependent." The key design decision: two color-coded indicators distinguish content sources at a glance (dark blue for manually saved content, teal for RSS feed items) without disrupting the overall visual consistency.

### Dark Mode Specifics

Dark mode surfaces are deep but not pure black. Highlight colors use warm, paper-like tones intentionally mimicking physical markers: yellow (#FBDA83), coral (#E4938E), blue (#8DBBFF). These muted tones create "a physical-book association that makes digital annotation feel more natural" rather than neon digital overlays. PDFs receive automatic color inversion in dark mode, with a toggle for users who find it distorts images.

### Interaction Design

The product uses **keyboard-first navigation** where every action has shortcuts, enabling extended reading sessions without mouse dependency. UI chrome is invisible during reading and reveals on hover or keyboard invocation. Marginalia is Tufte-inspired, preserving reading flow. Typography is optimized for 65-character line length.

**Relevant to Lumen:** Readwise Reader proves that mixed content types (the bread and butter of a knowledge landscape) can be unified under one visual system without homogenizing them. The warm highlight palette mimicking physical markers is directly worth adopting -- Lumen's annotations and connections should feel organic, not digital-neon. The keyboard-first, chrome-on-demand approach aligns with Lumen's target user (a serious knowledge worker). Take the 65-character line length principle for any text-heavy views. Take the subtle color-coding to distinguish content types without visual clutter. Reject the linear feed layout; Lumen's landscape requires spatial organization, not a scrolling list. Reject the dual-identity branding approach; Lumen's brand and product interface should share the same visual language.

---

## 7. Notion Dark Mode -- What Lumen Should NOT Do

### What Notion Does

Notion uses an off-black background (#121212 range) with off-white text (#E0E0E0), maintaining WCAG AA accessibility. Cross-platform consistency is strong -- dark mode feels identical across mobile and web. The system uses slightly lighter shades for cards and elevated surfaces against the deep gray background.

### What Lumen Should Explicitly NOT Do

1. **Do not offer unlimited customization.** Notion's fundamental flaw is that "with great flexibility comes great chaos." Users start with a simple task list and end up tweaking "icons, emojis, database linking" endlessly. The tool becomes a design project rather than a productivity tool. Lumen must be opinionated about its visual presentation and resist offering cosmetic options that turn knowledge management into interior decorating.

2. **Do not flatten hierarchy in dark mode.** Critics note that Notion's thin gray dividers "are easily swallowed up on very dark backgrounds" and "missing dividers and invisible cards undermine the Gestalt principle of common regions." Lumen must ensure that structural boundaries remain perceptible in dark mode through elevation, subtle lighting differences, or spacing -- not thin lines that disappear.

3. **Do not rely on emoji as visual anchors.** Notion's design effectively outsources visual hierarchy to user-chosen emoji, which creates inconsistent, chaotic visual landscapes across different pages. Lumen should use a consistent, designed icon system where every visual element has been considered as part of the whole.

4. **Do not treat dark mode as an afterthought.** Notion's dark mode was added after the product established its visual identity in light mode. The result works but feels like a color inversion rather than a native dark experience. Lumen should be designed dark-first, with every element conceived for dark surfaces from the beginning.

5. **Do not create a "blank canvas" problem.** Notion's empty pages present users with a blinking cursor and too many possibilities. Lumen should provide structure and guidance in its landscape view -- showing the shape of the user's knowledge even when sparse, rather than presenting emptiness.

**Relevant to Lumen:** Notion is the anti-reference. Study it to understand what over-flexibility produces. Take the cross-platform consistency discipline and the off-black-not-pure-black background approach. Reject everything about the "blank page with endless blocks" paradigm, the emoji-driven visual hierarchy, the customization-as-feature philosophy, and the light-mode-first design approach.

---

## TOP 5 DESIGN PRINCIPLES FOR LUMEN

Derived from the research above, these principles should guide Lumen's UI beyond what is already specified in existing design documents.

### 1. Attention Is a Non-Renewable Resource -- Tax It Minimally

Linear's principle of "don't compete for attention you haven't earned" should be elevated to Lumen's primary design law. Every pixel of chrome, every border, every icon must justify its existence against the alternative of empty dark space. The knowledge landscape is the content; everything else is infrastructure that should be felt, not seen. Default to hiding. Reveal on intent. Never decorate.

### 2. Warmth Within Darkness

Pure black is harsh. Cool blue-gray is clinical. The research consistently shows that the best dark interfaces shift toward warm grays (Linear's move away from cool blue tints, Readwise's paper-like highlight tones, Spotify's cinematic warmth). Lumen should establish a warm-dark palette -- not cozy, but human. The darkness should feel like a study at night, not a server room. This extends to highlight and accent colors: prefer muted, warm tones (ambers, soft corals, desaturated golds) over saturated neon.

### 3. Structure Through Spatial Rhythm, Not Borders

Multiple references (Linear, Figma, Obsidian Minimal) demonstrate that elevation differences, spacing, and typographic hierarchy communicate structure more effectively than lines and borders in dark mode. Thin dividers disappear on dark backgrounds (the Notion problem). Lumen's knowledge landscape should use negative space as its primary structural element. Cards and nodes should be defined by their breathing room and subtle background elevation, not by outlines. The graph of knowledge should emerge from spatial relationships, not drawn connections.

### 4. The Tool Must Not Become the Project

Things 3 and Are.na succeed because they refuse to let users redesign the tool. Notion fails precisely because it does. Lumen should be radically opinionated about its visual presentation. Offer dark mode, offer a contrast preference, offer a density preference -- and stop. No custom themes, no user-chosen accent colors, no emoji as organizational primitives. The knowledge landscape should reflect the structure of the user's thinking, not the user's aesthetic preferences. Every minute spent customizing Lumen's appearance is a minute stolen from the actual work of thinking.

### 5. Progressive Density -- Calm at Rest, Rich on Engagement

Raycast's Compact Mode and Readwise's chrome-on-demand approach point to the same principle: the default state should be spacious and calm, with full information density available through intentional interaction (hover, focus, keyboard shortcut, zoom). Lumen's knowledge landscape should breathe when viewed at distance and reveal detail when the user leans in. This is not hiding information -- it is respecting the difference between orientation (seeing the shape of your knowledge) and operation (working with a specific piece of it). The zoom level should control the information density, creating a natural mapping between visual proximity and cognitive engagement.
