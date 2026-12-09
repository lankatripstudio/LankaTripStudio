# Sets a NEW password for the PostgreSQL user "postgres" when the old one is forgotten.
#
# Run in PowerShell opened with "Run as administrator":
#   cd C:\Users\oshan\Documents\PROJECTS\LankaTripStudio
#   powershell -ExecutionPolicy Bypass -File .\reset-postgres-password.ps1
#
# How it works: it briefly lets local connections in without a password (pg_hba.conf "trust"),
# sets the new password, then ALWAYS puts the original pg_hba.conf back and restarts PostgreSQL.
# No databases or data are changed.

$ErrorActionPreference = "Stop"
$principal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  Write-Host "Please open PowerShell with 'Run as administrator' and run this again." -ForegroundColor Red
  Read-Host "Press Enter to close"; exit 1
}

$service = Get-CimInstance Win32_Service | Where-Object { $_.Name -like "postgresql*" } | Sort-Object Name | Select-Object -Last 1
if (-not $service) { Write-Host "No PostgreSQL Windows service was found." -ForegroundColor Red; Read-Host "Press Enter to close"; exit 1 }
$binDir = Split-Path ([regex]::Match($service.PathName, '^"?([^"]+pg_ctl\.exe)').Groups[1].Value)
$dataDir = [regex]::Match($service.PathName, '-D\s+"?([^"]+?)"?(\s+-|$)').Groups[1].Value
$psql = Join-Path $binDir "psql.exe"
$hba = Join-Path $dataDir "pg_hba.conf"
$backup = "$hba.before-reset"
Write-Host "PostgreSQL service: $($service.Name)"
Write-Host "Settings file:      $hba"

$first = Read-Host "Type the NEW password for user postgres" -AsSecureString
$second = Read-Host "Type it again" -AsSecureString
$plain = { param($s) [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)) }
$password = & $plain $first
if ($password -ne (& $plain $second)) { Write-Host "The two passwords do not match. Nothing was changed." -ForegroundColor Red; Read-Host "Press Enter to close"; exit 1 }
if ($password.Length -lt 4) { Write-Host "Use at least 4 characters. Nothing was changed." -ForegroundColor Red; Read-Host "Press Enter to close"; exit 1 }

Copy-Item $hba $backup -Force
try {
  # Temporarily allow local sign-in without a password.
  (Get-Content $backup) | ForEach-Object { if ($_ -match '^\s*#') { $_ } else { $_ -replace '(scram-sha-256|md5|password)\s*$', 'trust' } } |
    Set-Content $hba -Encoding ASCII
  Restart-Service $service.Name -Force
  Start-Sleep -Seconds 3

  $escaped = $password.Replace("'", "''")
  & $psql -h localhost -U postgres -d postgres -w -c "ALTER USER postgres WITH PASSWORD '$escaped';"
  if ($LASTEXITCODE -ne 0) { throw "psql could not change the password." }
  Write-Host "`nNew password set for user postgres." -ForegroundColor Green
}
finally {
  # Always restore the original security settings.
  Copy-Item $backup $hba -Force
  Restart-Service $service.Name -Force
  Write-Host "Original pg_hba.conf restored and PostgreSQL restarted."
}

$envFile = Join-Path $PSScriptRoot "apps\api-node\.env"
if (Test-Path $envFile) {
  Remove-Item $envFile
  Write-Host "Removed apps\api-node\.env so start-backend.ps1 asks for the new password."
}
Write-Host "`nNow run:  powershell -ExecutionPolicy Bypass -File .\start-backend.ps1" -ForegroundColor Cyan
Read-Host "Press Enter to close"
