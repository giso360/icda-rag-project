---
name: undeploy
description: Save the n8n workflows, then stop and remove the whole local ICDA Docker Compose stack (n8n, PostgreSQL, metadata-bff-api) AND wipe its volumes (all database data and n8n data are deleted).
disable-model-invocation: true
allowed-tools: Bash(docker compose down -v), Bash(docker compose ps*), Bash(docker exec n8n-icda n8n export:workflow*), Bash(docker exec n8n-icda node -e*), Bash(docker exec n8n-icda rm -rf /files/.wf_export), PowerShell
---

# Undeploy the ICDA stack (n8n / PostgreSQL / metadata-bff-api)

**This wipes the volumes.** `docker compose down -v` deletes `postgres_data` (all documents, images, `ai_response` and `metadata_enrichment` values) and `n8n_data` (credentials, execution history, the workflow-import marker). Only the workflows exported in step 1 survive, in `./workflows/`. After the next `/deploy`, the n8n credentials are recreated from `.env` (the Google Sheets and Gmail ones need "Sign in with Google" again); the exported workflows keep their credential references (ids and names only).

Run every command from the project root, the directory containing `docker-compose.yml` (or `compose.yaml`). If the current directory is a subfolder, `cd` to that root first.

## Steps

1. **Save the workflows first** (so the deploy skill can restore work from previous sessions). The n8n container `n8n-icda` must be running; if it is not, say so and skip to step 2 without saving.
   1. Export every workflow with the n8n CLI into the mounted `files` folder: `docker exec n8n-icda n8n export:workflow --all --separate --pretty --output=/files/.wf_export/`. `--pretty` keeps the files indented (without it they are one line and every git diff of `workflows/` becomes unreadable). This writes `<id>.json` files to `./files/.wf_export/` on the host.
   2. **Keep the credential references, but check that they hold no secrets.** Do NOT strip the `credentials` entries from the nodes. They are only `{type: {id, name}}` references (no secret data; n8n never puts credential data in a workflow export). The stack creates the credentials with fixed ids from `.env` at every start (`scripts/n8n-credentials.js`), and the workflows in `workflows/` rely on those ids: if they are stripped, the next `/deploy` imports nodes with "Node does not have any credentials set" and every Postgres, Gemini, Sheets, Gmail and Qdrant node fails. Verify with this command (on Git Bash for Windows, set `MSYS_NO_PATHCONV=1` so the path is not rewritten); it prints `credential references ok` and exits 0 only when every credential entry has exactly the keys `id` and `name`:
      ```sh
      docker exec n8n-icda node -e "const fs=require('fs'),d='/files/.wf_export/';let bad=[];for(const f of fs.readdirSync(d)){const j=JSON.parse(fs.readFileSync(d+f,'utf8'));for(const w of Array.isArray(j)?j:[j])for(const n of w.nodes??[])for(const [t,c] of Object.entries(n.credentials??{}))if(Object.keys(c).sort().join()!=='id,name')bad.push(w.name+'/'+n.name+'/'+t)}if(bad.length){console.log('UNEXPECTED credential data in: '+bad.join(', '));process.exit(1)}console.log('credential references ok')"
      ```
      If it reports unexpected credential data, show it and stop: do not copy anything into `./workflows/`.
   3. Copy each export into `./workflows/` named after the workflow's `name` field (`<name>.json`), **overwriting** any existing file with the same name. Replace characters illegal in filenames (`\ / : * ? " < > |`) with `_`. PowerShell, from the project root:
      ```powershell
      Get-ChildItem files\.wf_export -Filter *.json | ForEach-Object { $n=(Get-Content $_.FullName -Raw | ConvertFrom-Json).name -replace '[\\/:*?"<>|]','_'; Copy-Item $_.FullName "workflows\$n.json" -Force }
      ```
   4. Remove the temp folder: `docker exec n8n-icda rm -rf /files/.wf_export`.
   5. Never delete other files in `workflows/`; only same-named files are overwritten. If the export fails, show the error and stop. Do not run `docker compose down` with unsaved workflows.
2. Run exactly `docker compose down -v`. This removes all services' containers (`n8n-icda`, `icda-postgres`, `icda-db-init`, `metadata-bff-api`), the network, and both named volumes.
3. Optionally run `docker compose ps -a` to confirm no containers remain.
4. Report the result: which workflows were saved (names, new vs. overwritten), which containers, networks and volumes were removed, and a reminder that the database data was wiped. The n8n credentials are recreated from `.env` at the next deploy and the saved workflows keep their credential references, but the Google Sheets and Gmail credentials need "Sign in with Google" again.

## Hard rules

- Never run `docker compose down -v` if step 1 failed or was skipped for a running n8n container; saving workflows comes first.
- If the command fails, show the error and stop. Do not try destructive alternatives.
