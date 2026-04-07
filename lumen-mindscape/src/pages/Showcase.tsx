import { useState, useCallback } from 'react';
import { captures, connections, aiSynthesis, sessions, peripherals, focusData } from '@/data/placeholderData';

// Capture input variations
import CaptureInput_A from '@/components/variations/capture/CaptureInput_A';
import CaptureInput_B from '@/components/variations/capture/CaptureInput_B';
import CaptureInput_C from '@/components/variations/capture/CaptureInput_C';

// Card variations
import CaptureCard_A from '@/components/variations/cards/CaptureCard_A';
import CaptureCard_B from '@/components/variations/cards/CaptureCard_B';
import CaptureCard_C from '@/components/variations/cards/CaptureCard_C';
import ConnectionCard_A from '@/components/variations/cards/ConnectionCard_A';
import ConnectionCard_B from '@/components/variations/cards/ConnectionCard_B';
import ConnectionCard_C from '@/components/variations/cards/ConnectionCard_C';
import AISynthesisCard_A from '@/components/variations/cards/AISynthesisCard_A';
import AISynthesisCard_B from '@/components/variations/cards/AISynthesisCard_B';
import AISynthesisCard_C from '@/components/variations/cards/AISynthesisCard_C';
import SessionCard_A from '@/components/variations/cards/SessionCard_A';
import SessionCard_B from '@/components/variations/cards/SessionCard_B';
import SessionCard_C from '@/components/variations/cards/SessionCard_C';
import JobCard_A from '@/components/variations/cards/JobCard_A';
import JobCard_B from '@/components/variations/cards/JobCard_B';
import JobCard_C from '@/components/variations/cards/JobCard_C';

// Feed layouts
import FeedLayout_A from '@/components/variations/feed/FeedLayout_A';
import FeedLayout_B from '@/components/variations/feed/FeedLayout_B';
import FeedLayout_C from '@/components/variations/feed/FeedLayout_C';

// Onboarding
import Onboarding_A from '@/components/variations/onboarding/Onboarding_A';
import Onboarding_B from '@/components/variations/onboarding/Onboarding_B';

// Chat panels
import ChatPanel_A from '@/components/variations/chat/ChatPanel_A';
import ChatPanel_B from '@/components/variations/chat/ChatPanel_B';
import ChatPanel_C from '@/components/variations/chat/ChatPanel_C';

// Chat + Context panels
import ChatContext_A from '@/components/variations/chat-context/ChatContext_A';
import ChatContext_B from '@/components/variations/chat-context/ChatContext_B';
import ChatContext_C from '@/components/variations/chat-context/ChatContext_C';
import ChatContext_D from '@/components/variations/chat-context/ChatContext_D';

// --- Showcase page ---

const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <h2 className="text-[11px] uppercase tracking-[0.12em] font-sans text-[hsl(var(--text-muted))] mb-4">{children}</h2>
);

const VariationLabel = ({ name, description }: { name: string; description: string }) => (
  <div className="mb-3">
    <span className="text-[13px] font-sans font-medium text-[hsl(var(--text-primary))]">{name}</span>
    <p className="text-[11px] font-sans text-[hsl(var(--text-muted))] mt-0.5">{description}</p>
  </div>
);

