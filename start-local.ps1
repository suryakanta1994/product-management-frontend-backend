# Start the backend and frontend locally without Docker Compose.
# Requires Node.js dependencies already installed in backend/ and frontend/.

$backendDir = Join-Path $PSScriptRoot 'backend'
$frontendDir = Join-Path $PSScriptRoot 'frontend'

function Test-PortOpen {
  param([int]$Port)
  try {
    $tcp = New-Object System.Net.Sockets.TcpClient
    $tcp.Connect('127.0.0.1', $Port)
    $tcp.Close()
    return $true
  } catch {
    return $false
  }
}

if (-not (Test-PortOpen -Port 3000)) {
  Write-Host 'Starting backend...'
  Start-Process -FilePath 'npm' -ArgumentList 'run','dev' -WorkingDirectory $backendDir -PassThru | Out-Null
} else {
  Write-Host 'Backend is already running on port 3000.'
}

Start-Sleep -Seconds 5

if (-not (Test-PortOpen -Port 4200)) {
  Write-Host 'Starting frontend...'
  Start-Process -FilePath 'npm' -ArgumentList 'start' -WorkingDirectory $frontendDir -PassThru | Out-Null
} else {
  Write-Host 'Frontend is already running on port 4200.'
}

Write-Host 'Backend and frontend are available.'
Write-Host 'Open http://localhost:4200'
