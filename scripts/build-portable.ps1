$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$runtimeVersion = 'b13171'
$modelSource = 'G:\models\Qwen_Qwen3.5-2B-Q4_K_M.gguf'
$modelName = 'Qwen_Qwen3.5-2B-Q4_K_M.gguf'
$cache = Join-Path $root '.portable-cache'
$runtimeCache = Join-Path $cache 'runtime'
$archive = Join-Path $cache "llama-$runtimeVersion-bin-win-cpu-x64.zip"
$out = Join-Path $root 'portable-test'

if (!(Test-Path -LiteralPath $modelSource -PathType Leaf)) { throw "Model not found at $modelSource" }
New-Item -ItemType Directory -Force $cache,$out,(Join-Path $out 'runtime'),(Join-Path $out 'models'),(Join-Path $out 'data'),(Join-Path $out 'licenses') | Out-Null
if (!(Test-Path -LiteralPath $archive)) {
  Invoke-WebRequest "https://github.com/ggml-org/llama.cpp/releases/download/$runtimeVersion/llama-$runtimeVersion-bin-win-cpu-x64.zip" -OutFile $archive
}
if (!(Test-Path -LiteralPath (Join-Path $runtimeCache 'llama-server.exe'))) {
  Expand-Archive -LiteralPath $archive -DestinationPath $runtimeCache -Force
}

Push-Location $root
try { & npm run build; if ($LASTEXITCODE -ne 0) { throw 'Frontend build failed' }
  & npx tauri build --config src-tauri/tauri.portable.conf.json --no-bundle
  if ($LASTEXITCODE -ne 0) { throw 'Tauri portable build failed' }
} finally { Pop-Location }

Copy-Item -LiteralPath (Join-Path $root 'src-tauri\target\release\ai-thesis-panelist.exe') -Destination (Join-Path $out 'Viva.exe') -Force
Copy-Item (Join-Path $runtimeCache '*.dll') (Join-Path $out 'runtime') -Force
Copy-Item -LiteralPath (Join-Path $runtimeCache 'llama-server.exe') -Destination (Join-Path $out 'runtime') -Force
Copy-Item -LiteralPath (Join-Path $runtimeCache 'LICENSE-LLVM-OpenMP') -Destination (Join-Path $out 'licenses') -Force

$modelDestination = Join-Path (Join-Path $out 'models') $modelName
if (!(Test-Path -LiteralPath $modelDestination) -or (Get-Item -LiteralPath $modelDestination).Length -ne (Get-Item -LiteralPath $modelSource).Length) {
  Copy-Item -LiteralPath $modelSource -Destination $modelDestination -Force
}
function Get-Sha256([string]$path) {
  $stream = [System.IO.File]::OpenRead($path)
  try {
    $algorithm = [System.Security.Cryptography.SHA256]::Create()
    try { return [BitConverter]::ToString($algorithm.ComputeHash($stream)).Replace('-', '') }
    finally { $algorithm.Dispose() }
  } finally { $stream.Dispose() }
}
$sourceHash = Get-Sha256 $modelSource
$copyHash = Get-Sha256 $modelDestination
if ($sourceHash -ne $copyHash) { throw 'Copied model hash does not match the original' }

$licenseRoot = Join-Path $out 'licenses'
Invoke-WebRequest "https://raw.githubusercontent.com/ggml-org/llama.cpp/$runtimeVersion/LICENSE" -OutFile (Join-Path $licenseRoot 'LICENSE-llama.cpp')
Invoke-WebRequest 'https://huggingface.co/Qwen/Qwen3.5-2B/resolve/main/LICENSE' -OutFile (Join-Path $licenseRoot 'LICENSE-Qwen3.5-2B')
$licenses = Invoke-RestMethod "https://api.github.com/repos/ggml-org/llama.cpp/contents/licenses?ref=$runtimeVersion"
foreach ($license in $licenses) {
  if ($license.type -eq 'file') { Invoke-WebRequest $license.download_url -OutFile (Join-Path $licenseRoot $license.name) }
}
Copy-Item -LiteralPath (Join-Path $root 'tests\fixtures\searchable.pdf') -Destination (Join-Path $out 'data\sample-paper.pdf') -Force
New-Item -ItemType File -Path (Join-Path $out 'portable-test.marker') -Force | Out-Null
Write-Output "Portable folder: $out"
Write-Output "Model SHA256: $sourceHash"
