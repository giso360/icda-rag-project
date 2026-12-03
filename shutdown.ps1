# Stop the ICDA stack and WIPE its volumes (documents, vectors, n8n data).
# Same as the /undeploy skill: the n8n workflows are exported into .\workflows\ first.
# Windows PowerShell 5.1 or PowerShell 7.
#
# Usage:  .\shutdown.ps1 [-Yes] [-NoSave] [-ExportOnly]
#   -Yes          do not ask for confirmation
#   -NoSave       do not export the workflows first
#   -ExportOnly   only export the workflows; do not stop anything
#   If script execution is blocked:  powershell -ExecutionPolicy Bypass -File .\shutdown.ps1
param(
    [switch]$Yes,
    [switch]$NoSave,
    [switch]$ExportOnly
)
$ErrorActionPreference = 'Continue'
Set-Location -LiteralPath $PSScriptRoot

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Host 'docker was not found.' -ForegroundColor Red
    exit 1
}

if (-not $ExportOnly -and -not $Yes) {
    Write-Host "This runs 'docker compose down -v': it DELETES the PostgreSQL data (documents, images, AI results),"
    Write-Host 'the Qdrant vectors and the n8n data (credentials, executions). Workflows are exported first.'
    $answer = Read-Host "Type 'yes' to continue"
    if ($answer -ne 'yes') { Write-Host 'Aborted. Nothing was changed.'; exit 1 }
}

function Remove-ExportFolder { docker exec n8n-icda rm -rf /files/.wf_export *> $null }

if (-not $NoSave) {
    $running = docker ps --format '{{.Names}}' | Where-Object { $_ -eq 'n8n-icda' }
    if ($running) {
        Write-Host '==> Exporting workflows from n8n'
        Remove-ExportFolder
        docker exec n8n-icda n8n export:workflow --all --separate --pretty --output=/files/.wf_export/
        if ($LASTEXITCODE -ne 0) { Remove-ExportFolder; Write-Host 'Workflow export failed; nothing was stopped.' -ForegroundColor Red; exit 1 }
        # File names become <workflow name>.json (see scripts\rename_exports.js)
        Get-Content -Raw scripts\rename_exports.js | docker exec -i n8n-icda node -
        if ($LASTEXITCODE -ne 0) { Remove-ExportFolder; Write-Host 'Renaming the exports failed; nothing was stopped.' -ForegroundColor Red; exit 1 }
        New-Item -ItemType Directory -Force workflows | Out-Null
        $files = @(Get-ChildItem files\.wf_export -Filter *.json -ErrorAction SilentlyContinue)
        if ($files.Count -eq 0) { Remove-ExportFolder; Write-Host 'No workflows were exported; refusing to continue.' -ForegroundColor Red; exit 1 }
        foreach ($f in $files) {
            $state = if (Test-Path "workflows\$($f.Name)") { 'overwritten' } else { 'new' }
            Copy-Item $f.FullName "workflows\$($f.Name)" -Force
            Write-Host "  saved workflows\$($f.Name) ($state)"
        }
        Remove-ExportFolder
        Write-Host '  Credential references (id and name only, never secrets) stay on the nodes, as n8n exports them.'
    } else {
        Write-Host '==> n8n-icda is not running: skipping the workflow export'
    }
}

if ($ExportOnly) {
    Write-Host '==> Export only: nothing was stopped.'
    exit 0
}

Write-Host '==> docker compose down -v'
docker compose down -v
if ($LASTEXITCODE -ne 0) { Write-Host 'docker compose down failed.' -ForegroundColor Red; exit $LASTEXITCODE }
Write-Host ''
docker compose ps -a
Write-Host ''
Write-Host 'Stack stopped and volumes removed. The database was wiped; n8n credentials are recreated from .env on the next .\startup.ps1'
