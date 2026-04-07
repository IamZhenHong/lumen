#!/bin/bash
set -e

cd "$(dirname "$0")"

# Activate venv
source venv/bin/activate

# Check .env exists
if [ ! -f .env ]; then
  echo "ERROR: .env file not found. Copy .env.example to .env and fill in your keys."
  exit 1
fi

# Check required env vars
source .env
if [ -z "$SUPABASE_URL" ] || [ -z "$SUPABASE_SERVICE_KEY" ] || [ -z "$OPENAI_API_KEY" ]; then
  echo "ERROR: Missing required env vars. Check your .env file."
  exit 1
fi

echo "=== Lumen Backend ==="
echo ""

# Seed if needed (idempotent, non-blocking)
echo "Checking seed data..."
python scripts/seed.py || echo "Seeding skipped (run manually with: python scripts/seed.py)"

echo ""
echo "Starting server on http://localhost:8000"
echo "API docs: http://localhost:8000/docs"
echo ""

uvicorn main:app --reload --host 0.0.0.0 --port 8000
