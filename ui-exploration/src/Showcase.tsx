import { useState } from 'react';
import OnboardingA from './screens/onboarding/OnboardingA';
import OnboardingB from './screens/onboarding/OnboardingB';
import OnboardingC from './screens/onboarding/OnboardingC';
import FeedA from './screens/feed/FeedA';
import FeedB from './screens/feed/FeedB';
import FeedC from './screens/feed/FeedC';
import {
  ArrivalA, ArrivalB, ArrivalC,
  Commit1, Commit2, Commit3,
} from './screens/connection/ConnectionAnimations';
import ChatA from './screens/chat/ChatA';
import ChatB from './screens/chat/ChatB';
import ChatC from './screens/chat/ChatC';

// ============================================================
// SHOWCASE — The deliverable
// ============================================================

function SectionHeader({ id, title, description }: {
  id: string; title: string; description: string;
}) {
  return (
    <div id={id} style={{
      marginBottom: 32,
      paddingTop: 48,
      borderTop: '1px solid var(--border)',
    }}>
      <h2 style={{
        fontFamily: 'var(--font-serif)',
        fontSize: 24,
        fontWeight: 400,
        color: 'var(--text-primary)',
        marginBottom: 8,
      }}>
        {title}
      </h2>
      <p style={{
        fontSize: 13,
        color: 'var(--text-secondary)',
        lineHeight: 1.6,
      }}>
        {description}
      </p>
    </div>
  );
}

function VariationLabel({ label, description }: {
  label: string; description: string;
}) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{
        fontSize: 11,
        letterSpacing: '0.1em',
        textTransform: 'uppercase',
        color: 'var(--amber)',
        fontFamily: 'var(--font-sans)',
        fontWeight: 500,
        marginBottom: 4,
      }}>
        {label}
      </div>
      <div style={{
        fontSize: 12,
        color: 'var(--text-muted)',
        fontFamily: 'var(--font-sans)',
      }}>
        {description}
      </div>
    </div>
  );
}

function ScreenFrame({ children, height = 600 }: {
  children: React.ReactNode;
  height?: number;
}) {
  return (
    <div style={{
      border: '1px solid var(--border)',
      borderRadius: 10,
      overflow: 'hidden',
      height,
      background: 'var(--bg-primary)',
      position: 'relative',
    }}>
      <div style={{
        height: '100%',
        overflowY: 'auto',
        overflowX: 'hidden',
      }}>
        {children}
      </div>
    </div>
  );
}

