import os
from dotenv import load_dotenv

load_dotenv()

# External services
SUPABASE_URL = os.environ.get("SUPABASE_URL", "")
SUPABASE_SERVICE_KEY = os.environ.get("SUPABASE_SERVICE_KEY", "")
SUPABASE_JWT_SECRET = os.environ.get("SUPABASE_JWT_SECRET", "")
OPENAI_API_KEY = os.environ.get("OPENAI_API_KEY", "")
ANTHROPIC_API_KEY = os.environ.get("ANTHROPIC_API_KEY", "")

# LLM Provider: "openai" or "anthropic"
LLM_PROVIDER = os.environ.get("LLM_PROVIDER", "openai")

# Models
EMBEDDING_MODEL = "text-embedding-3-small"
EMBEDDING_DIMS = 1536
OPENAI_LLM_MODEL = os.environ.get("OPENAI_LLM_MODEL", "gpt-4o")
ANTHROPIC_LLM_MODEL = os.environ.get("ANTHROPIC_LLM_MODEL", "claude-sonnet-4-20250514")

# CORS
CORS_ORIGINS = ["http://localhost:5173", "http://localhost:8080"]

# Dev mode: skip JWT auth and use this user ID instead
DEV_USER_ID = os.environ.get("DEV_USER_ID", "")
