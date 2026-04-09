-- Lumen Revised Schema — Phase 1+
-- One node (captures), one edge (connections), flat Postgres
-- Run in Supabase SQL editor after 000_drop_v1_tables.sql

create extension if not exists vector;

-- ============================================================
-- 1. CORE TABLES
-- ============================================================

-- 1.1 users
create table public.users (
  id         uuid primary key references auth.users(id) on delete cascade,
  email      text unique not null,
  created_at timestamptz default now()
);

create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.users (id, email) values (new.id, new.email);
  return new;
end; $$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 1.2 crafts
create table crafts (
  id                     uuid primary key default gen_random_uuid(),
  user_id                uuid not null references users(id) on delete cascade,
  name                   text not null,
  niche                  text,
  current_focus          text,
  open_questions         text[] default '{}',
  domain_context         text,
  domain_reference_graph jsonb,
  created_at             timestamptz default now(),
  updated_at             timestamptz default now()
);

-- 1.3 captures — the universal node
create table captures (
  id                      uuid primary key default gen_random_uuid(),
  user_id                 uuid not null references users(id) on delete cascade,
  craft_id                uuid not null references crafts(id) on delete cascade,

  -- Content
  raw_content             text not null,
  processed_content       text,
  title                   text,
  source_url              text,

  -- Type system
  source_type             text not null check (source_type in (
                          'user', 'ai_generated', 'external')),
  content_type            text not null check (content_type in (
                          'note', 'reflection', 'insight', 'question',
                          'reference', 'framework', 'synthesis')),
  content_type_confidence float,

  -- Layer 1: semantic intelligence
  embedding               vector(1536),

  -- Layer 2: structural intelligence (Phase 2)
  structural_embedding    vector(1536),
  structural_profile      jsonb,

  -- Commit model
  committed               boolean not null default true,
  expires_at              timestamptz,

  -- Temporal signals
  engagement_score        float default 0.5,
  access_count            integer default 0,
  last_accessed_at        timestamptz,

  status                  text not null default 'active'
                          check (status in ('staged', 'active', 'archived')),
  created_at              timestamptz default now(),
  updated_at              timestamptz default now()
);

-- 1.4 connections — the universal edge
create table connections (
  id               uuid primary key default gen_random_uuid(),
  craft_id         uuid not null references crafts(id) on delete cascade,
  source_id        uuid not null references captures(id),
  target_id        uuid not null references captures(id),

  connection_type  text not null check (connection_type in (
                   'semantic', 'structural', 'analogical', 'extends',
                   'contradicts', 'instances_of', 'causal', 'parallel')),
  strength         float not null check (strength between 0 and 1),
  reasoning        text not null,

  found_by         text check (found_by in (
                   'semantic', 'structural', 'graph_traversal')),
  structural_match boolean default false,
  shared_pattern   text,

  committed        boolean not null default false,
  user_signal      text check (user_signal in ('confirmed', 'dismissed')),
  expires_at       timestamptz default (now() + interval '30 days'),
  created_at       timestamptz default now()
);

-- ============================================================
-- 2. CRAFT AND CONTEXT TABLES
-- ============================================================

-- 2.1 craft_context — evolving LLM prompts
create table craft_context (
  id           uuid primary key default gen_random_uuid(),
  craft_id     uuid not null references crafts(id) on delete cascade,
  context_type text not null check (context_type in (
               'craft_summary', 'current_focus', 'thinking_patterns')),
  content      text not null,
  updated_at   timestamptz default now(),
  unique (craft_id, context_type)
);

-- 2.2 user_style — intellectual fingerprint
create table user_style (
  id                     uuid primary key default gen_random_uuid(),
  user_id                uuid not null references users(id) on delete cascade,
  craft_id               uuid not null references crafts(id) on delete cascade,
  reasoning_approach     text,
  analogy_domains        text[],
  preferred_abstraction  text,
  structural_tendencies  text[],
  quality_signals        text[],
  dismissal_patterns     text[],
  vocabulary_fingerprint text,
  updated_at             timestamptz default now(),
  unique (user_id, craft_id)
);

-- ============================================================
-- 3. CHAT TABLES (schema only — Phase 4)
-- ============================================================

create table sessions (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references users(id) on delete cascade,
  craft_id            uuid not null references crafts(id) on delete cascade,
  title               text,
  status              text not null default 'active'
                      check (status in ('active', 'archived')),
  context_capture_ids uuid[] default '{}',
  created_at          timestamptz default now(),
  updated_at          timestamptz default now()
);

create table messages (
  id         uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions(id) on delete cascade,
  role       text not null check (role in ('user', 'assistant')),
  content    text not null,
  created_at timestamptz default now()
);

-- ============================================================
-- 4. TEMPORAL AND INTELLIGENCE TABLES
-- ============================================================

-- 4.1 interactions
create table interactions (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references users(id) on delete cascade,
  capture_id       uuid references captures(id),
  session_id       uuid references sessions(id),
  interaction_type text not null check (interaction_type in (
                   'opened', 'pinned_to_chat',
                   'connection_committed', 'connection_dismissed',
                   'extended', 'searched_and_found',
                   'surfaced_and_ignored', 'surfaced_and_engaged')),
  created_at       timestamptz default now()
);

