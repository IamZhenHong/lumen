-- Lumen Backend v2 Schema
-- Run in Supabase SQL editor

CREATE EXTENSION IF NOT EXISTS vector;

-- 1. profiles
CREATE TABLE profiles (
  id              UUID PRIMARY KEY REFERENCES auth.users(id),
  craft           TEXT NOT NULL,
  niche           TEXT,
  current_focus   TEXT,
  open_questions  TEXT[],
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- 2. captures
CREATE TYPE capture_type AS ENUM ('text', 'url', 'voice', 'image');
CREATE TYPE capture_category AS ENUM ('note', 'reference', 'reflection', 'uncategorized');
CREATE TYPE capture_status AS ENUM ('pending', 'processing', 'ready', 'error');

CREATE TABLE captures (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES profiles(id),
  type              capture_type NOT NULL,
  category          capture_category DEFAULT 'uncategorized',
  raw_content       TEXT NOT NULL,
  processed_content TEXT,
  title             TEXT,
  source            TEXT,
  domain            TEXT,
  status            capture_status DEFAULT 'pending',
  embedding         vector(1536),
  created_at        TIMESTAMPTZ DEFAULT now(),
  updated_at        TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_captures_user_time ON captures(user_id, created_at DESC);
CREATE INDEX idx_captures_embedding ON captures USING hnsw (embedding vector_cosine_ops);
CREATE INDEX idx_captures_status ON captures(user_id, status);
ALTER TABLE captures ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can CRUD own captures" ON captures FOR ALL USING (auth.uid() = user_id);

-- 3. concepts
CREATE TABLE concepts (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES profiles(id),
  name             TEXT NOT NULL,
  description      TEXT,
  embedding        vector(1536),
  occurrence_count INT DEFAULT 1,
  created_at       TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, name)
);
CREATE INDEX idx_concepts_embedding ON concepts USING hnsw (embedding vector_cosine_ops);
ALTER TABLE concepts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can CRUD own concepts" ON concepts FOR ALL USING (auth.uid() = user_id);

-- 4. capture_concepts
CREATE TABLE capture_concepts (
  capture_id UUID REFERENCES captures(id) ON DELETE CASCADE,
  concept_id UUID REFERENCES concepts(id) ON DELETE CASCADE,
  relevance  FLOAT CHECK (relevance >= 0 AND relevance <= 1),
  PRIMARY KEY (capture_id, concept_id)
);
ALTER TABLE capture_concepts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can CRUD own capture_concepts" ON capture_concepts FOR ALL
  USING (EXISTS (SELECT 1 FROM captures WHERE captures.id = capture_id AND captures.user_id = auth.uid()));

-- 5. connections
CREATE TYPE connection_type_enum AS ENUM ('semantic', 'structural', 'extends', 'contradicts', 'instances_of', 'parallel');
CREATE TYPE connection_status AS ENUM ('pending', 'committed', 'dismissed');

CREATE TABLE connections (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            UUID NOT NULL REFERENCES profiles(id),
  source_capture_id  UUID NOT NULL REFERENCES captures(id) ON DELETE CASCADE,
  target_capture_id  UUID NOT NULL REFERENCES captures(id) ON DELETE CASCADE,
  connection_type    connection_type_enum NOT NULL DEFAULT 'semantic',
  reasoning          TEXT NOT NULL,
  strength           FLOAT CHECK (strength >= 0 AND strength <= 1),
  status             connection_status DEFAULT 'pending',
  created_at         TIMESTAMPTZ DEFAULT now(),
  resolved_at        TIMESTAMPTZ
);
CREATE INDEX idx_connections_feed ON connections(user_id, status, created_at DESC);
CREATE INDEX idx_connections_source ON connections(source_capture_id);
CREATE INDEX idx_connections_target ON connections(target_capture_id);
ALTER TABLE connections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can CRUD own connections" ON connections FOR ALL USING (auth.uid() = user_id);

-- 6. syntheses
CREATE TYPE synthesis_status AS ENUM ('pending', 'committed', 'dismissed');

CREATE TABLE syntheses (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            UUID NOT NULL REFERENCES profiles(id),
  type               TEXT NOT NULL DEFAULT 'synthesis',
  content            TEXT NOT NULL,
  source_capture_ids UUID[],
  status             synthesis_status DEFAULT 'pending',
  created_at         TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_syntheses_feed ON syntheses(user_id, status, created_at DESC);
ALTER TABLE syntheses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can CRUD own syntheses" ON syntheses FOR ALL USING (auth.uid() = user_id);

-- 7. chat
CREATE TABLE chat_sessions (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES profiles(id),
  title      TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE chat_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can CRUD own sessions" ON chat_sessions FOR ALL USING (auth.uid() = user_id);

CREATE TABLE chat_messages (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id          UUID NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
  user_id             UUID NOT NULL REFERENCES profiles(id),
  role                TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content             TEXT NOT NULL,
  context_capture_ids UUID[],
  created_at          TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can CRUD own messages" ON chat_messages FOR ALL USING (auth.uid() = user_id);

-- 8. processing_jobs
CREATE TYPE job_type AS ENUM ('extract', 'embed', 'connect', 'synthesize');
CREATE TYPE job_status AS ENUM ('queued', 'running', 'done', 'error');

CREATE TABLE processing_jobs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES profiles(id),
  capture_id    UUID REFERENCES captures(id),
  type          job_type NOT NULL,
  status        job_status DEFAULT 'queued',
  error_message TEXT,
  metadata      JSONB,
  created_at    TIMESTAMPTZ DEFAULT now(),
  completed_at  TIMESTAMPTZ
);
CREATE INDEX idx_jobs_queue ON processing_jobs(status, created_at);
CREATE INDEX idx_jobs_user ON processing_jobs(user_id, created_at DESC);
ALTER TABLE processing_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can CRUD own jobs" ON processing_jobs FOR ALL USING (auth.uid() = user_id);

-- 9. RPC Functions
CREATE OR REPLACE FUNCTION match_captures(
  query_embedding vector(1536), match_user_id UUID, match_limit INT DEFAULT 10
) RETURNS TABLE (id UUID, similarity FLOAT) AS $$
  SELECT captures.id, 1 - (captures.embedding <=> query_embedding) AS similarity
  FROM captures WHERE captures.user_id = match_user_id AND captures.status = 'ready' AND captures.embedding IS NOT NULL
  ORDER BY captures.embedding <=> query_embedding LIMIT match_limit;
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION match_concepts(
  query_embedding vector(1536), match_user_id UUID,
  exclude_capture_id UUID DEFAULT NULL, match_threshold FLOAT DEFAULT 0.65, match_limit INT DEFAULT 10
) RETURNS TABLE (id UUID, name TEXT, similarity FLOAT) AS $$
  SELECT c.id, c.name, 1 - (c.embedding <=> query_embedding) AS similarity
  FROM concepts c WHERE c.user_id = match_user_id AND c.embedding IS NOT NULL
    AND (exclude_capture_id IS NULL OR c.id NOT IN (SELECT cc.concept_id FROM capture_concepts cc WHERE cc.capture_id = exclude_capture_id))
    AND 1 - (c.embedding <=> query_embedding) > match_threshold
  ORDER BY c.embedding <=> query_embedding LIMIT match_limit;
$$ LANGUAGE sql STABLE;

-- 10. Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE captures;
ALTER PUBLICATION supabase_realtime ADD TABLE connections;
ALTER PUBLICATION supabase_realtime ADD TABLE syntheses;
ALTER PUBLICATION supabase_realtime ADD TABLE processing_jobs;
