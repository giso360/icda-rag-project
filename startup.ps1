# Start the ICDA stack (n8n, PostgreSQL, Qdrant, metadata-bff-api, kb-dashboard).
# Same as the /deploy skill. Windows PowerShell 5.1 or PowerShell 7.
# Usage:  .\startup.ps1
#   If script execution is blocked:  powershell -ExecutionPolicy Bypass -File .\startup.ps1
$ErrorActionPreference = 'Continue'
Set-Location -LiteralPath $PSScriptRoot

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Host 'docker was not found. Install Docker Desktop (with Compose v2) and try again.' -ForegroundColor Red
    exit 1
}

Write-Host '==> docker compose up -d --build'
docker compose up -d --build
if ($LASTEXITCODE -ne 0) {
    Write-Host 'docker compose up failed. See the output above; try: docker compose logs' -ForegroundColor Red
    exit $LASTEXITCODE
}

Write-Host ''
Write-Host '==> Containers'
docker compose ps -a

Write-Host ''
Write-Host -NoNewline '==> Waiting for the API (http://localhost:8000/app/health) '
$apiOk = $false
$apiOut = ''
for ($i = 0; $i -lt 30; $i++) {
    try {
        $r = Invoke-RestMethod -Uri 'http://localhost:8000/app/health' -TimeoutSec 3
        if ($r.status -eq 'ok') { $apiOk = $true; $apiOut = '{"status":"ok"}'; break }
    } catch { }
    Write-Host -NoNewline '.'
    Start-Sleep -Seconds 2
}
Write-Host ''
if ($apiOk) { Write-Host "API: $apiOut" } else { Write-Host 'API did not answer in time. See: docker compose logs metadata-bff-api' -ForegroundColor Yellow }

Write-Host ''
Write-Host '==> .env check (values are never printed)'
$missing = $false
$envLines = @()
if (Test-Path .env) { $envLines = Get-Content .env } else { Write-Host '  .env not found: copy .env.example to .env and fill it in' -ForegroundColor Yellow }
function Test-EnvVar($name, $effect) {
    $hit = $envLines | Where-Object { $_ -match "^$name=.+" }
    if ($hit) { Write-Host "  ${name}: set" }
    else { Write-Host "  ${name}: EMPTY - $effect" -ForegroundColor Yellow; $script:missing = $true }
}
Test-EnvVar 'OPENAI_API_KEY' 'POST /app/doc-ingestion/enrich returns 503'
Test-EnvVar 'GEMINI_API_KEY' 'no Gemini image/analysis calls or embeddings (credentials skipped)'
Test-EnvVar 'GOOGLE_CLIENT_ID' 'Google Sheets and Gmail credentials are skipped'
Test-EnvVar 'GOOGLE_CLIENT_SECRET' 'Google Sheets and Gmail credentials are skipped'
Test-EnvVar 'NOTIFICATION_EMAIL' 'the notification email has no recipient (NOTIFICATION_FAILED)'
Test-EnvVar 'ICDA_CLOUD_DB_URL' 'no Google Sheet to sync to (CLOUD_SYNC_FAILED)'
if ($missing) { Write-Host '  After filling .env run: docker compose up -d   (n8n recreates its credentials on every start)' }

Write-Host ''
Write-Host -NoNewline '==> n8n credentials (waiting for startup) '
for ($i = 0; $i -lt 30; $i++) {
    $log = (cmd /c 'docker compose logs n8n 2>&1') -join "`n"
    if ($log -match 'Starting n8n') { break }
    Write-Host -NoNewline '.'
    Start-Sleep -Seconds 2
}
Write-Host ''
$lines = ((cmd /c 'docker compose logs n8n 2>&1') | Where-Object { $_ -match '\[credentials\]|Successfully imported|WARNING' -and $_ -notmatch 'Error tracking' })
if ($lines) { $lines | ForEach-Object { Write-Host "  $_" } } else { Write-Host '  no credential messages yet: docker compose logs n8n' }

Write-Host ''
Write-Host '==> Done'
Write-Host '  n8n UI:      http://localhost:5678'
Write-Host '  Dashboard:   http://localhost:3000'
Write-Host '  API / docs:  http://localhost:8000  (Swagger UI at /docs)'
Write-Host '  PostgreSQL:  localhost:5432'
Write-Host '  Qdrant:      http://localhost:6333/dashboard'
Write-Host "  Note: icda-db-init and qdrant-init are one-shot services; 'Exited (0)' is the expected state."
Write-Host "  Next: in the n8n editor click 'Sign in with Google' on the Google Sheets and Gmail credentials."

if (-not $apiOk) { exit 1 }
