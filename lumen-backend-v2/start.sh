#!/bin/bash
set -e
cd "$(dirname "$0")"
source venv/bin/activate

if [ ! -f .env ]; then
  echo "ERROR: .env file not found. Copy .env.example to .env and fill in your keys."
  exit 1
fi

source .env

echo "=== Lumen Backend v2 ==="
echo "Starting server on http://localhost:8000"
echo "API docs: http://localhost:8000/docs"
uvicorn main:app --reload --host 0.0.0.0 --port 8000
