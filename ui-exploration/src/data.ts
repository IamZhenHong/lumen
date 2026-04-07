// ============================================================
// REALISTIC PLACEHOLDER DATA
// Craft: Entrepreneurship | Niche: B2B SaaS
// ============================================================

export const profile = {
  craft: 'Entrepreneurship',
  niche: 'B2B SaaS',
  currentFocus: 'Building a product-led growth engine for developer tools',
  openQuestions: [
    'How do you build genuine community around a technical product without it feeling manufactured?',
    'What separates PLG companies that retain from those that churn after trial?',
    'When should founder-led sales give way to a repeatable process?',
  ],
};

export interface Capture {
  id: string;
  title: string;
  content: string;
  type: 'note' | 'reflection' | 'reference' | 'inspiration' | 'citation';
  source: 'TEXT' | 'URL';
  url?: string;
  concepts: string[];
  timestamp: string;
  relativeTime: string;
}

export const captures: Capture[] = [
  {
    id: 'c1',
    title: 'The best developer tools sell themselves through the workflow',
    content: 'Developers don\'t want to be sold to. They want to discover something that makes their existing workflow faster. The product has to live where they already work — terminal, editor, CI pipeline. If they have to context-switch to use you, you\'ve already lost.',
    type: 'reflection',
    source: 'TEXT',
    concepts: ['developer experience', 'product-led growth', 'workflow integration'],
    timestamp: '2026-04-07T09:14:00Z',
    relativeTime: '2 hours ago',
  },
  {
    id: 'c2',
    title: 'Stripe\'s documentation as a growth lever',
    content: 'Stripe didn\'t just document their API — they made their docs the best onboarding experience in payments. Every code example was copy-pasteable, every edge case was addressed. The docs were the product demo. This is the template for developer PLG.',
    type: 'reference',
    source: 'URL',
    url: 'https://stripe.com/docs',
    concepts: ['documentation', 'developer onboarding', 'Stripe'],
    timestamp: '2026-04-06T15:30:00Z',
    relativeTime: '20 hours ago',
  },
  {
    id: 'c3',
    title: 'Retention is the only metric that matters in PLG',
    content: 'Talked to three founders this week who all had the same story: tons of signups, terrible activation. The funnel isn\'t signup → paid. It\'s signup → aha moment → habit → paid. Most PLG companies optimize the wrong transition.',
    type: 'note',
    source: 'TEXT',
    concepts: ['retention', 'activation', 'PLG metrics'],
    timestamp: '2026-04-05T22:45:00Z',
    relativeTime: '2 days ago',
  },
  {
    id: 'c4',
    title: 'The unbundling of Salesforce created the modern SaaS playbook',
    content: 'Every category of B2B software follows the same arc: a monolith gets unbundled by focused tools, then the best focused tools start bundling again. CRM → Sales engagement + Revenue intelligence + CPQ + CS. Understanding where you are in this cycle determines your competitive strategy.',
    type: 'reflection',
    source: 'TEXT',
    concepts: ['market dynamics', 'bundling theory', 'competitive strategy'],
    timestamp: '2026-04-04T14:20:00Z',
    relativeTime: '3 days ago',
  },
  {
    id: 'c5',
    title: 'Lenny Rachitsky on bottom-up SaaS adoption',
    content: '"The best PLG companies make individual users successful before asking the company to pay. Slack, Figma, Notion — they all started with a single user solving a personal problem, then expanding to the team." This aligns with the land-and-expand playbook.',
    type: 'citation',
    source: 'URL',
    url: 'https://www.lennysnewsletter.com/p/bottom-up-saas',
    concepts: ['bottom-up adoption', 'land and expand', 'PLG'],
    timestamp: '2026-04-03T10:00:00Z',
    relativeTime: '4 days ago',
  },
  {
    id: 'c6',
    title: 'Community ≠ Discord server',
    content: 'Real community in B2B is when customers teach each other things the company hasn\'t documented yet. It\'s user-generated knowledge. A Discord with 5,000 members and no organic discussion is a notification channel, not a community.',
    type: 'reflection',
    source: 'TEXT',
    concepts: ['community building', 'user-generated content', 'B2B community'],
    timestamp: '2026-04-02T19:30:00Z',
    relativeTime: '5 days ago',
  },
  {
    id: 'c7',
    title: 'Pricing page as the most important product page',
    content: 'Your pricing page is where intent meets friction. Every B2B SaaS company I\'ve studied that grew past $10M ARR had a pricing page that made the free→paid transition feel inevitable, not coercive. Transparent tiers. Clear value per tier. No "contact us" on the first two tiers.',
    type: 'note',
    source: 'TEXT',
    concepts: ['pricing strategy', 'conversion optimization', 'transparency'],
    timestamp: '2026-04-01T08:15:00Z',
    relativeTime: '6 days ago',
  },
  {
    id: 'c8',
    title: 'Paul Graham — Do Things That Don\'t Scale',
    content: '"The most common unscalable thing founders have to do at the start is recruit users manually." Applied to developer tools: this means personally onboarding the first 100 users. Understanding their workflow. Watching them use the product over their shoulder.',
    type: 'citation',
    source: 'URL',
    url: 'http://paulgraham.com/ds.html',
    concepts: ['founder-led sales', 'early stage', 'manual onboarding'],
    timestamp: '2026-03-31T20:00:00Z',
    relativeTime: '1 week ago',
  },
  {
    id: 'c9',
    title: 'The "aha moment" in developer tools is the first successful API call',
    content: 'After analyzing 8 developer tool companies, the pattern is clear: time to first API call predicts retention better than any other metric. Twilio knew this. Stripe knew this. The entire onboarding should be optimized to get the developer to a working integration in under 5 minutes.',
    type: 'reflection',
    source: 'TEXT',
    concepts: ['aha moment', 'time to value', 'developer onboarding'],
    timestamp: '2026-03-29T16:45:00Z',
    relativeTime: '9 days ago',
  },
  {
    id: 'c10',
    title: 'Network effects in B2B are underrated',
    content: 'B2B SaaS doesn\'t have to be a linear grind. Tools that create data network effects — where each user\'s data makes the product better for all users — build moats that pure feature competition can\'t overcome. Think Clearbit, ZoomInfo, or even how Figma\'s community templates create value.',
    type: 'inspiration',
    source: 'TEXT',
    concepts: ['network effects', 'data moats', 'competitive advantage'],
    timestamp: '2026-03-27T11:30:00Z',
    relativeTime: '11 days ago',
  },
  {
    id: 'c11',
    title: 'The founder-sales to sales-team transition kills companies',
    content: 'Three companies I know died at the handoff from founder selling to hired AEs. The founder sells on vision and authenticity. The AE sells on a script. The gap is enormous. You need an intermediate step: founder trains AE by selling together for 3 months, not by writing a playbook.',
    type: 'reflection',
    source: 'TEXT',
    concepts: ['founder-led sales', 'sales scaling', 'organizational transition'],
    timestamp: '2026-03-25T09:00:00Z',
    relativeTime: '13 days ago',
  },
  {
    id: 'c12',
    title: 'Why open-source is the ultimate PLG strategy for developer tools',
    content: 'Open-source solves trust, distribution, and feedback simultaneously. Developers trust what they can read. They share what they contribute to. And GitHub stars are the cheapest form of social proof in the developer market. The managed cloud version sells itself once the OSS version has adoption.',
    type: 'reference',
    source: 'URL',
    url: 'https://future.com/open-source-growth',
    concepts: ['open source', 'trust', 'developer distribution'],
    timestamp: '2026-03-22T14:15:00Z',
    relativeTime: '16 days ago',
  },
];

