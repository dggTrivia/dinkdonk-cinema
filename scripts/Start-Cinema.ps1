param([switch]$NoBrowser)
$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $PSScriptRoot
$server = Join-Path $project 'standby-server.js'
$bridge = Join-Path $project 'obs-bridge.js'
$relay = Join-Path $project 'local-carryover\cinema-chat-relay.py'
$media = Join-Path $project 'local-carryover\media\Commercials'
$logs = Join-Path $project 'cache\windows-launch'
$base = 'http://127.0.0.1:19070'
$bridgeUrl = 'http://127.0.0.1:19090/'
$relayUrl = 'http://127.0.0.1:18865/healthz'

function Read-Local([string]$Url) {
    try { Invoke-RestMethod -Uri $Url -TimeoutSec 2 -ErrorAction Stop } catch { $null }
}
function Wait-Local([string]$Url, [scriptblock]$Valid) {
    for ($attempt = 0; $attempt -lt 24; $attempt++) {
        $response = Read-Local $Url
        if ($null -ne $response -and (& $Valid $response)) { return $response }
        Start-Sleep -Milliseconds 250
    }
    throw "No expected response from $Url. Check $logs."
}
function Confirm-Port([int]$Port, [string]$File) {
    $listeners = @(Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue)
    foreach ($listener in $listeners) {
        $owner = Get-CimInstance Win32_Process -Filter "ProcessId=$($listener.OwningProcess)"
        if (!$owner.CommandLine -or $owner.CommandLine.IndexOf($File, [StringComparison]::OrdinalIgnoreCase) -lt 0) {
            throw "Port $Port is already owned by PID $($listener.OwningProcess). Close the other cinema instance or service first."
        }
    }
    return $listeners.Count -gt 0
}
function Get-RelayPython {
    $venv = Join-Path $project '.cinema-venv'
    $python = Join-Path $venv 'Scripts\python.exe'
    if (!(Test-Path -LiteralPath $python -PathType Leaf)) {
        $launcher = Get-Command py.exe -ErrorAction SilentlyContinue
        if ($launcher) { & $launcher.Source -3 -m venv $venv }
        else {
            $interpreter = Get-Command python.exe -ErrorAction SilentlyContinue
            if (!$interpreter) { throw 'Install Python 3.11 or later to start the chat relay.' }
            & $interpreter.Source -m venv $venv
        }
        if ($LASTEXITCODE -or !(Test-Path -LiteralPath $python -PathType Leaf)) { throw 'Could not create the relay virtual environment.' }
    }
    $hasDependency = & $python -c "import importlib.util; print(importlib.util.find_spec('aiohttp') is not None)"
    if ($LASTEXITCODE -or $hasDependency -ne 'True') {
        Write-Host 'Installing the chat relay dependency in .cinema-venv...'
        $requirements = Join-Path $PSScriptRoot 'requirements-cinema.txt'
        & $python -m pip --disable-pip-version-check install -r $requirements | Out-Host
        if ($LASTEXITCODE) { throw 'Could not install the chat relay dependency. Check your internet access.' }
    }
    return $python
}

try {
    if (!(Test-Path -LiteralPath (Join-Path $media 'player.html'))) { throw 'The checkout is missing its pre-show player. Extract the complete project.' }
    $node = (Get-Command node.exe -ErrorAction SilentlyContinue).Source
    if (!$node) {
        $node = @("$env:ProgramFiles\nodejs\node.exe", "$env:LOCALAPPDATA\Programs\nodejs\node.exe") |
            Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1
    }
    if (!$node) { throw 'Install Node.js 22 or later and reopen the launcher.' }
    $version = & $node --version
    if ($LASTEXITCODE -or $version -notmatch '^v(\d+)\.' -or [int]$Matches[1] -lt 22) { throw 'Node.js 22 or later is required.' }

    $serverRunning = Confirm-Port 19070 $server
    $bridgeRunning = Confirm-Port 19090 $bridge
    New-Item -ItemType Directory -Force -Path $logs | Out-Null
    $chat = Read-Local $relayUrl
    if (!$chat) {
        if (Get-NetTCPConnection -State Listen -LocalPort 18865 -ErrorAction SilentlyContinue) {
            throw 'Port 18865 is occupied and did not answer as the cinema chat relay.'
        }
        $python = Get-RelayPython
        Start-Process -FilePath $python -ArgumentList ('-u "' + $relay + '"') -WorkingDirectory $project -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logs 'relay.log') -RedirectStandardError (Join-Path $logs 'relay-error.log')
        $chat = Wait-Local $relayUrl { param($value) $value.service -eq 'cinema-chat-relay' }
    }
    if ($chat.service -ne 'cinema-chat-relay') { throw 'Unexpected service on relay port 18865.' }
    if (!$chat.connected) { Write-Warning 'The DGG relay is still connecting. Chat will appear when it connects.' }

    $env:STANDBY_PORT = '19070'
    $env:STANDBY_ROOM = '1'
    $env:CINEMA_LOBBY_QUEUE = '1'
    $env:DGG_RELAY = '127.0.0.1:18865'
    $env:OBS_BRIDGE_PORT = '19090'
    $env:OBS_BRIDGE_HOST = '127.0.0.1'
    $env:OBS_FILM_SCENE = 'Movie'
    $env:CINEMA_PRESHOW_ROOT = $media
    if (!$serverRunning) {
        Start-Process -FilePath $node -ArgumentList ('"' + $server + '"') -WorkingDirectory $project -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logs 'server.log') -RedirectStandardError (Join-Path $logs 'server-error.log')
    }
    $null = Wait-Local "$base/ctl/room-state" { param($value) $value.resetCinema -eq $true }
    if (!$bridgeRunning) {
        $style = if ($NoBrowser) { 'Hidden' } else { 'Normal' }
        Start-Process -FilePath $node -ArgumentList ('"' + $bridge + '"') -WorkingDirectory $project -WindowStyle $style -RedirectStandardOutput (Join-Path $logs 'bridge.log') -RedirectStandardError (Join-Path $logs 'bridge-error.log')
    }
    $bridgeState = Wait-Local $bridgeUrl { param($value) $value -like 'obs-bridge:*' }
    if ($bridgeState -notlike 'obs-bridge: OBS ready*') {
        Write-Warning 'The app is ready. Open OBS with DGG Cinema Christmas and enable the WebSocket server to connect the bridge.'
    }
    if (!$NoBrowser) { Start-Process "$base/control.html" }
    Write-Output "Cinema host panel: $base/control.html"
} catch {
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}
