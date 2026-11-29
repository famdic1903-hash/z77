# 全量备份：源码 + 构建产物 + git 完整历史
# 用法：pwsh -File scripts\backup.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$stamp = Get-Date -Format 'yyyyMMdd-HHmm'
$outDir = Join-Path $root '备份'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$zip = Join-Path $outDir "z77_backup_$stamp.zip"
$tmp = Join-Path $env:TEMP "z77_pack_$stamp"
New-Item -ItemType Directory -Force -Path $tmp | Out-Null

# 1. 源码（不含 node_modules / dist / .git）
$srcDst = Join-Path $tmp 'source'
robocopy $root $srcDst /E /XD node_modules dist .git 备份 .astro /NFL /NDL /NJH /NJS /NP | Out-Null

# 2. 构建产物
$distSrc = Join-Path $root 'dist'
if (Test-Path $distSrc) {
  robocopy $distSrc (Join-Path $tmp 'dist') /E /NFL /NDL /NJH /NJS /NP | Out-Null
}

# 3. git 完整历史（bundle，可完整恢复提交记录）
$bundle = Join-Path $tmp 'repo.bundle'
if (Test-Path (Join-Path $root '.git')) {
  Push-Location $root
  try { git bundle create $bundle --all 2>&1 | Out-Null } finally { Pop-Location }
}

Compress-Archive -Path (Join-Path $tmp '*') -DestinationPath $zip -Force
Remove-Item -Recurse -Force $tmp

$size = [math]::Round((Get-Item $zip).Length / 1MB, 2)
Write-Host "备份完成: $zip ($size MB)"
Write-Host "内容: source/ dist/ repo.bundle"
