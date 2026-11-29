# 发布到 GitHub Pages（deploy 分支）
# 用法：powershell -ExecutionPolicy Bypass -File scripts\deploy.ps1
# 需要认证：设置环境变量 GH_TOKEN，或本机已配置 git 凭证
param(
  [string]$Remote = 'https://github.com/famdic1903-hash/z77.git',
  [string]$Token = $env:GH_TOKEN
)
# Git for Windows 在受限环境下会往 stderr 打 sh.exe 警告，不能用 Stop 模式
$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $PSScriptRoot

# npm 缓存放在项目内，避免沙箱/权限问题导致 build 静默失败
$env:npm_config_cache = Join-Path $root '_npm-cache'
$env:ASTRO_TELEMETRY_DISABLED = '1'

Push-Location $root
try {
  Write-Host '构建中...'
  npm run build
  if ($LASTEXITCODE -ne 0) {
    Write-Host '构建失败，中止发布（dist 未更新）'
    exit 1
  }

  $tmp = Join-Path $env:TEMP ('z77-deploy-' + (Get-Date -Format 'HHmmss'))
  New-Item -ItemType Directory -Force -Path $tmp | Out-Null
  Copy-Item (Join-Path $root 'dist\*') $tmp -Recurse -Force
  # GitHub Pages 默认走 Jekyll，会忽略 _astro 目录；.nojekyll 关掉它
  $noj = Join-Path $root 'dist\.nojekyll'
  if (Test-Path $noj) { Copy-Item $noj $tmp -Force }

  git -C $tmp init -b deploy 2>&1 | Out-Null
  git -C $tmp add -A
  git -C $tmp -c user.name='famdic1903' -c user.email='famdic1903@gmail.com' commit -m ('deploy ' + (Get-Date -Format 'yyyy-MM-dd HH:mm')) 2>&1 | Out-Null

  $url = $Remote
  if ($Token) {
    $url = $Remote -replace 'https://', ('https://famdic1903-hash:' + $Token + '@')
  }
  Write-Host '推送 deploy 分支...'
  git -C $tmp -c http.sslBackend=openssl push $url deploy:deploy --force 2>&1 | Select-Object -Last 3

  Remove-Item -Recurse -Force $tmp
  Write-Host '完成。线上：https://famdic1903-hash.github.io/z77/  （Pages 构建 1-2 分钟）'
} finally {
  Pop-Location
}
