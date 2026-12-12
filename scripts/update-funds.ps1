# 用法：powershell -File scripts\update-funds.ps1 -Source <新的 funds.json 路徑>
# 驗證 JSON → 覆蓋網站的 funds.json → commit → push（有設定 GitHub 遠端時），Netlify 會自動重新上線。
param([Parameter(Mandatory = $true)][string]$Source)
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
Set-Location $repo

$json = Get-Content -Raw -Encoding UTF8 $Source | ConvertFrom-Json
if (-not $json.rows -or $json.rows.Count -lt 11) { throw "funds.json 的 rows 太少（$($json.rows.Count) 筆），不更新網站。" }
foreach ($r in $json.rows) {
  foreach ($k in 'group', 'code', 'name', 'currency', 'nav', 'date', 'change_pct') {
    if ($null -eq $r.$k) { throw "基金 $($r.code) 缺少欄位 $k" }
  }
}

# 只接受官方開放資料：必須帶來源與授權標示
if (-not (($json.meta | ForEach-Object { $_.value }) -match 'data\.gov\.tw/license')) { throw '缺少政府開放資料的來源與授權標示，不更新網站。' }

Copy-Item -Force $Source (Join-Path $repo 'funds.json')
git add funds.json scripts/ytd-base.json
git diff --cached --quiet
if ($LASTEXITCODE -eq 0) { Write-Output '資料沒有變動，不需要提交。'; exit 0 }
$date = ($json.rows | ForEach-Object { $_.date } | Sort-Object -Descending | Select-Object -First 1)
git commit -q -m "每日基金資料更新 $date"
if (git remote) { git push -q origin main; Write-Output "已推送到 GitHub（資料日期 $date），Netlify 約 1 分鐘內更新。" }
else { Write-Output "已提交（資料日期 $date），但還沒設定 GitHub 遠端，所以沒有推送。" }
