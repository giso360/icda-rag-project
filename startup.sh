#!/usr/bin/env sh
# Start the ICDA stack (n8n, PostgreSQL, Qdrant, metadata-bff-api, kb-dashboard).
# Same as the /deploy skill. Works on macOS, Linux and Git Bash on Windows.
# Usage: ./startup.sh        (or: sh startup.sh)
set -eu
cd "$(dirname "$0")"
export MSYS_NO_PATHCONV=1

if ! command -v docker >/dev/null 2>&1; then
  echo "docker was not found. Install Docker (with Compose v2) and try again." >&2
  exit 1
fi

echo "==> docker compose up -d --build"
docker compose up -d --build

echo
echo "==> Containers"
docker compose ps -a

echo
printf "==> Waiting for the API (http://localhost:8000/app/health) "
api_ok=""
i=0
while [ "$i" -lt 30 ]; do
  out=$(curl -fsS -m 3 http://localhost:8000/app/health 2>/dev/null || true)
  case "$out" in
    *'"ok"'*) api_ok=1; break ;;
  esac
  printf "."
  i=$((i + 1))
  sleep 2
done
echo
if [ -n "$api_ok" ]; then echo "API: $out"; else echo "API did not answer in time. See: docker compose logs metadata-bff-api"; fi

echo
echo "==> .env check (values are never printed)"
missing=""
check_var() {
  if [ -f .env ] && grep -qE "^$1=.+" .env; then
    echo "  $1: set"
  else
    echo "  $1: EMPTY - $2"
    missing=1
  fi
}
[ -f .env ] || echo "  .env not found: copy .env.example to .env and fill it in"
check_var OPENAI_API_KEY "POST /app/doc-ingestion/enrich returns 503"
check_var GEMINI_API_KEY "no Gemini image/analysis calls or embeddings (credentials skipped)"
check_var GOOGLE_CLIENT_ID "Google Sheets and Gmail credentials are skipped"
check_var GOOGLE_CLIENT_SECRET "Google Sheets and Gmail credentials are skipped"
check_var NOTIFICATION_EMAIL "the notification email has no recipient (NOTIFICATION_FAILED)"
check_var ICDA_CLOUD_DB_URL "no Google Sheet to sync to (CLOUD_SYNC_FAILED)"
if [ -n "$missing" ]; then
  echo "  After filling .env run: docker compose up -d   (n8n recreates its credentials on every start)"
fi

echo
printf "==> n8n credentials (waiting for startup) "
i=0
while [ "$i" -lt 30 ]; do
  if docker compose logs n8n 2>&1 | grep -q "Starting n8n"; then break; fi
  printf "."
  i=$((i + 1))
  sleep 2
done
echo
docker compose logs n8n 2>&1 | grep -E "\[credentials\]|Successfully imported|WARNING" | grep -v "Error tracking" || echo "  no credential messages yet: docker compose logs n8n"

echo
echo "==> Done"
echo "  n8n UI:      http://localhost:5678"
echo "  Dashboard:   http://localhost:3000"
echo "  API / docs:  http://localhost:8000  (Swagger UI at /docs)"
echo "  PostgreSQL:  localhost:5432"
echo "  Qdrant:      http://localhost:6333/dashboard"
echo "  Note: icda-db-init and qdrant-init are one-shot services; 'Exited (0)' is the expected state."
echo "  Next: in the n8n editor click 'Sign in with Google' on the Google Sheets and Gmail credentials."

[ -n "$api_ok" ] || exit 1
