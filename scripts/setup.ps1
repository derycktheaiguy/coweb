# CoWeb setup for Windows (PowerShell)
# - Enables browser access to a local Ollama server (CORS)
# - Launches CoWeb in your default browser
#
# Usage:  powershell -ExecutionPolicy Bypass -File scripts\setup.ps1

$ErrorActionPreference = 'Stop'
Write-Host ''
Write-Host '  CoWeb setup (Windows)' -ForegroundColor Cyan
Write-Host '  ---------------------'

# 1. Allow the browser to call the local Ollama API.
$current = [Environment]::GetEnvironmentVariable('OLLAMA_ORIGINS', 'User')
if ($current -ne '*') {
    [Environment]::SetEnvironmentVariable('OLLAMA_ORIGINS', '*', 'User')
    Write-Host '  [ok] Set OLLAMA_ORIGINS=* (browser can reach Ollama)' -ForegroundColor Green
    Write-Host '       Restart Ollama for this to take effect.' -ForegroundColor Yellow
} else {
    Write-Host '  [ok] OLLAMA_ORIGINS already = *' -ForegroundColor Green
}

# 2. Offer to restart Ollama so the change applies now.
$ollama = Get-Process -Name 'ollama app', 'ollama' -ErrorAction SilentlyContinue
if ($ollama) {
    Write-Host '  [i] Ollama is running. Restarting so CORS applies...' -ForegroundColor Cyan
    $exe = (Get-CimInstance Win32_Process -Filter "Name='ollama app.exe'" | Select-Object -First 1).ExecutablePath
    $ollama | Stop-Process -Force
    Start-Sleep -Seconds 2
    if ($exe) {
        $env:OLLAMA_ORIGINS = '*'
        Start-Process -FilePath $exe
        Write-Host '  [ok] Ollama restarted.' -ForegroundColor Green
    }
}

# 3. Launch CoWeb.
$root = Split-Path -Parent $PSScriptRoot
$index = Join-Path $root 'index.html'
$node = Get-Command node -ErrorAction SilentlyContinue
if ($node) {
    Write-Host '  [i] Starting local server (WebContainers-ready)...' -ForegroundColor Cyan
    Push-Location $root
    Start-Process -FilePath 'node' -ArgumentList 'server.mjs'
    Pop-Location
    Write-Host '  [ok] Open http://localhost:4321/' -ForegroundColor Green
} else {
    Write-Host '  [i] Node not found. Opening index.html directly.' -ForegroundColor Yellow
    Start-Process $index
}
Write-Host ''
