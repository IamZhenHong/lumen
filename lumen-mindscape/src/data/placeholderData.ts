// Placeholder data for Lumen showcase — Entrepreneurship craft
// Used consistently across all component variations

export interface CaptureItem {
  id: string;
  title: string;
  type: 'note' | 'reference' | 'reflection' | 'question';
  source: 'TEXT' | 'URL';
  timestamp: string;
  concepts: string[];
  domain?: string;
  excerpt?: string;
}

export interface ConnectionItem {
  id: string;
  newCapture: string;
  connectedCapture: string;
  connectedTimestamp: string;
  reasoning: string;
  timestamp: string;
}

export interface SessionItem {
  id: string;
  title: string;
  lastMessage: string;
  timestamp: string;
  topics?: string[];
}

export interface AISynthesisItem {
  id: string;
  type: 'synthesis' | 'research';
  content: string;
  confidence?: number;
}

export interface FocusData {
  craft: string;
  niche: string;
  focus: string;
  questions: string[];
}

export const focusData: FocusData = {
  craft: 'Entrepreneurship',
  niche: 'Enterprise B2B SaaS',
  focus: 'Converting enterprise trials to annual contracts',
  questions: [
    'Why do enterprise trials stall at the security review stage?',
    'What makes a champion inside the org actually push for procurement?',
    'Is there a repeatable pattern for multi-stakeholder buy-in?',
  ],
};

export const captures: CaptureItem[] = [
  {
    id: 'c1',
    title: 'The real bottleneck in enterprise sales is not the product — it is the buyer\'s internal politics',
    type: 'reflection',
    source: 'TEXT',
    timestamp: '12m ago',
    concepts: ['enterprise sales', 'buyer psychology', 'internal politics'],
    excerpt: 'After three failed enterprise deals this quarter, the pattern is clear. The product demo goes well. The champion loves it. Then it enters procurement and dies.',
  },
  {
    id: 'c2',
    title: 'How Figma won enterprise: bottoms-up adoption and the power of the free tier',
    type: 'reference',
    source: 'URL',
    timestamp: '1h ago',
    concepts: ['PLG', 'enterprise adoption', 'Figma'],
    domain: 'every.to',
    excerpt: 'Figma\'s enterprise strategy was never top-down. Individual designers started using the free version, created dependency, and the procurement request came from inside.',
  },
  {
    id: 'c3',
    title: 'Security questionnaires as a conversion filter — most startups underinvest here',
    type: 'note',
    source: 'TEXT',
    timestamp: '3h ago',
    concepts: ['security review', 'enterprise readiness', 'conversion'],
    excerpt: 'We lost Acme Corp because we couldn\'t fill out their 200-question security form fast enough. The champion moved to a competitor that had SOC2 ready.',
  },
  {
    id: 'c4',
    title: 'Winning by a process of elimination: B2B positioning strategy',
    type: 'reference',
    source: 'URL',
    timestamp: '5h ago',
    concepts: ['positioning', 'B2B strategy', 'differentiation'],
    domain: 'longform.asmartbear.com',
    excerpt: 'The strongest enterprise positioning is not "we are better" but "we are the only ones who do X." Elimination framing reduces the competitive set to one.',
  },
  {
    id: 'c5',
    title: 'What is the minimum viable enterprise product? Not features — compliance and integrations.',
    type: 'reflection',
    source: 'TEXT',
    timestamp: '8h ago',
    concepts: ['MVEP', 'compliance', 'integrations'],
  },
  {
    id: 'c6',
    title: 'The SaaS pricing page is not about price — it is about self-selection',
    type: 'reference',
    source: 'URL',
    timestamp: '1d ago',
    concepts: ['pricing', 'self-selection', 'conversion'],
    domain: 'priceintelligently.com',
  },
  {
    id: 'c7',
    title: 'Annual contracts should be the default, not the upsell',
    type: 'note',
    source: 'TEXT',
    timestamp: '2d ago',
    concepts: ['pricing strategy', 'annual contracts', 'retention'],
  },
  {
    id: 'c8',
    title: 'Multi-threading in enterprise sales: why one champion is never enough',
    type: 'reference',
    source: 'URL',
    timestamp: '3d ago',
    concepts: ['multi-threading', 'enterprise sales', 'risk'],
    domain: 'saastr.com',
    excerpt: 'If your deal depends on one person, you don\'t have a deal — you have a hope. Multi-threading means building relationships with 3-5 stakeholders.',
  },
];

