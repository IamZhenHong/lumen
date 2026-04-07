-- Add graph visualization columns to captures
ALTER TABLE captures ADD COLUMN IF NOT EXISTS access_count integer DEFAULT 0;
ALTER TABLE captures ADD COLUMN IF NOT EXISTS cluster_id text;

-- Index for cluster-based queries
CREATE INDEX IF NOT EXISTS idx_captures_cluster ON captures(cluster_id) WHERE cluster_id IS NOT NULL;
