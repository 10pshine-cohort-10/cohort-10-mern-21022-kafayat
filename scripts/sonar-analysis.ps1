$ErrorActionPreference = "Stop"

function Assert-CommandSuccess {
    param([string]$Message)

    if ($LASTEXITCODE -ne 0) {
        throw $Message
    }
}

$root = Split-Path -Parent $PSScriptRoot

Push-Location $root

try {
    $server = Invoke-RestMethod `
        "http://localhost:9000/api/system/status"

    if ($server.status -ne "UP") {
        throw "SonarQube server is not operational."
    }

    if ([string]::IsNullOrWhiteSpace($env:SONAR_TOKEN)) {
        throw "Set the SONAR_TOKEN environment variable first."
    }

    Write-Host "`nGenerating backend coverage..."

    npm --prefix backend run test:coverage

    Assert-CommandSuccess "Backend tests failed."

    Write-Host "`nGenerating frontend coverage..."

    npm --prefix frontend run test:coverage

    Assert-CommandSuccess "Frontend tests failed."

    Write-Host "`nPreparing coverage reports..."

    node scripts/prepare-coverage.mjs

    Assert-CommandSuccess "Coverage preparation failed."

    Write-Host "`nRunning SonarQube analysis..."

    npx --yes @sonar/scan@5.1.0

    Assert-CommandSuccess "SonarQube scanner failed."

    Write-Host "`nAnalysis submitted successfully."
    Write-Host "Open http://localhost:9000 to review results."
}
finally {
    Pop-Location
}