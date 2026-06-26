# Start full stack (db, backend, frontend) via Docker Compose when available,
# otherwise fall back to starting backend and frontend locally.

$compose = Join-Path $PSScriptRoot 'docker-compose.yml'
Write-Host "Using compose file: $compose"

function Invoke-Compose {
  param([Parameter(ValueFromRemainingArguments = $true)][string[]]$Args)

  if (Get-Command docker -ErrorAction SilentlyContinue) {
    & docker compose version *> $null
    if ($LASTEXITCODE -eq 0) {
      & docker compose @Args
      return $LASTEXITCODE
    }
  }

  if (Get-Command docker-compose -ErrorAction SilentlyContinue) {
    & docker-compose @Args
    return $LASTEXITCODE
  }

  return 1
}

$composeStatus = Invoke-Compose -f $compose version *> $null
if ($LASTEXITCODE -eq 0) {
  Write-Host 'Docker Compose detected. Starting containers...'
  Invoke-Compose -f $compose up -d --build

  Write-Host 'Waiting for Postgres (db) on localhost:5432...'
  while ($true) {
    $null = Invoke-Compose -f $compose exec -T db pg_isready -U postgres 2>&1
    if ($LASTEXITCODE -eq 0) { break }
    Start-Sleep -Seconds 2
  }
  Write-Host 'Postgres ready.'

  $backendUrl = 'http://localhost:3000/api/health'
  Write-Host "Waiting for backend at $backendUrl..."
  while ($true) {
    try {
      $r = Invoke-WebRequest -Uri $backendUrl -UseBasicParsing -TimeoutSec 2
      if ($r.StatusCode -eq 200) { break }
    } catch {}
    Start-Sleep -Seconds 2
  }
  Write-Host 'Backend ready.'

  $frontendUrl = 'http://localhost:4200'
  Write-Host "Waiting for frontend at $frontendUrl..."
  while ($true) {
    try {
      $r = Invoke-WebRequest -Uri $frontendUrl -UseBasicParsing -TimeoutSec 2
      if ($r.StatusCode -eq 200) { break }
    } catch {}
    Start-Sleep -Seconds 2
  }
  Write-Host 'Frontend ready.'
  Write-Host 'Full stack is up. Browse http://localhost:4200'
} else {
  Write-Host 'Docker Compose is unavailable. Falling back to local startup for backend and frontend.'
  & "$PSScriptRoot/start-local.ps1"
}