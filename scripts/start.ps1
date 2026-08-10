$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $PSScriptRoot
$App = Join-Path $Root "app"
$EnvPath = Join-Path $App ".env"

function New-TomcPassword {
  $bytes = New-Object byte[] 18
  [System.Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
  return [Convert]::ToBase64String($bytes).TrimEnd("=").Replace("+", "-").Replace("/", "_")
}

if (!(Test-Path -LiteralPath $EnvPath)) {
  $password = New-TomcPassword
  @"
BOARD_HOST=127.0.0.1
BOARD_PORT=4173
TOMC_ADMIN_BOOTSTRAP_USERNAME=owner
TOMC_ADMIN_BOOTSTRAP_PASSWORD=$password
TOMC_SELFHOST_WORKSPACE_ID=selfhost
TOMC_MAX_ASSET_UPLOAD_BYTES=78643200
"@ | Set-Content -Path $EnvPath -Encoding UTF8
}

$settings = @{}
Get-Content -Path $EnvPath | ForEach-Object {
  $line = $_.Trim()
  if (!$line -or $line.StartsWith("#") -or !$line.Contains("=")) { return }
  $key, $value = $line.Split("=", 2)
  $settings[$key.Trim()] = $value.Trim().Trim('"').Trim("'")
}

foreach ($key in $settings.Keys) {
  [Environment]::SetEnvironmentVariable($key, [string]$settings[$key], "Process")
}

$hostName = $settings["BOARD_HOST"]
if (!$hostName) { $hostName = "127.0.0.1" }
$port = $settings["BOARD_PORT"]
if (!$port) { $port = "4173" }
$adminUser = $settings["TOMC_ADMIN_BOOTSTRAP_USERNAME"]
if (!$adminUser) { $adminUser = "owner" }
$adminPassword = $settings["TOMC_ADMIN_BOOTSTRAP_PASSWORD"]

Write-Host ""
Write-Host "TOMC is starting..."
Write-Host "Board: http://$hostName`:$port/"
Write-Host "Admin: http://$hostName`:$port/admin"
Write-Host "Admin username: $adminUser"
Write-Host "Admin password: $adminPassword"
Write-Host ""

Push-Location $App
try {
  python server.py
} finally {
  Pop-Location
}
