$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$port = if ($env:SERVER_PORT) { [int]$env:SERVER_PORT } else { 8080 }
if ([System.Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners().Port -contains $port) {
    $health = $null
    try {
        $health = Invoke-RestMethod -Uri "http://localhost:$port/api/health" -TimeoutSec 4 -MaximumRedirection 0
    } catch {
        Write-Warning "The service on port $port did not return a health response."
    }
    if ($health.data.app -eq 'UP' -and $health.data.mysql -eq 'UP') {
        Write-Host "Backend already running. Open http://localhost:$port/swagger-ui/index.html"
        exit 0
    }
    throw "Port $port is occupied. Stop the existing service or set SERVER_PORT."
}

# Spring imports the project-local .env file.
if (!(Test-Path -LiteralPath '.env')) { throw 'Missing backend/.env' }
foreach ($line in Get-Content -LiteralPath '.env') {
    if ($line -match '^([A-Z_][A-Z_0-9]*)=') {
        [Environment]::SetEnvironmentVariable($Matches[1],$null,'Process')
    }
}
$runner = if (Get-Command mvn.cmd -ErrorAction SilentlyContinue) { 'mvn.cmd' } else { '.\mvnw.cmd' }
& $runner spring-boot:run '-Dspring-boot.run.jvmArguments=-Dspring.devtools.restart.enabled=false'
exit $LASTEXITCODE
