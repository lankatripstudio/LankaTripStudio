# Swaps the old website UI for the new one in apps/web/src.
# Keeps all logic (src/lib, src/context, src/types) and both backends untouched.
# Run from the project root:  powershell -ExecutionPolicy Bypass -File .\apply-new-ui.ps1

$ErrorActionPreference = "Stop"
Set-Location -LiteralPath $PSScriptRoot
$web = Join-Path $PSScriptRoot "apps\web"
$newUi = Join-Path $web "_new-ui"

if (-not (Test-Path -LiteralPath $newUi)) { Write-Host "Nothing to apply: apps\web\_new-ui was not found." -ForegroundColor Yellow; exit 1 }

# 1. Keep the old UI safe on a backup branch (points at your last commit).
git show-ref --verify --quiet refs/heads/backup/old-ui
if ($LASTEXITCODE -ne 0) { git branch backup/old-ui; Write-Host "Saved the old UI on branch backup/old-ui" -ForegroundColor Green }

# 2. Work on a separate branch for the new UI.
$current = (git rev-parse --abbrev-ref HEAD).Trim()
if ($current -ne "feature/new-ui") {
  git show-ref --verify --quiet refs/heads/feature/new-ui
  if ($LASTEXITCODE -eq 0) { git checkout feature/new-ui } else { git checkout -b feature/new-ui }
}

# 3. Remove the old pages and components (cmd's rmdir copes with folder names like [slug]).
cmd /c rmdir /s /q "$web\src\components" 2>$null
cmd /c rmdir /s /q "$web\src\app" 2>$null

# 4. Move the new UI into place.
robocopy "$newUi\app" "$web\src\app" /E /NFL /NDL /NJH /NJS /NP | Out-Null
robocopy "$newUi\components" "$web\src\components" /E /NFL /NDL /NJH /NJS /NP | Out-Null
cmd /c rmdir /s /q "$newUi"
cmd /c rmdir /s /q "$web\.next" 2>$null

Write-Host ""
Write-Host "New UI applied on branch feature/new-ui." -ForegroundColor Green
Write-Host "Next: cd apps\web ; pnpm typecheck ; pnpm dev" -ForegroundColor Cyan
