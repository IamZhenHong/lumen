-- Lumen Database Schema
-- Run this in Supabase SQL Editor BEFORE setup_rpc.sql

create extension if not exists vector;

create table if not exists public.users (
  id         uuid primary key references auth.users(id)
             on delete cascade,
  email      text unique not null,
  created_at timestamptz default now()
);

create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.users (id, email)
  values (new.id, new.email);
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create table if not exists crafts (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references users(id)
                   on delete cascade,
  name             text not null,
  niche            text,
  current_focus    text,
  open_questions   text[] default '{}',
  domain_context   text,
  created_at       timestamptz default now(),
  updated_at       timestamptz default now()
);

create table if not exists captures (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references users(id)
                    on delete cascade,
  craft_id          uuid not null references crafts(id)
                    on delete cascade,
  raw_content       text not null,
  processed_content text,
  source_type       text not null check (source_type in
                    ('text','url','image','video','voice','file')),
  source_url        text,
  file_path         text,
  user_type         text check (user_type in
                    ('note','reflection','reference',
                     'inspiration','citation')),
  title             text,
  embedding         vector(1536),
  status            text not null default 'staged'
                    check (status in ('staged','active','archived')),
  committed         boolean not null default true,
  expires_at        timestamptz,
  created_at        timestamptz default now()
);

create table if not exists concepts (
  id               uuid primary key default gen_random_uuid(),
  capture_id       uuid not null references captures(id)
                   on delete cascade,
  craft_id         uuid not null references crafts(id)
                   on delete cascade,
  name             text not null,
  description      text,
  embedding        vector(1536),
  importance_score float default 0.5,
  merged_into      uuid references concepts(id),
  created_at       timestamptz default now()
);

create table if not exists connections (
  id               uuid primary key default gen_random_uuid(),
  craft_id         uuid not null references crafts(id)
                   on delete cascade,
  source_id        uuid not null,
  source_type      text not null check (source_type in
                   ('capture','concept')),
  target_id        uuid not null,
  target_type      text not null check (target_type in
                   ('capture','concept')),
  connection_type  text not null check (connection_type in
                   ('semantic','structural','extends',
                    'contradicts','instances_of','parallel')),
  strength         float not null check
                   (strength >= 0 and strength <= 1),
  reasoning        text not null,
  committed        boolean not null default false,
  user_signal      text check (user_signal in
                   ('confirmed','dismissed')),
  expires_at       timestamptz default
                   (now() + interval '30 days'),
  created_at       timestamptz default now()
);

create table if not exists sessions (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references users(id)
                      on delete cascade,
  craft_id            uuid not null references crafts(id)
                      on delete cascade,
  title               text,
  status              text not null default 'active'
                      check (status in ('active','archived')),
  context_capture_ids uuid[] default '{}',
  created_at          timestamptz default now(),
  updated_at          timestamptz default now()
);

create table if not exists messages (
  id         uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions(id)
             on delete cascade,
  role       text not null check (role in ('user','assistant')),
  content    text not null,
  created_at timestamptz default now()
);

create table if not exists jobs (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references users(id)
                    on delete cascade,
  craft_id          uuid not null references crafts(id)
                    on delete cascade,
  job_type          text not null check (job_type in
                    ('research','analysis','synthesis',
                     'connection_detection','deduplication',
                     'coherence_detection','gap_analysis',
                     'articulation','illuminating_encounter')),
  status            text not null default 'queued'
                    check (status in
                    ('queued','running','complete','failed')),
  input_capture_ids uuid[] default '{}',
  output_capture_id uuid references captures(id),
  output_data       jsonb,
  error_message     text,
  started_at        timestamptz,
  completed_at      timestamptz,
  created_at        timestamptz default now()
);

create table if not exists craft_context (
  id           uuid primary key default gen_random_uuid(),
  craft_id     uuid not null references crafts(id)
               on delete cascade,
  context_type text not null check (context_type in
               ('craft_summary','current_focus',
                'thinking_patterns')),
  content      text not null,
  updated_at   timestamptz default now(),
  unique (craft_id, context_type)
);

create table if not exists user_model (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references users(id)
                      on delete cascade unique,
  interaction_signals jsonb not null default '{}',
  updated_at          timestamptz default now()
);

-- Indexes
create index if not exists captures_embedding_idx
  on captures using ivfflat (embedding vector_cosine_ops)
  with (lists = 100);

create index if not exists concepts_embedding_idx
  on concepts using ivfflat (embedding vector_cosine_ops)
  with (lists = 100);

create index if not exists captures_feed_idx
  on captures(craft_id, committed, created_at desc);

create index if not exists jobs_status_idx
  on jobs(user_id, status, created_at desc);

create index if not exists connections_source_idx
  on connections(source_id, source_type);

create index if not exists connections_target_idx
  on connections(target_id, target_type);

create index if not exists sessions_craft_idx
  on sessions(craft_id, updated_at desc);

-- Row level security
alter table crafts enable row level security;
alter table captures enable row level security;
alter table concepts enable row level security;
alter table connections enable row level security;
alter table sessions enable row level security;
alter table messages enable row level security;
alter table jobs enable row level security;
alter table craft_context enable row level security;
alter table user_model enable row level security;

drop policy if exists "users_own_crafts" on crafts;
create policy "users_own_crafts" on crafts
  for all using (auth.uid() = user_id);

drop policy if exists "users_own_captures" on captures;
create policy "users_own_captures" on captures
  for all using (auth.uid() = user_id);

drop policy if exists "users_own_sessions" on sessions;
create policy "users_own_sessions" on sessions
  for all using (auth.uid() = user_id);

drop policy if exists "users_own_jobs" on jobs;
create policy "users_own_jobs" on jobs
  for all using (auth.uid() = user_id);

drop policy if exists "users_own_model" on user_model;
create policy "users_own_model" on user_model
  for all using (auth.uid() = user_id);

drop policy if exists "users_own_context" on craft_context;
create policy "users_own_context" on craft_context
  for all using (
    exists (select 1 from crafts c
            where c.id = craft_context.craft_id
            and c.user_id = auth.uid())
  );

drop policy if exists "users_own_concepts" on concepts;
create policy "users_own_concepts" on concepts
  for all using (
    exists (select 1 from captures cap
            where cap.id = concepts.capture_id
            and cap.user_id = auth.uid())
  );

drop policy if exists "users_own_connections" on connections;
create policy "users_own_connections" on connections
  for all using (
    exists (select 1 from crafts cr
            where cr.id = connections.craft_id
            and cr.user_id = auth.uid())
  );

drop policy if exists "users_own_messages" on messages;
create policy "users_own_messages" on messages
  for all using (
    exists (select 1 from sessions s
            where s.id = messages.session_id
            and s.user_id = auth.uid())
  );