export const connections: ConnectionItem[] = [
  {
    id: 'conn1',
    newCapture: 'The real bottleneck in enterprise sales is not the product — it is the buyer\'s internal politics',
    connectedCapture: 'Multi-threading in enterprise sales: why one champion is never enough',
    connectedTimestamp: '3 days ago',
    reasoning: 'Your reflection about internal politics directly explains why multi-threading matters. A single champion navigates their own politics but cannot solve cross-departmental resistance. The connection suggests your conversion problem may be a relationship-breadth problem.',
    timestamp: '5m ago',
  },
  {
    id: 'conn2',
    newCapture: 'Security questionnaires as a conversion filter — most startups underinvest here',
    connectedCapture: 'What is the minimum viable enterprise product? Not features — compliance and integrations.',
    connectedTimestamp: '8 hours ago',
    reasoning: 'These two captures form a thesis: enterprise readiness is not a feature problem but an infrastructure problem. The security questionnaire failure is a concrete example of the MVEP insight. Together they suggest a clear priority for the next quarter.',
    timestamp: '2m ago',
  },
];

export const aiSynthesis: AISynthesisItem[] = [
  {
    id: 'ai1',
    type: 'synthesis',
    content: 'Across your last 8 captures, a pattern emerges: you consistently frame enterprise conversion as a product problem, but every concrete failure you describe is a process problem — security reviews, procurement cycles, stakeholder alignment. The gap between your framing and your evidence may be the most important thing to examine.',
    confidence: 0.85,
  },
];

export const sessions: SessionItem[] = [
  {
    id: 's1',
    title: 'Why enterprise trials stall at security review',
    lastMessage: 'The pattern suggests that security review is not actually the blocker — it is the excuse. When champions have enough internal momentum, they find ways to expedite. The real question is: what creates that momentum?',
    timestamp: 'Yesterday',
    topics: ['security review', 'trial conversion', 'champion momentum'],
  },
  {
    id: 's2',
    title: 'Pricing strategy for annual contracts',
    lastMessage: 'Consider framing the annual plan as the default and monthly as the exception. The psychology shifts from "should I commit?" to "is there a reason not to commit?" which is a much easier question for a champion to answer internally.',
    timestamp: '3 days ago',
    topics: ['pricing', 'annual contracts', 'commitment framing'],
  },
];

export const peripherals: CaptureItem[] = [
  {
    id: 'p1',
    title: 'The Innovator\'s Dilemma applied to SaaS: when incumbents can\'t respond',
    type: 'reference',
    source: 'URL',
    timestamp: '1w ago',
    concepts: ['disruption', 'incumbents'],
    domain: 'stratechery.com',
  },
  {
    id: 'p2',
    title: 'Notes on Salesforce\'s early enterprise playbook (Benioff memoir)',
    type: 'note',
    source: 'TEXT',
    timestamp: '2w ago',
    concepts: ['Salesforce', 'enterprise playbook'],
  },
  {
    id: 'p3',
    title: 'Customer success as a revenue driver, not a cost centre',
    type: 'reference',
    source: 'URL',
    timestamp: '2w ago',
    concepts: ['customer success', 'NRR'],
    domain: 'openviewpartners.com',
  },
  {
    id: 'p4',
    title: 'Why does every enterprise deal require a custom demo?',
    type: 'question',
    source: 'TEXT',
    timestamp: '3w ago',
    concepts: ['demos', 'sales process'],
  },
];

// Chat placeholder data
export const chatMessages = [
  {
    role: 'assistant' as const,
    content: 'Based on your recent captures about enterprise conversion, I notice a tension worth exploring. You captured that Figma won enterprise through bottoms-up adoption, but your own trial stalls happen at the procurement stage — which is a top-down process. The question might be: can you create enough bottoms-up momentum that procurement becomes a formality rather than a gate?',
  },
  {
    role: 'user' as const,
    content: 'That\'s interesting. But our product isn\'t like Figma — it\'s not something individual users can just start using. It requires admin setup.',
  },
  {
    role: 'assistant' as const,
    content: 'That constraint is important. But look at your capture from 3 days ago about multi-threading — you noted that deals die when they depend on one champion. What if the "admin setup" requirement is actually your multi-threading opportunity? If implementation requires IT involvement, that\'s a second stakeholder who now has context and investment. The question becomes: how do you make the IT stakeholder a co-champion rather than a gatekeeper?',
  },
];

export const contextChips = [
  { label: 'Enterprise conversion thesis', type: 'capture' },
  { label: 'Figma enterprise strategy', type: 'capture' },
  { label: 'Security review pattern', type: 'capture' },
  { label: 'Multi-threading insight', type: 'capture' },
];
