# Builds the submission archive. Michael Teixeira.
#
# Includes the .git directory on purpose. The Assessment 2 feedback said
# "Git metadata is not included in this ZIP, so commit/branch quality cannot be
# independently assessed from the archive" — which meant the branch and commit
# history counted for nothing on a criterion that explicitly asks for it.
#
# Excludes the things that must never be submitted: dependencies, build output
# and test artefacts, all of which are reproducible from what is included.

$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$name = "CSE5006_A3_23358037_MichaelTeixeira"
$staging = Join-Path $env:TEMP $name
$zip = Join-Path (Split-Path -Parent $root) "$name.zip"

# Robocopy mirrors into a clean staging folder so the exclusions are applied
# before anything is compressed.
if (Test-Path $staging) { Remove-Item $staging -Recurse -Force }
if (Test-Path $zip) { Remove-Item $zip -Force }

$excludeDirs = @(
    "node_modules",
    ".next",
    "test-results",
    "playwright-report",
    "generated",
    # Private working notes. Gitignored, so they are absent from the history —
    # but robocopy copies the working tree, ignore rules and all.
    "docs"
)

$excludeFiles = @("jmeter.log")

Write-Host "Staging files..." -ForegroundColor Cyan
# /MIR mirrors, /XD excludes directories anywhere in the tree, /NFL /NDL /NJH
# /NJS keep the output quiet. Robocopy uses exit codes 0-7 for success.
robocopy $root $staging /MIR /XD $excludeDirs /XF $excludeFiles /NFL /NDL /NJH /NJS /NP | Out-Null
if ($LASTEXITCODE -ge 8) { throw "robocopy failed with exit code $LASTEXITCODE" }

# Confirm the git history actually made it in — the whole point of this script.
if (-not (Test-Path (Join-Path $staging ".git"))) {
    throw "The .git directory is missing from the staging folder."
}

Write-Host "Compressing..." -ForegroundColor Cyan
# NOT Compress-Archive with a "$staging\*" wildcard: that silently skips hidden
# items, and .git is hidden on Windows — which produces an archive with no
# history in it and no warning that anything was left out. CreateFromDirectory
# takes the whole tree, hidden entries included.
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::CreateFromDirectory(
    $staging,
    $zip,
    [System.IO.Compression.CompressionLevel]::Optimal,
    $true    # keep a single top-level folder inside the archive
)

# Verify the archive rather than trusting it. The point of this script is the
# git history; an archive without it is worse than useless because it looks fine.
$archive = [System.IO.Compression.ZipFile]::OpenRead($zip)
try {
    # Both separators: .NET writes backslashes into the archive on Windows, so
    # a forward-slash-only pattern silently matches nothing and the check
    # reports a failure that isn't real (or worse, passes one that is).
    $gitEntries = @($archive.Entries | Where-Object { $_.FullName -match '[\\/]\.git[\\/]' }).Count
    $junkEntries = @($archive.Entries | Where-Object {
        $_.FullName -match 'node_modules|[\\/]\.next[\\/]|test-results[\\/]|[\\/]docs[\\/]'
    }).Count
    $total = $archive.Entries.Count
}
finally {
    $archive.Dispose()
}

if ($gitEntries -eq 0) { throw "The archive contains no .git entries." }
if ($junkEntries -gt 0) { throw "The archive contains $junkEntries excluded entries." }

Remove-Item $staging -Recurse -Force

$sizeMb = [math]::Round((Get-Item $zip).Length / 1MB, 1)
Write-Host ""
Write-Host "Created $zip ($sizeMb MB)" -ForegroundColor Green
Write-Host "$total entries, $gitEntries of them git history." -ForegroundColor Green
Write-Host "No node_modules, .next or test-results." -ForegroundColor Green