const TabButton = ({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button
    onClick={onClick}
    className={`text-[12px] font-sans px-3 py-1.5 rounded-md transition-colors ${
      active
        ? 'bg-[hsl(var(--muted))] text-[hsl(var(--amber))]'
        : 'text-[hsl(var(--text-muted))] hover:text-[hsl(var(--text-secondary))]'
    }`}
  >
    {children}
  </button>
);

const Divider = () => (
  <div className="border-t border-[hsl(var(--border-subtle))] my-12" />
);

const Showcase = () => {
  const [theme, setTheme] = useState<'midnight' | 'forest' | 'obsidian'>('midnight');
  const [feedTab, setFeedTab] = useState<'A' | 'B' | 'C'>('A');
  const [onboardingTab, setOnboardingTab] = useState<'A' | 'B'>('A');
  const [chatTab, setChatTab] = useState<'A' | 'B' | 'C'>('A');
  const [typoTab, setTypoTab] = useState<'A' | 'B' | 'C'>('A');
  const [chatCtxTab, setChatCtxTab] = useState<'A' | 'B' | 'C' | 'D'>('A');
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [animKey, setAnimKey] = useState(0);
  const [commitStates, setCommitStates] = useState({ a1: false, a2: false, a3: false });

  const noop = useCallback(() => {}, []);
  const conn = connections[0];
  const sampleCapture = captures[0];
  const sampleAi = aiSynthesis[0];
  const sampleSession = sessions[0];

  const replayAnims = () => setAnimKey((k) => k + 1);

  return (
    <div data-theme={theme} className="min-h-screen bg-[hsl(var(--bg-primary))] text-[hsl(var(--text-primary))]">
      <div className="max-w-[1200px] mx-auto px-6 py-8">

        {/* ============================================================ */}
        {/* DESIGN RECOMMENDATION */}
        {/* ============================================================ */}
        <div className="mb-12 border border-[hsl(var(--amber-dim))] rounded-lg p-6">
          <h1 className="text-[11px] uppercase tracking-[0.12em] font-sans text-[hsl(var(--amber))] mb-4">Design Recommendation</h1>
          <p className="text-[14px] font-serif text-[hsl(var(--text-primary))] leading-relaxed mb-4">
            After building and evaluating every variation, here is the recommended combination for Lumen v1:
          </p>
          <div className="space-y-3 text-[13px] font-sans text-[hsl(var(--text-secondary))] leading-relaxed">
            <p><span className="text-[hsl(var(--amber))]">Colour theme:</span> A (Midnight) — The warm near-black with amber creates the exact "studio at 11pm" feeling. Forest is interesting but the green shifts attention toward nature metaphors rather than craft. Obsidian is too cold for an app about intellectual passion.</p>
            <p><span className="text-[hsl(var(--amber))]">Capture input:</span> A (Minimal bar) — Lowest friction. The open field (B) is inviting but takes up too much permanent space. The command palette (C) adds a layer of indirection that slows habitual capture. The minimal bar disappears until needed — which is what a power user wants.</p>
            <p><span className="text-[hsl(var(--amber))]">Feed layout:</span> B (Editorial single column) — The masonry layout (A) is visually interesting but creates decision fatigue about where to look. The density grid (C) loses the craft-focused intimacy. The editorial column gives each card room to breathe and reads like a considered briefing.</p>
            <p><span className="text-[hsl(var(--amber))]">Card designs:</span> Capture: A (Standard) — clear and honest. Connection: B (Narrative) — the conversational framing makes connections feel discovered, not computed. AI Synthesis: A (Clearly provisional) — trust needs to be earned, make the boundary obvious. Session: B (Preview) — the amber-bordered excerpt gives enough context to decide. Job: C (Minimal spinner) — least intrusive, does not demand attention.</p>
            <p><span className="text-[hsl(var(--amber))]">Connection animation:</span> Arrival B (Fade in with border draw) + Commit Option 1 (border solid transition). The fade materialisation feels like the connection was always there and is now visible. The commit animation should be nearly invisible — the decision matters, the animation does not.</p>
            <p><span className="text-[hsl(var(--amber))]">Onboarding:</span> A (Single question) — the spaciousness communicates that each answer matters. The full form (B) is more efficient but feels transactional. For a product about intellectual depth, the single-question approach sets the right tone from the first interaction.</p>
            <p><span className="text-[hsl(var(--amber))]">Chat panel:</span> A (Side panel) — the fixed panel with craft context and amber-bordered responses strikes the right balance. B's expand mode is useful for long sessions but adds complexity. C (Integrated) is conceptually interesting but breaks the spatial model — chat is a mode, not a feed item.</p>
            <p><span className="text-[hsl(var(--amber))]">Typography:</span> A (Considered) — Georgia at 14px with generous 1.7 line-height. The editorial configuration (B) with Playfair Display at 16px is beautiful for reading but makes the UI feel magazine-like rather than tool-like. Dense (C) loses the contemplative quality. The baseline hits the sweet spot.</p>
          </div>
        </div>

        {/* ============================================================ */}
        {/* SECTION 0: RESEARCH FINDINGS */}
        {/* ============================================================ */}
        <SectionLabel>Section 0 — Research Findings</SectionLabel>
        <div className="bg-[hsl(var(--card))] rounded-lg p-4 mb-4">
          <p className="text-[13px] font-sans text-[hsl(var(--text-secondary))] leading-relaxed mb-2">
            Full findings documented in <span className="text-[hsl(var(--amber))]">UIUX_RESEARCH.md</span>. Key principles derived from research:
          </p>
          <ol className="space-y-2 text-[13px] font-sans text-[hsl(var(--text-secondary))] leading-relaxed list-decimal list-inside">
            <li><strong className="text-[hsl(var(--text-primary))]">Information hierarchy through weight, not colour.</strong> Linear and Raycast succeed because hierarchy comes from font weight, size, and spacing — not colour variation. Lumen should use its single amber accent only for meaning, never for decoration.</li>
            <li><strong className="text-[hsl(var(--text-primary))]">Dense without cluttered.</strong> Raycast packs information tightly but every element has breathing room. The secret is consistent micro-spacing (4px increments) and strict alignment grids.</li>
            <li><strong className="text-[hsl(var(--text-primary))]">Quiet confidence over dramatic presentation.</strong> Aura's aesthetic works because nothing begs for attention. Elements exist because they must. Lumen should never animate something that could simply appear.</li>
            <li><strong className="text-[hsl(var(--text-primary))]">Content types need distinct visual signatures.</strong> Readwise Reader differentiates articles, highlights, and notes through subtle structural differences — not colour coding. Lumen's five card types should each have a recognisable shape.</li>
            <li><strong className="text-[hsl(var(--text-primary))]">Avoid the productivity trap.</strong> Notion's dark mode feels like a productivity tool wearing a dark skin. Are.na succeeds because it was designed for the dark from the start. Every Lumen surface must be designed dark-first, not adapted.</li>
          </ol>
        </div>

        <Divider />

        {/* ============================================================ */}
        {/* SECTION 1: COLOUR THEMES */}
        {/* ============================================================ */}
        <SectionLabel>Section 1 — Colour Theme Variations</SectionLabel>
        <div className="flex gap-2 mb-4">
          <TabButton active={theme === 'midnight'} onClick={() => setTheme('midnight')}>A: Midnight</TabButton>
          <TabButton active={theme === 'forest'} onClick={() => setTheme('forest')}>B: Deep Forest</TabButton>
          <TabButton active={theme === 'obsidian'} onClick={() => setTheme('obsidian')}>C: Obsidian</TabButton>
        </div>
        <div className="bg-[hsl(var(--card))] rounded-lg p-4 space-y-3">
          <div className="grid grid-cols-4 gap-3">
            <div>
              <div className="h-12 rounded bg-[hsl(var(--bg-primary))] border border-[hsl(var(--border))]" />
              <span className="text-[10px] font-sans text-[hsl(var(--text-muted))] mt-1 block">bg-primary</span>
            </div>
            <div>
              <div className="h-12 rounded bg-[hsl(var(--bg-secondary))]" />
              <span className="text-[10px] font-sans text-[hsl(var(--text-muted))] mt-1 block">bg-secondary</span>
            </div>
            <div>
              <div className="h-12 rounded bg-[hsl(var(--bg-tertiary))]" />
              <span className="text-[10px] font-sans text-[hsl(var(--text-muted))] mt-1 block">bg-tertiary</span>
            </div>
            <div>
              <div className="h-12 rounded bg-[hsl(var(--amber))]" />
              <span className="text-[10px] font-sans text-[hsl(var(--text-muted))] mt-1 block">accent</span>
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-[14px] font-serif text-[hsl(var(--text-primary))]">Text primary — serif heading</p>
            <p className="text-[13px] font-sans text-[hsl(var(--text-secondary))]">Text secondary — body content</p>
            <p className="text-[12px] font-sans text-[hsl(var(--text-muted))]">Text muted — metadata</p>
            <p className="text-[12px] font-sans text-[hsl(var(--amber))]">Accent — meaningful highlights only</p>
          </div>
          {/* Assessment */}
          <div className="border-t border-[hsl(var(--border-subtle))] pt-3 mt-3">
            <p className="text-[12px] font-sans text-[hsl(var(--text-muted))] italic">
              {theme === 'midnight' && 'Midnight: warm, serious, focused. Creates the studio-at-11pm feeling perfectly. Weakness: could feel monotonous over long sessions without the amber punctuation.'}
              {theme === 'forest' && 'Deep Forest: alive and organic. The sage green shifts the metaphor toward growth. Best for users who find warmth in nature. Weakness: the green accent is less distinctive than amber — harder to create visual hierarchy.'}
              {theme === 'obsidian' && 'Obsidian: precise, clinical, focused. The indigo accent is beautiful against the neutral background. Weakness: too cold for emotional resonance — feels like a tool, not a space for thinking.'}
            </p>
          </div>
        </div>

        <Divider />

        {/* ============================================================ */}
        {/* SECTION 2: CAPTURE INPUT */}
        {/* ============================================================ */}
        <SectionLabel>Section 2 — Capture Input Variations</SectionLabel>
        <div className="space-y-6">
          <div>
            <VariationLabel name="A: Minimal bar" description="Thin input bar, expands on focus. Disappears when not in use." />
            <div className="bg-[hsl(var(--bg-primary))] border border-[hsl(var(--border))] rounded-lg overflow-hidden">
              <CaptureInput_A onCapture={noop} />
            </div>
            <p className="text-[11px] font-sans text-[hsl(var(--text-muted))] italic mt-2">Lowest friction. Feels invisible until needed. Best for habitual capturers who don't need invitation — they know what they're doing.</p>
          </div>
          <div>
            <VariationLabel name="B: Open field" description="Larger textarea, always visible, rotating placeholders. An invitation." />
            <div className="bg-[hsl(var(--bg-primary))] border border-[hsl(var(--border))] rounded-lg overflow-hidden">
              <CaptureInput_B onCapture={noop} />
            </div>
            <p className="text-[11px] font-sans text-[hsl(var(--text-muted))] italic mt-2">Welcoming but space-hungry. The rotating placeholders create a sense of possibility. Best for users who need prompting. Weakness: takes up permanent real estate.</p>
          </div>
          <div>
            <VariationLabel name="C: Command palette" description="Activated by / or click. Centred overlay. Get in, capture, get out." />
            <div className="bg-[hsl(var(--bg-primary))] border border-[hsl(var(--border))] rounded-lg overflow-hidden h-[60px] flex items-center justify-center relative">
              <span className="text-[12px] font-sans text-[hsl(var(--text-muted))]">Press / to open, or click the + icon</span>
              <CaptureInput_C onCapture={noop} />
            </div>
            <p className="text-[11px] font-sans text-[hsl(var(--text-muted))] italic mt-2">Power-user oriented. The modal pattern adds a context switch. Best for keyboard-driven users. Weakness: an extra step between thought and capture.</p>
          </div>
        </div>

        <Divider />

        {/* ============================================================ */}
        {/* SECTION 3: FEED LAYOUT */}
        {/* ============================================================ */}
        <SectionLabel>Section 3 — Feed Layout Variations</SectionLabel>
        <div className="flex gap-2 mb-4">
          <TabButton active={feedTab === 'A'} onClick={() => setFeedTab('A')}>A: Pinterest Masonry</TabButton>
          <TabButton active={feedTab === 'B'} onClick={() => setFeedTab('B')}>B: Editorial Column</TabButton>
          <TabButton active={feedTab === 'C'} onClick={() => setFeedTab('C')}>C: Density Grid</TabButton>
        </div>
        <div className="bg-[hsl(var(--bg-primary))] border border-[hsl(var(--border))] rounded-lg overflow-hidden p-2">
          {feedTab === 'A' && <FeedLayout_A />}
          {feedTab === 'B' && <FeedLayout_B />}
          {feedTab === 'C' && <FeedLayout_C />}
        </div>
        <div className="mt-3">
          <p className="text-[11px] font-sans text-[hsl(var(--text-muted))] italic">
            {feedTab === 'A' && 'Masonry: visually rich, feels like a living collection. The uneven columns create organic rhythm. Weakness: eyes don\'t know where to settle — decision fatigue at scale.'}
            {feedTab === 'B' && 'Editorial: calm, considered, easy to scan top-to-bottom. Each card gets full attention. Weakness: scroll depth increases fast — users with many captures must scroll far.'}
            {feedTab === 'C' && 'Density grid: maximum information per viewport. Good for power users who need to survey. Weakness: loses the contemplative quality — feels more like monitoring than thinking.'}
          </p>
        </div>

        <Divider />

        {/* ============================================================ */}
        {/* SECTION 4: CARD TYPE VARIATIONS */}
        {/* ============================================================ */}
        <SectionLabel>Section 4 — Card Type Variations</SectionLabel>

        {/* Type 1: Capture cards */}
        <h3 className="text-[12px] font-sans text-[hsl(var(--text-secondary))] mb-3 mt-6">Type 1: User Capture Card</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <VariationLabel name="A: Standard" description="Full badges, concept tags, hover actions." />
            <CaptureCard_A {...sampleCapture} />
          </div>
          <div>
            <VariationLabel name="B: Condensed" description="Title only. Details on hover. Dense." />
            <CaptureCard_B {...sampleCapture} />
          </div>
          <div>
            <VariationLabel name="C: Expanded" description="2-line excerpt visible. More context per card." />
            <CaptureCard_C {...sampleCapture} excerpt={sampleCapture.excerpt} />
          </div>
        </div>

        {/* Type 2: Connection cards */}
        <h3 className="text-[12px] font-sans text-[hsl(var(--text-secondary))] mb-3 mt-8">Type 2: Connection Card</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <VariationLabel name="A: Split" description="Two items separated. Reasoning below. Classic." />
            <ConnectionCard_A {...conn} />
          </div>
          <div>
            <VariationLabel name="B: Narrative" description="Written as a sentence. Conversational." />
            <ConnectionCard_B {...conn} />
          </div>
          <div>
            <VariationLabel name="C: Minimal" description="Titles + reasoning only. Fast decision." />
            <ConnectionCard_C {...conn} />
          </div>
        </div>

        {/* Type 3: AI Synthesis cards */}
        <h3 className="text-[12px] font-sans text-[hsl(var(--text-secondary))] mb-3 mt-8">Type 3: AI-Generated Card</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <VariationLabel name="A: Clearly provisional" description="Dashed border. 'Commit to save' prominent." />
            <AISynthesisCard_A {...sampleAi} />
          </div>
          <div>
            <VariationLabel name="B: Integrated" description="Subtle 'AI uncommitted' tag. Trust the user." />
            <AISynthesisCard_B {...sampleAi} />
          </div>
          <div>
            <VariationLabel name="C: Confidence" description="Confidence bar. Higher = more visual weight." />
            <AISynthesisCard_C {...sampleAi} confidence={sampleAi.confidence} />
          </div>
        </div>

        {/* Type 4: Session cards */}
        <h3 className="text-[12px] font-sans text-[hsl(var(--text-secondary))] mb-3 mt-8">Type 4: Session Card</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <VariationLabel name="A: Compact" description="Two lines max. Amber continue." />
            <SessionCard_A {...sampleSession} />
          </div>
          <div>
            <VariationLabel name="B: Preview" description="3-4 line excerpt with amber border." />
            <SessionCard_B {...sampleSession} />
          </div>
          <div>
            <VariationLabel name="C: Tagged" description="Topic tags for quick scanning." />
            <SessionCard_C {...sampleSession} topics={sampleSession.topics} />
          </div>
        </div>

        {/* Type 5: Job cards */}
        <h3 className="text-[12px] font-sans text-[hsl(var(--text-secondary))] mb-3 mt-8">Type 5: Job In Progress Card</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <VariationLabel name="A: Pulsing border" description="Amber pulse with animated dots." />
            <JobCard_A label="Researching" />
          </div>
          <div>
            <VariationLabel name="B: Shimmer" description="Progress shimmer across background." />
            <JobCard_B label="Researching" />
          </div>
          <div>
            <VariationLabel name="C: Minimal spinner" description="Tiny amber spinner. Least intrusive." />
            <JobCard_C label="Researching" />
          </div>
        </div>

        <Divider />

        {/* ============================================================ */}
        {/* SECTION 5: CONNECTION ANIMATIONS */}
        {/* ============================================================ */}
        <SectionLabel>Section 5 — Connection Card Animations</SectionLabel>
        <button
          onClick={replayAnims}
          className="text-[12px] font-sans text-[hsl(var(--amber))] border border-[hsl(var(--amber-dim))] rounded-md px-3 py-1.5 mb-4 hover:opacity-80 transition-opacity"
        >
          Replay all animations
        </button>

        <div className="space-y-6" key={animKey}>
          {/* Arrival A */}
          <div>
            <VariationLabel name="Arrival A: Quiet arrival" description="Slides down 300ms. Amber dot pulses once." />
            <div style={{ animation: 'arrivalSlideDown 300ms ease-out forwards' }}>
              <div className="relative">
                <div
                  className="absolute -left-3 top-3 w-[6px] h-[6px] rounded-full bg-[hsl(var(--amber))]"
                  style={{ animation: 'dotPulse 600ms ease-in-out forwards' }}
                />
                <ConnectionCard_A {...conn} />
              </div>
            </div>
          </div>

          {/* Arrival B */}
          <div>
            <VariationLabel name="Arrival B: Fade in" description="Fades in 500ms. Amber border draws top to bottom." />
            <div style={{ animation: 'arrivalFadeIn 500ms ease-out forwards', opacity: 0 }}>
              <ConnectionCard_A {...conn} />
            </div>
          </div>

          {/* Arrival C */}
          <div>
            <VariationLabel name="Arrival C: Subtle entrance" description="Instant appear with amber glow that fades over 2s." />
            <div className="relative">
              <div
                className="absolute left-0 top-0 bottom-0 w-[3px] rounded-full"
                style={{
                  backgroundColor: 'hsl(var(--amber))',
                  animation: 'glowFade 2s ease-out forwards',
                  boxShadow: '0 0 12px 2px hsl(var(--amber))',
                }}
              />
              <ConnectionCard_A {...conn} />
            </div>
          </div>

          {/* Commit animations */}
          <h3 className="text-[12px] font-sans text-[hsl(var(--text-secondary))] mt-6 mb-3">Commit Animations</h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <VariationLabel name="Commit 1: Border solid" description="Dashed to solid transition. 300ms." />
              <div
                className="rounded-lg p-3.5 bg-[hsl(var(--card))] border-l-[3px] transition-all duration-300"
                style={{
                  borderStyle: commitStates.a1 ? 'solid' : 'dashed',
                  borderLeftColor: 'hsl(var(--amber))',
                  opacity: commitStates.a1 ? 1 : 0.7,
                  borderRight: '0.5px solid hsl(var(--border))',
                  borderTop: '0.5px solid hsl(var(--border))',
                  borderBottom: '0.5px solid hsl(var(--border))',
                }}
              >
                <p className="text-[13px] font-serif text-[hsl(var(--text-secondary))]">Connection committed</p>
                <button
                  onClick={() => setCommitStates((s) => ({ ...s, a1: !s.a1 }))}
                  className="text-[11px] font-sans text-[hsl(var(--amber))] mt-2"
                >
                  {commitStates.a1 ? 'Reset' : 'Commit'}
                </button>
              </div>
            </div>
            <div>
              <VariationLabel name="Commit 2: Brief brighten" description="Card brightens then normalises. 400ms." />
              <div
                className="rounded-lg p-3.5 border-l-[3px] border-l-[hsl(var(--amber))] border-[0.5px] border-[hsl(var(--border))] transition-all duration-400 relative"
                style={{
                  backgroundColor: commitStates.a2 ? 'hsl(var(--bg-tertiary))' : 'hsl(var(--card))',
                }}
              >
                <p className="text-[13px] font-serif text-[hsl(var(--text-secondary))]">Connection committed</p>
                {commitStates.a2 && (
                  <span className="absolute bottom-2 right-3 text-[10px] font-sans text-[hsl(var(--success))]" style={{ animation: 'arrivalFadeIn 300ms ease-out forwards' }}>
                    committed
                  </span>
                )}
                <button
                  onClick={() => setCommitStates((s) => ({ ...s, a2: !s.a2 }))}
                  className="text-[11px] font-sans text-[hsl(var(--amber))] mt-2"
                >
                  {commitStates.a2 ? 'Reset' : 'Commit'}
                </button>
              </div>
            </div>
            <div>
              <VariationLabel name="Commit 3: Reflow" description="Amber border fades. Card joins normal feed. 500ms." />
              <div
                className="rounded-lg p-3.5 bg-[hsl(var(--card))] border-[0.5px] border-[hsl(var(--border))] transition-all duration-500"
                style={{
                  borderLeftWidth: commitStates.a3 ? '0.5px' : '3px',
                  borderLeftColor: commitStates.a3 ? 'hsl(var(--border))' : 'hsl(var(--amber))',
                }}
              >
                <p className="text-[13px] font-serif text-[hsl(var(--text-secondary))]">Connection committed</p>
                <button
                  onClick={() => setCommitStates((s) => ({ ...s, a3: !s.a3 }))}
                  className="text-[11px] font-sans text-[hsl(var(--amber))] mt-2"
                >
                  {commitStates.a3 ? 'Reset' : 'Commit'}
                </button>
              </div>
            </div>
          </div>
        </div>

        <Divider />

        {/* ============================================================ */}
        {/* SECTION 6: ONBOARDING */}
        {/* ============================================================ */}
        <SectionLabel>Section 6 — Onboarding Flow Variations</SectionLabel>
        <div className="flex gap-2 mb-4">
          <TabButton active={onboardingTab === 'A'} onClick={() => setOnboardingTab('A')}>A: Single Question</TabButton>
          <TabButton active={onboardingTab === 'B'} onClick={() => setOnboardingTab('B')}>B: Full Form</TabButton>
          <TabButton active={!showOnboarding} onClick={() => setShowOnboarding(false)}>Preview</TabButton>
          <TabButton active={showOnboarding} onClick={() => setShowOnboarding(true)}>Live Demo</TabButton>
        </div>
        {showOnboarding ? (
          <div className="border border-[hsl(var(--border))] rounded-lg overflow-hidden h-[600px]">
            {onboardingTab === 'A' ? (
              <Onboarding_A onComplete={() => setShowOnboarding(false)} />
            ) : (
              <Onboarding_B onComplete={() => setShowOnboarding(false)} />
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-[hsl(var(--border))] rounded-lg overflow-hidden bg-[hsl(var(--bg-primary))] p-8 flex flex-col items-center justify-center min-h-[300px]">
              <h1 className="font-serif text-[28px] font-medium text-[hsl(var(--text-primary))]">Lumen</h1>
              <p className="text-[13px] font-sans text-[hsl(var(--text-muted))] mt-1 mb-8">A place for understanding.</p>
              <p className="text-[15px] font-serif text-[hsl(var(--text-secondary))]">What is your craft?</p>
              <div className="w-full max-w-[320px] mt-4">
                <div className="border-b border-[hsl(var(--border))] pb-2" />
              </div>
              <p className="text-[11px] font-sans text-[hsl(var(--text-muted))] mt-3">One question at a time. Enter to advance.</p>
              <p className="text-[11px] font-sans text-[hsl(var(--text-muted))] italic mt-2">Variation A: Spacious, conversational. Communicates each answer matters. Best for setting the tone of intellectual depth.</p>
            </div>
            <div className="border border-[hsl(var(--border))] rounded-lg overflow-hidden bg-[hsl(var(--bg-primary))] p-8 flex flex-col items-center justify-center min-h-[300px]">
              <h1 className="font-serif text-[28px] font-medium text-[hsl(var(--text-primary))]">Lumen</h1>
              <p className="text-[13px] font-sans text-[hsl(var(--text-muted))] mt-1 mb-6">A place for understanding.</p>
              <div className="w-full max-w-[320px] space-y-4">
                <div>
                  <span className="block text-[11px] uppercase tracking-[0.12em] font-sans text-[hsl(var(--text-muted))] mb-1">YOUR CRAFT</span>
                  <div className="h-8 bg-[hsl(var(--card))] border border-[hsl(var(--border-subtle))] rounded-lg" />
                </div>
                <div>
                  <span className="block text-[11px] uppercase tracking-[0.12em] font-sans text-[hsl(var(--text-muted))] mb-1">YOUR NICHE</span>
                  <div className="h-8 bg-[hsl(var(--card))] border border-[hsl(var(--border-subtle))] rounded-lg" />
                </div>
                <div>
                  <span className="block text-[11px] uppercase tracking-[0.12em] font-sans text-[hsl(var(--text-muted))] mb-1">CURRENT FOCUS</span>
                  <div className="h-8 bg-[hsl(var(--card))] border border-[hsl(var(--border-subtle))] rounded-lg" />
                </div>
              </div>
              <p className="text-[11px] font-sans text-[hsl(var(--text-muted))] italic mt-4">Variation B: All fields visible. Efficient, respectful. Better for users who don't want to be walked through.</p>
            </div>
          </div>
        )}

        <Divider />

        {/* ============================================================ */}
        {/* SECTION 7: CHAT PANEL */}
        {/* ============================================================ */}
        <SectionLabel>Section 7 — Chat Panel Variations</SectionLabel>
        <div className="flex gap-2 mb-4">
          <TabButton active={chatTab === 'A'} onClick={() => setChatTab('A')}>A: Side Panel</TabButton>
          <TabButton active={chatTab === 'B'} onClick={() => setChatTab('B')}>B: Overlay Chat</TabButton>
          <TabButton active={chatTab === 'C'} onClick={() => setChatTab('C')}>C: Integrated</TabButton>
        </div>
        <div className="border border-[hsl(var(--border))] rounded-lg overflow-hidden h-[500px]">
          {chatTab === 'A' && <ChatPanel_A craftName={focusData.craft} />}
          {chatTab === 'B' && <ChatPanel_B craftName={focusData.craft} />}
          {chatTab === 'C' && (
            <div className="p-4 h-full overflow-y-auto bg-[hsl(var(--bg-primary))]">
              <ChatPanel_C
                craftName={focusData.craft}
                anchorCapture={{ title: captures[0].title, concepts: captures[0].concepts }}
              />
            </div>
          )}
        </div>
        <div className="mt-3">
          <p className="text-[11px] font-sans text-[hsl(var(--text-muted))] italic">
            {chatTab === 'A' && 'Side panel: clear separation, context chips visible, serif responses feel considered. The amber border on assistant messages distinguishes thinking from operational text.'}
            {chatTab === 'B' && 'Overlay: adds expandable mode for deep sessions. Useful but adds UI complexity. The expand/collapse adds a mode that users need to discover and remember.'}
            {chatTab === 'C' && 'Integrated: conceptually interesting — chat emerges from captures. Honest assessment: this breaks spatial expectations. Users expect chat to be a persistent panel, not inline content. Better as a future experiment.'}
          </p>
        </div>

        <Divider />

        {/* ============================================================ */}
        {/* SECTION 8: TYPOGRAPHY */}
        {/* ============================================================ */}
        <SectionLabel>Section 8 — Typography Configurations</SectionLabel>
        <div className="flex gap-2 mb-4">
          <TabButton active={typoTab === 'A'} onClick={() => setTypoTab('A')}>A: Considered</TabButton>
          <TabButton active={typoTab === 'B'} onClick={() => setTypoTab('B')}>B: Editorial</TabButton>
          <TabButton active={typoTab === 'C'} onClick={() => setTypoTab('C')}>C: Dense</TabButton>
        </div>
        <div
          className="bg-[hsl(var(--bg-primary))] border border-[hsl(var(--border))] rounded-lg overflow-hidden p-4"
          style={{
            fontSize: typoTab === 'C' ? '13px' : typoTab === 'B' ? '16px' : '14px',
            lineHeight: typoTab === 'C' ? '1.55' : typoTab === 'B' ? '1.8' : '1.7',
          }}
        >
          <div style={{ maxWidth: typoTab === 'B' ? '640px' : typoTab === 'C' ? '100%' : '800px', margin: '0 auto' }}>
            {/* Sample card with typography applied */}
            <div
              className="bg-[hsl(var(--card))] rounded-lg border-l-[3px] border-l-[hsl(var(--amber))] border-[0.5px] border-[hsl(var(--border))]"
              style={{ padding: typoTab === 'C' ? '10px' : '14px' }}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5">
                  <span className="w-[5px] h-[5px] rounded-full bg-[hsl(var(--amber))]" />
                  <span style={{ fontSize: '11px' }} className="font-sans text-[hsl(var(--amber))]">Connection found</span>
                </div>
                <span style={{ fontSize: '11px' }} className="font-sans text-[hsl(var(--text-muted))]">5m ago</span>
              </div>
              <p
                className="font-serif text-[hsl(var(--text-primary))]"
                style={{
                  fontSize: typoTab === 'C' ? '13px' : typoTab === 'B' ? '16px' : '14px',
                  fontFamily: typoTab === 'B' ? "'Playfair Display', Georgia, serif" : "Georgia, serif",
                  fontWeight: 500,
                }}
              >
                {conn.newCapture}
              </p>
              <p
                className="font-serif italic text-[hsl(var(--text-secondary))] mt-2"
                style={{
                  fontSize: typoTab === 'C' ? '12px' : typoTab === 'B' ? '14px' : '12px',
                }}
              >
                {conn.reasoning}
              </p>
            </div>

            {/* Sample capture card */}
            <div
              className="bg-[hsl(var(--card))] rounded-lg border-[0.5px] border-[hsl(var(--border))] mt-3"
              style={{ padding: typoTab === 'C' ? '10px' : '14px' }}
            >
              <h3
                className="font-serif text-[hsl(var(--text-primary))]"
                style={{
                  fontSize: typoTab === 'C' ? '13px' : typoTab === 'B' ? '16px' : '14px',
                  fontFamily: typoTab === 'B' ? "'Playfair Display', Georgia, serif" : "Georgia, serif",
                  fontWeight: 500,
                }}
              >
                {captures[1].title}
              </h3>
              {typoTab !== 'C' && captures[1].excerpt && (
                <p className="font-sans text-[hsl(var(--text-secondary))] mt-2" style={{ fontSize: typoTab === 'B' ? '14px' : '12px' }}>
                  {captures[1].excerpt}
                </p>
              )}
              <div className="flex flex-wrap gap-1.5 mt-2">
                {captures[1].concepts.map((c) => (
                  <span key={c} className="font-sans bg-[hsl(var(--muted))] text-[hsl(var(--text-muted))] px-1.5 py-0.5 rounded-full" style={{ fontSize: typoTab === 'C' ? '9px' : '10px' }}>{c}</span>
                ))}
              </div>
            </div>

            {/* Sample session card */}
            <div
              className="bg-[hsl(var(--secondary))] rounded-lg border-[0.5px] border-[hsl(var(--border))] mt-3"
              style={{ padding: typoTab === 'C' ? '10px' : '14px' }}
            >
              <h3
                className="font-serif text-[hsl(var(--text-primary))]"
                style={{
                  fontSize: typoTab === 'C' ? '13px' : typoTab === 'B' ? '16px' : '14px',
                  fontFamily: typoTab === 'B' ? "'Playfair Display', Georgia, serif" : "Georgia, serif",
                  fontWeight: 500,
                }}
              >
                {sessions[0].title}
              </h3>
              <p className="font-serif text-[hsl(var(--text-secondary))] mt-1.5" style={{ fontSize: typoTab === 'C' ? '12px' : '12px' }}>
                {sessions[0].lastMessage}
              </p>
            </div>
          </div>
        </div>
        <div className="mt-3">
          <p className="text-[11px] font-sans text-[hsl(var(--text-muted))] italic">
            {typoTab === 'A' && 'Considered: Georgia 14px, 1.7 line-height. Clean, readable, serious. The baseline that feels right for a thinking tool. Not too precious, not too functional.'}
            {typoTab === 'B' && 'Editorial: Playfair Display 16px, 1.8 line-height. Beautiful for reading. Each card feels like a published note. Weakness: makes the UI feel magazine-like — the tool retreats behind the content. Best paired with the editorial column layout.'}
            {typoTab === 'C' && 'Dense: Georgia 13px, 1.55 line-height. Maximum information per viewport. Good for power users. Weakness: extended reading becomes tiring — the tighter line-height reduces the contemplative quality.'}
          </p>
        </div>

        <Divider />

        {/* ============================================================ */}
        {/* SECTION 9: CHAT + CONTEXT SIDEBAR */}
        {/* ============================================================ */}
        <SectionLabel>Section 9 — Chat with Context Sidebar Variations</SectionLabel>
        <div className="bg-[hsl(var(--card))] rounded-lg p-4 mb-4">
          <p className="text-[13px] font-sans text-[hsl(var(--text-secondary))] leading-relaxed mb-3">
            Four approaches to letting users bring their captures into chat as context.
            The core question: how much should the system do automatically vs. how much control does the user want?
          </p>
          <div className="space-y-2 text-[12px] font-sans text-[hsl(var(--text-secondary))]">
            <p><span className="text-[hsl(var(--amber))]">Recommended:</span> D (Auto-context) as default with A (Split panel) available as a power-user mode. The auto-context approach fits Lumen's philosophy — the system does the intelligence work, the user corrects. But serious users will sometimes want to manually assemble context for a specific question, and the split panel gives them that control.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 mb-4">
          <TabButton active={chatCtxTab === 'A'} onClick={() => setChatCtxTab('A')}>A: Split Panel</TabButton>
          <TabButton active={chatCtxTab === 'B'} onClick={() => setChatCtxTab('B')}>B: @-Mention Inline</TabButton>
          <TabButton active={chatCtxTab === 'C'} onClick={() => setChatCtxTab('C')}>C: Drag-and-Drop Well</TabButton>
          <TabButton active={chatCtxTab === 'D'} onClick={() => setChatCtxTab('D')}>D: Auto-Context</TabButton>
        </div>
        <div className="border border-[hsl(var(--border))] rounded-lg overflow-hidden h-[560px]">
          {chatCtxTab === 'A' && <ChatContext_A />}
          {chatCtxTab === 'B' && <ChatContext_B />}
          {chatCtxTab === 'C' && <ChatContext_C />}
          {chatCtxTab === 'D' && <ChatContext_D />}
        </div>
        <div className="mt-3 space-y-2">
          <p className="text-[11px] font-sans text-[hsl(var(--text-muted))] italic">
            {chatCtxTab === 'A' && 'Split Panel: persistent sidebar with mini feed + search. Click to pin captures as context. Chips appear above input. Most explicit control. Like NotebookLM\'s source panel — the user deliberately assembles their context before asking. Strength: full visibility of what the AI sees. Weakness: takes screen space, requires deliberate curation.'}
            {chatCtxTab === 'B' && '@-Mention Inline: type @ in the input to open a dropdown of captures. Reference them inline like Cursor\'s @file or Notion\'s @page. Also includes an AI "suggested context" drawer. Strength: keyboard-native, no screen real estate cost. Weakness: requires remembering the @ convention, harder to browse captures visually.'}
            {chatCtxTab === 'C' && 'Drag-and-Drop Well: sidebar shows draggable mini cards. Drag them into a context well above the chat. Physical, tactile. Like Figma layers → canvas. Also has click-to-add fallback. Strength: spatial and satisfying, makes context feel tangible. Weakness: drag-and-drop is clunky on mobile, adds interaction complexity.'}
            {chatCtxTab === 'D' && 'Auto-Context: no sidebar by default. AI automatically selects relevant captures based on conversation. Collapsible strip shows what\'s informing the conversation. User can remove auto-picks or open a slide-out search to add more. Strength: lowest friction, trusts the intelligence layer. Weakness: user must trust the system\'s judgment — can feel opaque early on.'}
          </p>
        </div>

        <Divider />

        {/* Footer */}
        <div className="text-center py-8">
          <p className="text-[12px] font-sans text-[hsl(var(--text-muted))]">
            Lumen UI/UX Showcase — Built overnight for morning review
          </p>
          <p className="text-[11px] font-sans text-[hsl(var(--text-muted))] mt-1">
            All variations rendered on #0D0C0A background with the Lumen colour system
          </p>
        </div>
      </div>
    </div>
  );
};

export default Showcase;
