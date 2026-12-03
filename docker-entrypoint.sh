#!/bin/sh
set -e

MARKER="/home/node/.n8n/.workflows_initialized"

# Credentials come from the project's .env (via docker-compose.yml) and are (re)created on every
# start, so a changed .env takes effect on the next `docker compose up -d`. Failures here are
# reported but never stop n8n from starting.
echo "Importing credentials..."
CRED_FILE="$(mktemp)"
EXISTING_FILE="$(mktemp)"
n8n export:credentials --all --output="$EXISTING_FILE" >/dev/null 2>&1 || echo "[]" > "$EXISTING_FILE"
if node /opt/scripts/n8n-credentials.js "$CRED_FILE" "$EXISTING_FILE"; then
    n8n import:credentials --input="$CRED_FILE" || echo "WARNING: credential import failed"
else
    echo "WARNING: could not prepare credentials"
fi
rm -f "$CRED_FILE" "$EXISTING_FILE"

if [ ! -f "$MARKER" ]; then
    echo "Importing workflows..."

    n8n import:workflow \
      --separate \
      --input=/opt/workflows/

    touch "$MARKER"
fi

echo "Starting n8n..."
exec n8n start
