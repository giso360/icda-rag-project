#!/usr/bin/env sh
# Stop the ICDA stack and WIPE its volumes (documents, vectors, n8n data).
# Same as the /undeploy skill: the n8n workflows are exported into ./workflows/ first.
# Works on macOS, Linux and Git Bash on Windows.
#
# Usage: ./shutdown.sh [-y|--yes] [--no-save] [--export-only]
#   -y, --yes       do not ask for confirmation
#   --no-save       do not export the workflows first
#   --export-only   only export the workflows; do not stop anything
set -eu
cd "$(dirname "$0")"
export MSYS_NO_PATHCONV=1

YES="" NO_SAVE="" EXPORT_ONLY=""
for arg in "$@"; do
  case "$arg" in
    -y|--yes) YES=1 ;;
    --no-save) NO_SAVE=1 ;;
    --export-only) EXPORT_ONLY=1 ;;
    -h|--help) sed -n '2,9p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "unknown option: $arg (try --help)" >&2; exit 2 ;;
  esac
done

if ! command -v docker >/dev/null 2>&1; then
  echo "docker was not found." >&2
  exit 1
fi

if [ -z "$EXPORT_ONLY" ] && [ -z "$YES" ]; then
  echo "This runs 'docker compose down -v': it DELETES the PostgreSQL data (documents, images, AI results),"
  echo "the Qdrant vectors and the n8n data (credentials, executions). Workflows are exported first."
  printf "Type 'yes' to continue: "
  read -r answer || answer=""
  [ "$answer" = "yes" ] || { echo "Aborted. Nothing was changed."; exit 1; }
fi

cleanup_export() { docker exec n8n-icda rm -rf /files/.wf_export >/dev/null 2>&1 || true; }

if [ -z "$NO_SAVE" ]; then
  if docker ps --format '{{.Names}}' | grep -qx "n8n-icda"; then
    echo "==> Exporting workflows from n8n"
    trap cleanup_export EXIT
    cleanup_export
    docker exec n8n-icda n8n export:workflow --all --separate --pretty --output=/files/.wf_export/
    # File names become <workflow name>.json (see scripts/rename_exports.js)
    docker exec -i n8n-icda node - < scripts/rename_exports.js
    mkdir -p workflows
    saved=0
    for f in files/.wf_export/*.json; do
      [ -e "$f" ] || continue
      name=$(basename "$f")
      if [ -e "workflows/$name" ]; then state="overwritten"; else state="new"; fi
      cp "$f" "workflows/$name"
      echo "  saved workflows/$name ($state)"
      saved=$((saved + 1))
    done
    [ "$saved" -gt 0 ] || { echo "No workflows were exported; refusing to continue." >&2; exit 1; }
    cleanup_export
    trap - EXIT
    echo "  Credential references (id and name only, never secrets) stay on the nodes, as n8n exports them."
  else
    echo "==> n8n-icda is not running: skipping the workflow export"
  fi
fi

if [ -n "$EXPORT_ONLY" ]; then
  echo "==> Export only: nothing was stopped."
  exit 0
fi

echo "==> docker compose down -v"
docker compose down -v
echo
docker compose ps -a
echo
echo "Stack stopped and volumes removed. The database was wiped; n8n credentials are recreated from .env on the next ./startup.sh"
