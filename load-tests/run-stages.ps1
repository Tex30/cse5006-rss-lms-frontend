# Runs the staged JMeter load test. Michael Teixeira.
#
# Five stages at 1 / 10 / 100 / 1,000 / 10,000 virtual users against the local
# stack. Ramp-up scales with the thread count — starting ten thousand threads
# at once measures JMeter's start-up cost rather than the server's capacity.
#
# The stack must already be running:  docker compose up -d

$ErrorActionPreference = "Stop"

# Resolved relative to this script so it works from any working directory.
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$plan = Join-Path $root "rss-server-load.jmx"
$resultsDir = Join-Path $root "results"

if (-not (Test-Path $resultsDir)) {
    New-Item -ItemType Directory -Path $resultsDir | Out-Null
}

# Adjust if JMeter lives elsewhere.
$jmeter = "C:\Development\tools\apache-jmeter-5.6.3\bin\jmeter.bat"
if (-not (Test-Path $jmeter)) {
    throw "JMeter not found at $jmeter. Download it from https://jmeter.apache.org/download_jmeter.cgi"
}

# The default heap cannot hold ten thousand threads.
$env:HEAP = "-Xms1g -Xmx4g -Xss256k"

# threads, ramp-up seconds
$stages = @(
    @(1, 1),
    @(10, 2),
    @(100, 10),
    @(1000, 30),
    @(10000, 100)
)

foreach ($stage in $stages) {
    $threads = $stage[0]
    $rampup = $stage[1]
    $label = "{0:d5}" -f $threads
    $out = Join-Path $resultsDir "stage-$label.jtl"

    if (Test-Path $out) { Remove-Item $out }

    Write-Host ""
    Write-Host "=== $threads virtual users (ramp-up ${rampup}s) ===" -ForegroundColor Cyan

    & $jmeter -n -t $plan `
        "-Jthreads=$threads" "-Jrampup=$rampup" "-Jloops=1" `
        -l $out
}

Write-Host ""
Write-Host "Done. Summarise with:  node load-tests\summarise.mjs" -ForegroundColor Green