-- 4.2 concept_timeline
create table concept_timeline (
  id               uuid primary key default gen_random_uuid(),
  capture_id       uuid not null references captures(id) on delete cascade unique,
  craft_id         uuid not null references crafts(id) on delete cascade,
  first_seen       timestamptz not null,
  last_accessed    timestamptz,
  access_count     integer default 0,
  engagement_trend text check (engagement_trend in (
                   'rising', 'stable', 'declining', 'dormant')),
  trend_updated_at timestamptz
);

-- 4.3 temporal_patterns
create table temporal_patterns (
  id                   uuid primary key default gen_random_uuid(),
  craft_id             uuid not null references crafts(id) on delete cascade,
  pattern_type         text not null check (pattern_type in (
                       'recurring_question', 'unresolved_thread',
                       'crystallising_concept', 'frontier_expansion',
                       'bridge_formation')),
  involved_capture_ids uuid[],
  description          text,
  committed            boolean default false,
  expires_at           timestamptz default (now() + interval '30 days'),
  first_detected       timestamptz default now(),
  last_updated         timestamptz default now()
);

-- 4.4 graph_snapshots
create table graph_snapshots (
  id                   uuid primary key default gen_random_uuid(),
  craft_id             uuid not null references crafts(id) on delete cascade,
  snapshot_at          timestamptz default now(),
  node_count           integer,
  edge_count           integer,
  community_count      integer,
  frontier_capture_ids uuid[],
  bridge_capture_ids   uuid[],
  gap_concept_names    text[],
  summary              text
);

-- ============================================================
-- 5. JOBS TABLE
-- ============================================================

create table jobs (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references users(id) on delete cascade,
  craft_id          uuid not null references crafts(id) on delete cascade,
  job_type          text not null check (job_type in (
                    'concept_extraction', 'structural_extraction',
                    'connection_detection', 'coherence_synthesis',
                    'community_detection', 'temporal_pattern_detection',
                    'style_model_update', 'graph_snapshot',
                    'illuminating_encounter', 'deduplication')),
  status            text not null default 'queued'
                    check (status in ('queued', 'running', 'complete', 'failed')),
  input_capture_ids uuid[] default '{}',
  output_capture_id uuid references captures(id),
  error_message     text,
  started_at        timestamptz,
  completed_at      timestamptz,
  created_at        timestamptz default now()
);

-- ============================================================
-- 6. INDEXES
-- ============================================================

-- Semantic search (hnsw — works at any scale, switch to ivfflat at 1000+ rows)
create index captures_embedding_idx on captures
  using hnsw (embedding vector_cosine_ops);

create index captures_structural_idx on captures
  using hnsw (structural_embedding vector_cosine_ops);

-- Feed queries
create index captures_feed_idx on captures
  (craft_id, committed, status, created_at desc);

-- Engagement queries
create index captures_engagement_idx on captures
  (craft_id, engagement_score desc, access_count desc);

-- Connection queries
create index connections_source_idx on connections(source_id, committed);
create index connections_target_idx on connections(target_id, committed);
create index connections_craft_idx on connections
  (craft_id, committed, created_at desc);

-- Temporal queries
create index interactions_capture_idx on interactions
  (capture_id, created_at desc);
create index interactions_user_idx on interactions
  (user_id, created_at desc);
create index concept_timeline_trend_idx on concept_timeline
  (craft_id, engagement_trend, last_accessed desc);

-- Sessions and jobs
create index sessions_craft_idx on sessions(craft_id, updated_at desc);
create index jobs_status_idx on jobs(user_id, status, created_at desc);

-- ============================================================
-- 7. ROW LEVEL SECURITY
-- ============================================================

alter table crafts enable row level security;
create policy "own crafts" on crafts for all using (auth.uid() = user_id);

alter table captures enable row level security;
create policy "own captures" on captures for all using (auth.uid() = user_id);

alter table connections enable row level security;
create policy "own connections" on connections for all using (
  exists (select 1 from crafts c where c.id = connections.craft_id
  and c.user_id = auth.uid()));

alter table sessions enable row level security;
create policy "own sessions" on sessions for all using (auth.uid() = user_id);

alter table messages enable row level security;
create policy "own messages" on messages for all using (
  exists (select 1 from sessions s where s.id = messages.session_id
  and s.user_id = auth.uid()));

alter table jobs enable row level security;
create policy "own jobs" on jobs for all using (auth.uid() = user_id);

alter table interactions enable row level security;
create policy "own interactions" on interactions
  for all using (auth.uid() = user_id);

alter table craft_context enable row level security;
create policy "own context" on craft_context for all using (
  exists (select 1 from crafts c where c.id = craft_context.craft_id
  and c.user_id = auth.uid()));

alter table user_style enable row level security;
create policy "own style" on user_style
  for all using (auth.uid() = user_id);

alter table concept_timeline enable row level security;
create policy "own timeline" on concept_timeline for all using (
  exists (select 1 from crafts c where c.id = concept_timeline.craft_id
  and c.user_id = auth.uid()));

alter table temporal_patterns enable row level security;
create policy "own patterns" on temporal_patterns for all using (
  exists (select 1 from crafts c where c.id = temporal_patterns.craft_id
  and c.user_id = auth.uid()));

alter table graph_snapshots enable row level security;
create policy "own snapshots" on graph_snapshots for all using (
  exists (select 1 from crafts c where c.id = graph_snapshots.craft_id
  and c.user_id = auth.uid()));
