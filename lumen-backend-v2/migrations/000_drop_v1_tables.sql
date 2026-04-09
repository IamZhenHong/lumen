-- Drop v1 tables (run this BEFORE 001_initial_schema.sql)
-- WARNING: This deletes all v1 data. Only run if you're OK with that.

DROP TABLE IF EXISTS messages CASCADE;
DROP TABLE IF EXISTS sessions CASCADE;
DROP TABLE IF EXISTS jobs CASCADE;
DROP TABLE IF EXISTS connections CASCADE;
DROP TABLE IF EXISTS concepts CASCADE;
DROP TABLE IF EXISTS captures CASCADE;
DROP TABLE IF EXISTS craft_context CASCADE;
DROP TABLE IF EXISTS user_model CASCADE;
DROP TABLE IF EXISTS crafts CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Drop v1 types if they exist
DROP TYPE IF EXISTS capture_type CASCADE;
DROP TYPE IF EXISTS capture_category CASCADE;
DROP TYPE IF EXISTS capture_status CASCADE;
DROP TYPE IF EXISTS connection_type_enum CASCADE;
DROP TYPE IF EXISTS connection_status CASCADE;
DROP TYPE IF EXISTS synthesis_status CASCADE;
DROP TYPE IF EXISTS job_type CASCADE;
DROP TYPE IF EXISTS job_status CASCADE;

-- Drop v1 RPC functions
DROP FUNCTION IF EXISTS match_captures CASCADE;
DROP FUNCTION IF EXISTS match_concepts CASCADE;
DROP FUNCTION IF EXISTS increment_concept_count CASCADE;
