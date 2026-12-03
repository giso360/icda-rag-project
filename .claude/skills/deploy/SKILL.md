---
name: deploy
description: Build and start the local ICDA Docker Compose stack (n8n, PostgreSQL, metadata-bff-api), then report whether each service is running.
disable-model-invocation: true
allowed-tools: Bash(docker compose up -d --build), Bash(docker compose ps*), Bash(docker compose logs*), Bash(curl -s http://localhost:8000/app/health)
---

# Deploy the ICDA stack (n8n / PostgreSQL / metadata-bff-api)

Run every command from the project root, the directory containing `docker-compose.yml` (or `compose.yaml`). If the current directory is a subfolder, `cd` to that root first.

## Steps

1. Run `docker compose up -d --build`.
2. Run `docker compose ps` (add `-a` to also show one-shot containers that have exited).
3. Run `curl -s http://localhost:8000/app/health` (the API may need a few seconds to start; if the connection is refused, wait briefly and try once more). Expected: `{"status":"ok"}`.
4. Read `.env` (use the Read tool; never print the key value). If `OPENAI_API_KEY` is empty or missing, warn that the stack runs but `POST /app/doc-ingestion/enrich` will return 503 until the key is set and the API is recreated with `docker compose up -d metadata-bff-api`. Also check `GEMINI_API_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `NOTIFICATION_EMAIL` and `ICDA_CLOUD_DB_URL`: n8n creates its credentials from them at startup, and any that are empty are skipped (see the `[credentials] skipping ...` lines in `docker compose logs n8n`), so warn which ones are missing and which credentials that affects (Gemini key: image/analysis calls and embeddings; Google pair: Sheets and Gmail).
5. Report the result (tell the user that the Google Sheets and Gmail credentials are created unconnected, so they must click "Sign in with Google" on each in the n8n editor before documents can sync or notify; Postgres, Gemini and Qdrant credentials need no manual step):
   - **n8n** (service `n8n`, container `n8n-icda`): running or not.
   - **PostgreSQL** (service `postgres`, container `icda-postgres`): running or not, and whether it is healthy.
   - **Metadata BFF API** (service and container `metadata-bff-api`): running or not, and whether `/app/health` returned `{"status":"ok"}`.
   - Note that `icda-db-init` is a one-shot service. `Exited (0)` is the expected, successful state.
   - If all are up, mention the n8n UI at http://localhost:5678, Postgres at localhost:5432, and the API at http://localhost:8000 (Swagger UI at /docs).

## If deployment fails

If `up` returns an error, or a service is missing, restarting or exited with a non-zero code, inspect the logs of the relevant services:

- `docker compose logs --tail=100 postgres`
- `docker compose logs --tail=100 icda-db-init` (schema init errors such as SQL failures)
- `docker compose logs --tail=100 n8n`
- `docker compose logs --tail=100 metadata-bff-api` (API start-up or DB connection errors)

Summarise the likely root cause, citing the log lines. Do not retry in a loop or change files unless asked. Never run `docker compose down -v` to recover.
