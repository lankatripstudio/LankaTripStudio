# Lanka Trip Studio - start the backend API (apps/api-node) on http://localhost:5158
#
# Run from the project folder:
#   powershell -ExecutionPolicy Bypass -File .\start-backend.ps1
#
# The first run asks for your PostgreSQL password, creates the database if it is missing,
# imports the destinations guide and creates the admin sign-in (admin / admin123).
# Later runs just start the API. Leave this window open while you use the website.

# "Continue" so messages from psql/npm do not stop the script; each step checks its exit code instead.
$ErrorActionPreference = "Continue"
$api = Join-Path $PSScriptRoot "apps\api-node"
Set-Location $api

function Step($text) { Write-Host "`n==> $text" -ForegroundColor Cyan }
function Fail($text) { Write-Host "`nX $text" -ForegroundColor Red; Read-Host "Press Enter to close"; exit 1 }

# 1. Tools ---------------------------------------------------------------------------------
Step "Checking Node.js and PostgreSQL"
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Fail "Node.js is not installed. Install it from https://nodejs.org and run this again." }
$runner = if (Get-Command pnpm -ErrorAction SilentlyContinue) { "pnpm" } else { "npm" }
$psql = Get-ChildItem "C:\Program Files\PostgreSQL\*\bin\psql.exe" -ErrorAction SilentlyContinue | Sort-Object FullName | Select-Object -Last 1 -ExpandProperty FullName
if (-not $psql) { $psql = (Get-Command psql -ErrorAction SilentlyContinue).Source }
if (-not $psql) { Fail "PostgreSQL is not installed. Install it from https://www.postgresql.org/download/windows/ (remember the password you choose), then run this again." }
Write-Host "Node $(node -v), $runner, PostgreSQL: $psql"

# 2. Settings file (.env) -------------------------------------------------------------------
if (-not (Test-Path ".env")) {
  Step "Creating apps\api-node\.env"
  $secure = Read-Host "Enter your PostgreSQL password (the one for user 'postgres')" -AsSecureString
  $pgPassword = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
  $encoded = [Uri]::EscapeDataString($pgPassword)
  $jwt = -join ((48..57) + (65..90) + (97..122) | Get-Random -Count 48 | ForEach-Object { [char]$_ })
  $lines = Get-Content ".env.example"
  $lines = $lines -replace '^DATABASE_URL=.*', "DATABASE_URL=`"postgresql://postgres:$encoded@localhost:5432/trip_lanka_db?schema=public`""
  $lines = $lines -replace '^JWT_SECRET=.*', "JWT_SECRET=`"$jwt`""
  # Written without a BOM so the API can read the first line.
  [IO.File]::WriteAllLines((Join-Path $api ".env"), [string[]]$lines)
  Write-Host "Saved. (To change it later, edit apps\api-node\.env)"
}

# Read the database settings back from .env for the psql checks below.
function Read-DbUrl {
  $match = (Select-String -Path ".env" -Pattern '^DATABASE_URL="?postgresql://([^:]+):([^@]*)@([^:/]+):(\d+)/([^?"]+)').Matches
  if (-not $match) { Fail "DATABASE_URL in apps\api-node\.env is not in the form postgresql://user:password@host:port/database" }
  return $match[0]
}
$dbUrl = Read-DbUrl
$dbUser = $dbUrl.Groups[1].Value; $env:PGPASSWORD = [Uri]::UnescapeDataString($dbUrl.Groups[2].Value)
$dbHost = $dbUrl.Groups[3].Value; $dbPort = $dbUrl.Groups[4].Value; $dbName = $dbUrl.Groups[5].Value

# 3. Database ------------------------------------------------------------------------------
Step "Checking the database '$dbName'"
for ($try = 1; $try -le 3; $try++) {
  $exists = & $psql -h $dbHost -p $dbPort -U $dbUser -d postgres -w -tAc "SELECT 1 FROM pg_database WHERE datname='$dbName'" 2>&1
  if ($LASTEXITCODE -eq 0) { break }
  if ("$exists" -notmatch "password authentication failed") {
    Fail "Could not connect to PostgreSQL: $exists`nCheck that the PostgreSQL service is running (Windows Services > postgresql-x64-18)."
  }
  Write-Host "That PostgreSQL password is not correct." -ForegroundColor Yellow
  if ($try -eq 3) { Fail "Still not correct. If you forgot it, run reset-postgres-password.ps1 as administrator to set a new one." }
  $secure = Read-Host "Type the PostgreSQL password again (or close this window and run reset-postgres-password.ps1)" -AsSecureString
  $pgPassword = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
  $env:PGPASSWORD = $pgPassword
  $encoded = [Uri]::EscapeDataString($pgPassword)
  $lines = (Get-Content ".env") -replace '^DATABASE_URL="?postgresql://([^:]+):[^@]*@', "DATABASE_URL=`"postgresql://`$1:$encoded@"
  [IO.File]::WriteAllLines((Join-Path $api ".env"), [string[]]$lines)
}
if ("$exists".Trim() -ne "1") {
  Write-Host "Creating database $dbName and its tables..."
  & $psql -h $dbHost -p $dbPort -U $dbUser -d postgres -c "CREATE DATABASE $dbName;" | Out-Null
  & $psql -h $dbHost -p $dbPort -U $dbUser -d $dbName -q -f "prisma\database\schema.sql" 2>&1 | Where-Object { $_ -notmatch "transaction_timeout" } | Out-Null
}
Write-Host "Database is ready."

# 4. Packages, Prisma client, catalog and admin ----------------------------------------------
Step "Installing packages"
if ($runner -eq "pnpm") { Push-Location (Join-Path $PSScriptRoot "."); pnpm install; Pop-Location } else { npm install }
if ($LASTEXITCODE -ne 0) { Fail "Installing packages failed (see the messages above)." }

Step "Preparing the database client"
& $runner run prisma:generate
if ($LASTEXITCODE -ne 0) { Fail "prisma generate failed (see the messages above)." }

Step "Setting up the catalog (first run imports the destinations guide)"
& $runner run catalog:setup
if ($LASTEXITCODE -ne 0) { Fail "Catalog setup failed (see the messages above)." }

Step "Checking the admin sign-in"
& $runner run admin:setup -- --if-missing
if ($LASTEXITCODE -ne 0) { Fail "Admin setup failed (see the messages above)." }

# 5. Start -------------------------------------------------------------------------------
Step "Starting the API on http://localhost:5158 (keep this window open, Ctrl+C to stop)"
Write-Host "Admin: http://localhost:3000/admin/login  (first time: admin / admin123)" -ForegroundColor Green
& $runner run dev
