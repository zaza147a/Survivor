# Run in a separate folder with at least 10 GB free. Existing data.grf is never replaced.
$ErrorActionPreference = 'Stop'
$base = 'https://github.com/zaza147a/Survivor/releases/download/data-grf-v1'
$expected = 'd8017dc72315c3a6bfc8a77044fc13bd186638dd3eb4e38b9d9b392a17eaeecc'
$target = Join-Path $PWD 'data.grf'
if (Test-Path -LiteralPath $target) { throw 'data.grf already exists. Choose an empty folder.' }
$temp = "$target.$([guid]::NewGuid()).tmp"
$output = [IO.File]::Open($temp, 'CreateNew', 'Write')
try {
    try {
        foreach ($n in 1..3) {
            $name = "data.grf.00$n"
            $part = Join-Path $PWD $name
            if (!(Test-Path -LiteralPath $part)) {
                Write-Host "Downloading $name"
                $download = "$part.$([guid]::NewGuid()).tmp"
                try {
                    & curl.exe -fL --retry 3 -o $download "$base/$name"
                    if ($LASTEXITCODE -ne 0) { throw "Download failed for $name" }
                    [IO.File]::Move($download, $part)
                } finally {
                    if (Test-Path -LiteralPath $download) { Remove-Item -LiteralPath $download }
                }
            }
            $inputStream = [IO.File]::OpenRead($part)
            try { $inputStream.CopyTo($output) } finally { $inputStream.Dispose() }
        }
    } finally { $output.Dispose() }
    if ((Get-FileHash -LiteralPath $temp -Algorithm SHA256).Hash -ne $expected) {
        throw 'SHA-256 mismatch. Check existing parts or retry in an empty folder.'
    }
    [IO.File]::Move($temp, $target)
    Write-Host "Verified $target"
} finally {
    if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp }
}