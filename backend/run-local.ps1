$ErrorActionPreference = 'Stop'

Set-Location $PSScriptRoot
$repository = Join-Path $env:USERPROFILE '.m2\repository'
New-Item -ItemType Directory -Force -Path $repository | Out-Null

if (-not (Test-Path '.env')) {
    throw 'Missing backend\.env. Copy .env.example to .env and configure local database and administrator credentials.'
}

$maven = Get-Command mvn.cmd -ErrorAction SilentlyContinue
if ($maven) {
    & $maven.Source "-Dmaven.repo.local=$repository" spring-boot:run
    exit $LASTEXITCODE
}

$localMaven = Join-Path $env:LOCALAPPDATA 'Programs\Apache\Maven\apache-maven-3.10.3\bin\mvn.cmd'
if (-not (Test-Path $localMaven)) {
    throw 'Maven is not installed. Install Maven 3.9+ or add mvn.cmd to PATH.'
}

& $localMaven "-Dmaven.repo.local=$repository" spring-boot:run
exit $LASTEXITCODE