export interface Connection {
  id: string;
  sourceCapture: Capture;
  targetCapture: Capture;
  reasoning: string;
  strength: number;
  status: 'pending' | 'committed' | 'dismissed';
}

export const connections: Connection[] = [
  {
    id: 'conn1',
    sourceCapture: captures[0], // developer tools sell through workflow
    targetCapture: captures[8], // aha moment is first API call
    reasoning: 'Both observations converge on the same principle: developer tools succeed when they eliminate friction in the existing workflow rather than creating new destinations. The "aha moment" being a successful API call is the concrete manifestation of "living where developers already work" — the integration IS the product experience. This suggests your PLG engine should be measured not by signups but by time-to-integration.',
    strength: 0.89,
    status: 'pending',
  },
  {
    id: 'conn2',
    sourceCapture: captures[5], // community ≠ discord
    targetCapture: captures[9], // network effects in B2B
    reasoning: 'Your insight about real community being user-generated knowledge directly maps to data network effects. When customers teach each other things the company hasn\'t documented, they\'re creating a knowledge network that makes the product more valuable for everyone — exactly the data moat you identified as the underrated B2B advantage. The bridge between these ideas is that community IS the network effect, but only when it produces artifacts (templates, guides, integrations) rather than just conversation.',
    strength: 0.82,
    status: 'pending',
  },
];

