-- RPC functions for pgvector similarity search
-- Run this in Supabase SQL editor

-- Match captures by embedding similarity
create or replace function match_captures(
  query_embedding vector(1536),
  match_craft_id uuid,
  match_count int default 10
)
returns table (
  id uuid,
  title text,
  raw_content text,
  processed_content text,
  user_type text,
  created_at timestamptz,
  similarity float
)
language plpgsql
as $$
begin
  return query
  select
    captures.id,
    captures.title,
    captures.raw_content,
    captures.processed_content,
    captures.user_type,
    captures.created_at,
    1 - (captures.embedding <=> query_embedding) as similarity
  from captures
  where captures.craft_id = match_craft_id
    and captures.status = 'active'
    and captures.embedding is not null
  order by captures.embedding <=> query_embedding
  limit match_count;
end;
$$;

-- Match concepts by embedding similarity (used by bridge detection)
create or replace function match_concepts(
  query_embedding vector(1536),
  match_craft_id uuid,
  exclude_capture_id uuid,
  similarity_threshold float default 0.72,
  match_count int default 8
)
returns table (
  id uuid,
  name text,
  description text,
  capture_id uuid,
  importance_score float,
  similarity float,
  created_at timestamptz
)
language plpgsql
as $$
begin
  return query
  select
    concepts.id,
    concepts.name,
    concepts.description,
    concepts.capture_id,
    concepts.importance_score,
    1 - (concepts.embedding <=> query_embedding) as similarity,
    concepts.created_at
  from concepts
  where concepts.craft_id = match_craft_id
    and concepts.capture_id != exclude_capture_id
    and concepts.embedding is not null
    and 1 - (concepts.embedding <=> query_embedding) > similarity_threshold
  order by concepts.embedding <=> query_embedding
  limit match_count;
end;
$$;
