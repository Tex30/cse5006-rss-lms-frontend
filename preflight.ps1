# Checks the stack is demo-ready. Michael Teixeira.
#
#   .\preflight.ps1              # against the proxied stack on port 80
#   .\preflight.ps1 -BaseUrl http://<public-ip>
#
# Run this before a demonstration rather than discovering a stopped container
# in front of an audience.

param(
    [string]$BaseUrl = "http://localhost",
    # Skip the tracing checks when the observability overlay is not running.
    [switch]$NoOtel
)

$ErrorActionPreference = "Continue"
$script:failures = 0

function Check {
    param([string]$Name, [scriptblock]$Test)
    try {
        $detail = & $Test
        Write-Host ("  PASS  {0,-34} {1}" -f $Name, $detail) -ForegroundColor Green
    }
    catch {
        Write-Host ("  FAIL  {0,-34} {1}" -f $Name, $_.Exception.Message) -ForegroundColor Red
        $script:failures++
    }
}

function Get-Json {
    param([string]$Path)
    return Invoke-RestMethod -Uri "$BaseUrl$Path" -TimeoutSec 10
}

Write-Host ""
Write-Host "Preflight against $BaseUrl" -ForegroundColor Cyan
Write-Host ""

Check "containers running" {
    $names = @(docker ps --format "{{.Names}}")
    foreach ($n in @("rss-postgres", "rss-api", "rss-frontend")) {
        if ($names -notcontains $n) { throw "$n is not running" }
    }
    "postgres, api, frontend up"
}

Check "health endpoint" {
    $h = Get-Json "/health"
    if ($h.status -ne "healthy") { throw "status is $($h.status)" }
    "database $($h.database)"
}

Check "frontend pages" {
    foreach ($p in @("/", "/dashboard", "/reports", "/rss-client", "/admin", "/feeds", "/about")) {
        $code = (Invoke-WebRequest -Uri "$BaseUrl$p" -TimeoutSec 15 -UseBasicParsing).StatusCode
        if ($code -ne 200) { throw "$p returned $code" }
    }
    "7 pages returning 200"
}

Check "RSS document" {
    $xml = (Invoke-WebRequest -Uri "$BaseUrl/api/rss" -TimeoutSec 10 -UseBasicParsing).Content
    if ($xml -notmatch '<rss version="2.0"') { throw "not RSS 2.0" }
    if ($xml -notmatch "<item>") { throw "no items in the feed" }
    "valid RSS 2.0 with items"
}

Check "metrics have data" {
    $m = Get-Json "/api/metrics"
    if ($m.totals.requests -lt 100) { throw "only $($m.totals.requests) requests logged" }
    "$($m.totals.requests) requests, $($m.totals.uniqueClients) clients"
}

Check "charts will have shape" {
    # A flat 24 hours means the simulated history has aged out and the
    # dashboard will look empty on screen.
    $m = Get-Json "/api/metrics"
    $hours = @($m.requestsOverTime | Where-Object { $_.count -gt 0 }).Count
    if ($hours -lt 4) { throw "only $hours active hours - run: npm run simulate --prefix api" }
    "$hours of 24 hours have traffic"
}

Check "alerts endpoint" {
    $a = Get-Json "/api/alerts"
    $problems = $a.counts.error + $a.counts.warning
    if ($problems -gt 0) { "$problems active - fine if intended" } else { "all clear" }
}

Check "report and CSV export" {
    $r = Get-Json "/api/report?days=7"
    $csv = Invoke-WebRequest -Uri "$BaseUrl/api/report?days=7&format=csv" -TimeoutSec 10 -UseBasicParsing
    if ($csv.Headers["Content-Type"] -notmatch "csv") { throw "CSV content-type missing" }
    "$($r.totals.requests) requests in period, CSV exports"
}

if (-not $NoOtel) {
    # The host without a port, so the observability UIs can be reached on theirs.
    $otelHost = ($BaseUrl -replace ":\d+$", "")

    Check "Jaeger has both services" {
        $svc = Invoke-RestMethod -Uri "$otelHost`:16686/api/services" -TimeoutSec 15
        foreach ($n in @("rss-api", "rss-frontend")) {
            if ($svc.data -notcontains $n) { throw "$n has not reported a trace" }
        }
        "rss-api and rss-frontend reporting"
    }

    Check "Zipkin has both services" {
        $svc = Invoke-RestMethod -Uri "$otelHost`:9411/api/v2/services" -TimeoutSec 15
        if ($svc.Count -lt 2) { throw "only $($svc.Count) service(s)" }
        "$($svc.Count) services"
    }

    Check "collector exporting spans" {
        # Received but not exported means the pipeline is silently dropping data.
        $q = Invoke-RestMethod -Uri "$otelHost`:9090/api/v1/query?query=otelcol_exporter_send_failed_spans" -TimeoutSec 15
        $failed = 0
        foreach ($r in $q.data.result) { $failed += [int]$r.value[1] }
        if ($failed -gt 0) { throw "$failed spans failed to export" }

        $sent = Invoke-RestMethod -Uri "$otelHost`:9090/api/v1/query?query=otelcol_exporter_sent_spans" -TimeoutSec 15
        $total = 0
        foreach ($r in $sent.data.result) { $total += [int]$r.value[1] }
        if ($total -lt 1) { throw "no spans exported yet - browse the site first" }
        "$total spans exported, 0 failed"
    }
}

Write-Host ""
if ($script:failures -eq 0) {
    Write-Host "Ready to demonstrate." -ForegroundColor Green
} else {
    Write-Host "$($script:failures) check(s) failed - fix before presenting." -ForegroundColor Red
    exit 1
}
Write-Host ""