export interface Synthesis {
  id: string;
  content: string;
  sourceCaptureIds: string[];
  status: 'pending' | 'committed' | 'dismissed';
}

export const synthesis: Synthesis = {
  id: 'syn1',
  content: 'Across your last twelve captures, a coherent thesis is emerging: the most defensible B2B SaaS companies are those that collapse the distance between product usage and value creation to near zero. Stripe did it with docs-as-demo. Open-source does it with code-as-trust. PLG does it with usage-as-sales. The pattern underneath all of these is the same — remove every intermediary between the person doing the work and the product solving their problem. Your current focus on building a PLG engine for developer tools sits at the intersection of all three strategies. The open question is which layer to own: the workflow (where the developer lives), the knowledge (what the community creates), or the data (what accumulates with usage).',
  sourceCaptureIds: ['c1', 'c2', 'c5', 'c9', 'c12'],
  status: 'pending',
};

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export const chatMessages: ChatMessage[] = [
  {
    id: 'msg1',
    role: 'user',
    content: 'I keep coming back to this idea that developer tools need to live inside existing workflows. But every dev tool startup I talk to is building a standalone dashboard. Am I wrong about this?',
  },
  {
    id: 'msg2',
    role: 'assistant',
    content: 'You\'re not wrong — and your own captures support this strongly. Your reflection on workflow integration from two hours ago directly echoes what you noted about Stripe nine days ago: the most successful developer tools don\'t ask developers to leave their environment. Stripe embedded in the code. Figma embedded in the browser. GitHub Actions embedded in the repo.\n\nThe dashboard companies you\'re seeing are likely optimizing for demo-ability and investor legibility rather than actual developer adoption. A CLI tool or editor extension is harder to screenshot in a pitch deck.\n\nBut there\'s a nuance in your "aha moment" capture worth revisiting — the first successful API call predicts retention. This suggests the dashboard might work as a *secondary* surface for analytics and team management, while the primary interaction remains in-editor or in-terminal. The question is sequencing: build the workflow integration first, then the dashboard, or vice versa.',
  },
  {
    id: 'msg3',
    role: 'user',
    content: 'That sequencing question is exactly what I\'m stuck on. What do my notes suggest about the right order?',
  },
  {
    id: 'msg4',
    role: 'assistant',
    content: 'Your captures point clearly in one direction. Three things converge:\n\n1. Your Paul Graham note — "do things that don\'t scale" applied to dev tools means personally watching developers use the product. You can\'t do that with a dashboard they visit once a week. You need to be in their daily workflow.\n\n2. Your retention insight — "signup → aha moment → habit → paid." The habit forms where the developer already has habits. That\'s the terminal and the editor, not a new tab.\n\n3. Your open-source observation — trust comes from code developers can read, and distribution comes from tools they naturally share. Both of these are workflow-native behaviors.\n\nThe order: CLI/extension first. Get 100 developers using it daily in their actual workflow. Then build the dashboard as the team management and analytics layer that justifies the enterprise contract. The individual developer is the wedge; the dashboard is the expansion surface.',
  },
];

export interface Session {
  id: string;
  title: string;
  lastExcerpt: string;
  timestamp: string;
  relativeTime: string;
}

export const sessions: Session[] = [
  {
    id: 'ses1',
    title: 'Workflow-first vs dashboard-first GTM',
    lastExcerpt: 'The order: CLI/extension first. Get 100 developers using it daily...',
    timestamp: '2026-04-07T08:30:00Z',
    relativeTime: '3 hours ago',
  },
];

export interface Job {
  id: string;
  captureTitle: string;
  type: string;
  status: 'processing' | 'completed';
}

export const activeJob: Job = {
  id: 'job1',
  captureTitle: 'Researching: competitive landscape of CLI-first dev tools',
  type: 'encounter',
  status: 'processing',
};
