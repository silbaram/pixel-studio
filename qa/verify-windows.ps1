param([Parameter(Mandatory = $true)][string]$Zip)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$archive = Get-Item -LiteralPath $Zip
$hash = (Get-FileHash -LiteralPath $archive.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
if ((Get-Content -Raw -LiteralPath ($archive.FullName + '.sha256')).Trim() -cne "$hash  $($archive.Name)") {
    throw 'Portable ZIP checksum mismatch'
}
$temp = Join-Path ([IO.Path]::GetTempPath()) ('.Pixel Studio ' + [Guid]::NewGuid())
$originalPath = $env:Path
New-Item -ItemType Directory -Path $temp | Out-Null
try {
    Expand-Archive -LiteralPath $archive.FullName -DestinationPath $temp
    $product = Join-Path $temp ($archive.BaseName -replace '-win-x64$', '')
    Push-Location -LiteralPath $product
    try {
        # Exercise the same launcher a customer opens, without system Node or npm.
        $env:Path = "$env:SystemRoot\System32;$env:SystemRoot"
        $node = (Get-Item -LiteralPath 'runtime\node.exe').FullName
        $nodeVersion = & $node --version
        if ($LASTEXITCODE -ne 0) { throw 'Bundled runtime failed to start' }
        if ((Get-Item -LiteralPath 'runtime\LICENSE').Length -lt 1) { throw 'Missing runtime license' }
        & $node qa/test-launcher.mjs
        if ($LASTEXITCODE -ne 0) { throw 'Windows launcher failed' }
        $edits = Join-Path $temp 'edits.json'
        [IO.File]::WriteAllText($edits, '{"burstTime":1.14}')
        $out = Join-Path $temp 'game output'
        & $node tools/render.mjs --preset ice-pillar-burst --edits $edits --out $out | Out-Null
        if ($LASTEXITCODE -ne 0) { throw 'Portable CLI export failed' }
        $atlas = Get-Content -Raw -Encoding UTF8 -LiteralPath (Join-Path $out 'ice-pillar-burst.composite.json') | ConvertFrom-Json
        if ($atlas.frames.Count -ne 48 -or $atlas.meta.vfx.options.burstTime -ne 1.14) { throw 'Edited atlas mismatch' }
        foreach ($name in @($atlas.meta.image, $atlas.meta.vfx.renderer.notice, 'GAME-USE-KO.txt')) {
            if (-not (Test-Path -LiteralPath (Join-Path $out $name) -PathType Leaf)) { throw "Missing export file: $name" }
        }
        $report = [ordered]@{ zip = $archive.Name; sha256 = $hash; node = $nodeVersion; launcher = 'pass'; cliFrames = 48; burstTime = 1.14 }
        $report | ConvertTo-Json | Set-Content -Encoding UTF8 -LiteralPath (Join-Path $archive.DirectoryName 'verification-windows.json')
        $report | ConvertTo-Json
    } finally { Pop-Location }
} finally {
    $env:Path = $originalPath
    Remove-Item -Recurse -Force -LiteralPath $temp
}
