# Start Postgres via Docker Compose and wait until it's ready
# Usage: run from project root in PowerShell

$composeFile = Join-Path $PSScriptRoot 'docker-compose.yml'
Write-Host "Using docker-compose file: $composeFile"

function Invoke-Compose {
  param([Parameter(ValueFromRemainingArguments = $true)][string[]]$Args)

  if (Get-Command docker -ErrorAction SilentlyContinue) {
    $null = docker compose version 2>$null
    if ($LASTEXITCODE -eq 0) {
      & docker compose @Args
      return $LASTEXITCODE
    }
  }

  if (Get-Command docker-compose -ErrorAction SilentlyContinue) {
    & docker-compose @Args
    return $LASTEXITCODE
  }

  throw 'Docker Compose is not installed or not available on PATH.'
}

Write-Host 'Starting postgres container...'
Invoke-Compose -f $composeFile up -d

# Get container id for service 'db'
$container = (Invoke-Compose -f $composeFile ps -q db).Trim()
if (-not $container) {
  Write-Error 'Failed to get db container id. Is Docker running and docker-compose available?'
  exit 1
}

Write-Host "DB container id: $container"

# wait for postgres to be ready
Write-Host 'Waiting for Postgres to become available...'
while ($true) {
  $output = docker exec $container pg_isready -U postgres 2>&1
  if ($LASTEXITCODE -eq 0) {
    Write-Host 'Postgres is ready.'
    break
  }
  Write-Host 'Postgres not ready yet, sleeping 2s...'
  Start-Sleep -Seconds 2
}

Write-Host 'Database initialized using schema mounted into /docker-entrypoint-initdb.d/'.
Write-Host 'You can now run backend tests or start the backend application.'