export default function Showcase() {
  const [activeTab, setActiveTab] = useState('recommendation');

  const navItems = [
    { id: 'recommendation', label: 'Recommendation' },
    { id: 'onboarding', label: '1. Onboarding' },
    { id: 'feed', label: '2. Feed' },
    { id: 'connection', label: '3. Connection Card' },
    { id: 'chat', label: '4. Chat Panel' },
  ];

  return (
    <div style={{
      background: 'var(--bg-primary)',
      minHeight: '100vh',
      color: 'var(--text-primary)',
    }}>
      {/* Fixed nav */}
      <nav style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        background: 'var(--bg-primary)',
        borderBottom: '1px solid var(--border)',
        padding: '12px 32px',
        display: 'flex',
        alignItems: 'center',
        gap: 24,
      }}>
        <span style={{
          fontFamily: 'var(--font-serif)',
          fontSize: 16,
          color: 'var(--text-primary)',
          marginRight: 16,
        }}>
          Lumen UI Exploration
        </span>
        {navItems.map(item => (
          <a
            key={item.id}
            href={`#${item.id}`}
            onClick={e => { e.preventDefault(); setActiveTab(item.id); document.getElementById(item.id)?.scrollIntoView({ behavior: 'smooth' }); }}
            style={{
              fontSize: 12,
              color: activeTab === item.id ? 'var(--amber)' : 'var(--text-muted)',
              fontFamily: 'var(--font-sans)',
              textDecoration: 'none',
              cursor: 'pointer',
              transition: 'color 0.15s ease',
            }}
          >
            {item.label}
          </a>
        ))}
      </nav>

      {/* Content */}
      <div style={{
        maxWidth: 1400,
        margin: '0 auto',
        padding: '0 32px 64px',
      }}>
        {/* ============================================================ */}
        {/* SECTION 0: DESIGN RECOMMENDATION */}
        {/* ============================================================ */}
        <div id="recommendation" style={{ paddingTop: 48 }}>
          <h1 style={{
            fontFamily: 'var(--font-serif)',
            fontSize: 28,
            fontWeight: 400,
            color: 'var(--text-primary)',
            marginBottom: 8,
          }}>
            Design Recommendation
          </h1>
          <p style={{
            fontSize: 13,
            color: 'var(--text-secondary)',
            marginBottom: 32,
          }}>
            After building and reviewing all variations.
          </p>

          <div style={{
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border)',
            borderRadius: 10,
            padding: 32,
            lineHeight: 1.8,
          }}>
            <div style={{
              fontFamily: 'var(--font-serif)',
              fontSize: 15,
              color: 'var(--text-primary)',
              marginBottom: 24,
            }}>
              <p style={{ marginBottom: 16 }}>
                <strong style={{ color: 'var(--amber)', fontWeight: 500 }}>Onboarding: Variation C — "The Manifesto"</strong>
                <br />
                The manifesto creates the right first impression. Most knowledge tools open with a generic form. The prose page immediately signals that this product understands who you are. The form itself is identical to B, but the emotional threshold of clicking "Begin" creates investment. A (single question) is elegant but feels slow when you know what you want to type. B (full form) is efficient but forgettable.
              </p>
              <p style={{ marginBottom: 16 }}>
                <strong style={{ color: 'var(--amber)', fontWeight: 500 }}>Feed: Variation A — "Pinterest Masonry"</strong>
                <br />
                The unequal two-column layout creates visual rhythm that a single column or three-column grid cannot. The 58/38 split gives connection cards room to breathe on the left while captures accumulate naturally on the right. B (editorial) is beautiful for reading but hides too much content below the fold — a knowledge worker with 50+ captures needs density. C (three columns) has the density but becomes noisy; the eye has no clear entry point. A splits the difference: enough density to feel alive, enough asymmetry to feel curated.
              </p>
              <p style={{ marginBottom: 16 }}>
                <strong style={{ color: 'var(--amber)', fontWeight: 500 }}>Connection Card: Arrival B + Commit 2</strong>
                <br />
                Arrival B (materialise) is the right choice because the border drawing from top to bottom gives the card a sense of being constructed, which matches what the system actually did — it built this connection from your data. A (slide down) is too generic; every notification slides down. C (instant with glow) is dramatic but the glow feels decorative, violating the design system. For commit: Option 2 (brighten then normalise) is the most satisfying because the brief brightness provides tactile feedback without transforming the card beyond recognition.
              </p>
              <p style={{ marginBottom: 16 }}>
                <strong style={{ color: 'var(--amber)', fontWeight: 500 }}>Chat Panel: Variation B — "Expandable"</strong>
                <br />
                The expandable panel gives users control over their focus mode. The 40% default keeps the feed visible for context while chatting. Expanding to 75% for deep sessions acknowledges that some conversations need full attention. A (fixed) works but feels rigid. C (inline thread) is conceptually interesting — anchoring a chat to a capture is a powerful idea — but in practice it creates awkward scroll dynamics and the thread line feels fragile at long conversation lengths. Consider extracting C's anchor-to-capture concept as a feature within B.
              </p>
              <p style={{ marginBottom: 0 }}>
                <strong style={{ color: 'var(--amber)', fontWeight: 500 }}>What surprised me:</strong>
                <span style={{ color: 'var(--text-secondary)' }}> How much the serif/sans-serif split affects perceived seriousness. When the reasoning text in connection cards is set in italic Playfair Display, it reads as considered thought. In sans-serif it would read as a notification. The typography rule is doing more work than any colour or layout choice.</span>
              </p>
              <p style={{ marginTop: 12 }}>
                <strong style={{ color: 'var(--amber)', fontWeight: 500 }}>What did not work:</strong>
                <span style={{ color: 'var(--text-secondary)' }}> The 70% opacity on uncommitted synthesis cards makes them too hard to read. The intent — signalling uncommitted state — is correct, but opacity should be 85% minimum. Also, the monospace concept pills at 10px are too small on high-density screens; they should be 11px.</span>
              </p>
            </div>
          </div>

          {/* Design principles */}
          <div style={{
            marginTop: 24,
            fontSize: 13,
            color: 'var(--text-secondary)',
            fontStyle: 'italic',
            fontFamily: 'var(--font-serif)',
            lineHeight: 1.7,
          }}>
            Lumen's interface is a workspace, not a dashboard — every element either contains meaning or creates space for meaning; decoration is absence. Amber is reserved for moments where the system has found something worth your attention. The design earns trust through restraint.
          </div>
        </div>

        {/* ============================================================ */}
        {/* SECTION 1: ONBOARDING */}
        {/* ============================================================ */}
        <SectionHeader
          id="onboarding"
          title="1. Onboarding"
          description="The first thing a new user sees. Must communicate in 10 seconds: this was made for someone serious."
        />

        {/* Variation A */}
        <VariationLabel label="Variation A" description="The single question — one at a time, fading transitions, no progress bar" />
        <ScreenFrame height={500}>
          <OnboardingA />
        </ScreenFrame>

        <div style={{ height: 32 }} />

        {/* Variation B */}
        <VariationLabel label="Variation B" description="The full form — all fields visible, serious, quiet, no encouragement copy" />
        <ScreenFrame height={700}>
          <OnboardingB />
        </ScreenFrame>

        <div style={{ height: 32 }} />

        {/* Variation C */}
        <VariationLabel label="Variation C" description="The manifesto — prose that speaks directly, then the form" />
        <ScreenFrame height={600}>
          <OnboardingC />
        </ScreenFrame>

        {/* ============================================================ */}
        {/* SECTION 2: FEED */}
        {/* ============================================================ */}
        <SectionHeader
          id="feed"
          title="2. Feed"
          description="The primary screen. All five card types: capture, connection, AI synthesis, session, job in progress."
        />

        {/* Variation A */}
        <VariationLabel label="Variation A" description="Pinterest masonry — two unequal columns (58%/38%), connection cards float to top" />
        <ScreenFrame height={900}>
          <FeedA />
        </ScreenFrame>

        <div style={{ height: 32 }} />

        {/* Variation B */}
        <VariationLabel label="Variation B" description="Editorial — single centred column, max 640px, curated morning briefing feel" />
        <ScreenFrame height={900}>
          <FeedB />
        </ScreenFrame>

        <div style={{ height: 32 }} />

        {/* Variation C */}
        <VariationLabel label="Variation C" description="Density — three equal columns, compact cards, research dashboard feeling" />
        <ScreenFrame height={900}>
          <FeedC />
        </ScreenFrame>

        {/* ============================================================ */}
        {/* SECTION 3: CONNECTION CARD ANIMATIONS */}
        {/* ============================================================ */}
        <SectionHeader
          id="connection"
          title="3. Connection Card Animations"
          description="The most important moment: the system found something. Three arrival animations, three commit animations."
        />

        <h3 style={{
          fontFamily: 'var(--font-serif)',
          fontSize: 18,
          fontWeight: 400,
          color: 'var(--text-primary)',
          marginBottom: 24,
        }}>
          Arrival Animations
        </h3>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 24,
          marginBottom: 48,
        }}>
          <div>
            <VariationLabel label="Arrival A" description="Quiet arrival — slides down 300ms, dot pulses once" />
            <div style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border)',
              borderRadius: 10,
              padding: 20,
            }}>
              <ArrivalA />
            </div>
          </div>
          <div>
            <VariationLabel label="Arrival B" description="Materialise — fade in 500ms, border draws top to bottom" />
            <div style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border)',
              borderRadius: 10,
              padding: 20,
            }}>
              <ArrivalB />
            </div>
          </div>
          <div>
            <VariationLabel label="Arrival C" description="Instant with glow — appears instantly, amber glow fades 2s" />
            <div style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border)',
              borderRadius: 10,
              padding: 20,
            }}>
              <ArrivalC />
            </div>
          </div>
        </div>

        <h3 style={{
          fontFamily: 'var(--font-serif)',
          fontSize: 18,
          fontWeight: 400,
          color: 'var(--text-primary)',
          marginBottom: 24,
        }}>
          Commit Animations
        </h3>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 24,
          marginBottom: 48,
        }}>
          <div>
            <VariationLabel label="Commit 1" description="Border dashed to solid, opacity 0.7 to 1.0" />
            <div style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border)',
              borderRadius: 10,
              padding: 20,
            }}>
              <Commit1 />
            </div>
          </div>
          <div>
            <VariationLabel label="Commit 2" description="Brightens briefly, 'Committed' label fades in" />
            <div style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border)',
              borderRadius: 10,
              padding: 20,
            }}>
              <Commit2 />
            </div>
          </div>
          <div>
            <VariationLabel label="Commit 3" description="Reflows into feed, loses amber border, becomes capture card" />
            <div style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border)',
              borderRadius: 10,
              padding: 20,
            }}>
              <Commit3 />
            </div>
          </div>
        </div>

        {/* ============================================================ */}
        {/* SECTION 4: CHAT PANEL */}
        {/* ============================================================ */}
        <SectionHeader
          id="chat"
          title="4. Chat Panel"
          description="The assistant knows your craft from the start. Three layout variations for the conversation interface."
        />

        {/* Variation A */}
        <VariationLabel label="Variation A" description="Side panel — fixed right panel 40% width, feed visible on left" />
        <ScreenFrame height={700}>
          <ChatA />
        </ScreenFrame>

        <div style={{ height: 32 }} />

        {/* Variation B */}
        <VariationLabel label="Variation B" description="Expandable — toggles 40% to 75% width, feed collapses to icon strip" />
        <ScreenFrame height={700}>
          <ChatB />
        </ScreenFrame>

        <div style={{ height: 32 }} />

        {/* Variation C */}
        <VariationLabel label="Variation C" description="Inline thread — chat anchored to specific capture, no separate panel" />
        <ScreenFrame height={700}>
          <ChatC />
        </ScreenFrame>

        {/* Footer */}
        <div style={{
          marginTop: 64,
          paddingTop: 24,
          borderTop: '1px solid var(--border)',
          fontSize: 12,
          color: 'var(--text-muted)',
          fontFamily: 'var(--font-sans)',
        }}>
          Lumen UI Exploration — Built for comparison. See DESIGN_LOG.md for full assessment.
        </div>
      </div>
    </div>
  );
}
