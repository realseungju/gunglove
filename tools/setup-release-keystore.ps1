<#
.SYNOPSIS
  Interactive local generator for GUNGLOVE's Google Play Upload Keystore (.keystore / PKCS12)
  and automatic GitHub Actions Secrets uploader.

.DESCRIPTION
  - Generates a 4096-bit RSA PKCS12 upload keystore valid for 10,000 days (~27 years, past Play Store's 2033 requirement).
  - Passwords are entered via masked Read-Host -AsSecureString directly in your local terminal.
  - Saves the keystore outside Git ($env:USERPROFILE\.android\gunglove-release.keystore).
  - Uploads the 4 signing secrets to GitHub Actions via `gh secret set`.
  - NEVER commit the generated keystore file or passwords to Git!
#>

[CmdletBinding()]
param(
  [string]$Repo = "realseungju/gunglove",
  [string]$Alias = "gunglove-upload",
  [string]$OutputPath = (Join-Path $env:USERPROFILE ".android\gunglove-release.keystore"),
  [switch]$SkipGitHubSecrets
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

function Resolve-OpenSsl {
  $cmd = Get-Command openssl -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  $gitSsl = "C:\Program Files\Git\usr\bin\openssl.exe"
  if (Test-Path $gitSsl) { return $gitSsl }
  throw "openssl not found. Install Git for Windows or OpenSSL first."
}

function ConvertFrom-SecureStringPlain([Security.SecureString]$Secure) {
  $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($Secure)
  try {
    return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
  } finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
  }
}

Write-Host "=== GUNGLOVE Google Play Upload Keystore Setup ===" -ForegroundColor Yellow
Write-Host "Output path: $OutputPath"
Write-Host "Key alias  : $Alias"
Write-Host ""

if (Test-Path $OutputPath) {
  $overwrite = Read-Host "Keystore already exists at $OutputPath. Overwrite? (y/N)"
  if ($overwrite -notin @("y", "Y")) {
    Write-Host "Cancelled. Existing keystore was NOT modified." -ForegroundColor Cyan
    exit 0
  }
}

$cn = Read-Host "Developer / Organization Name (default: GUNGLOVE)"
if ([string]::IsNullOrWhiteSpace($cn)) { $cn = "GUNGLOVE" }

$country = Read-Host "2-letter Country Code (default: KR)"
if ([string]::IsNullOrWhiteSpace($country)) { $country = "KR" }

$secPass1 = Read-Host -AsSecureString "Enter Upload Keystore Password (min 8 chars, remember & back up!)"
$secPass2 = Read-Host -AsSecureString "Confirm Upload Keystore Password"
$plainPass1 = ConvertFrom-SecureStringPlain $secPass1
$plainPass2 = ConvertFrom-SecureStringPlain $secPass2

if ($plainPass1.Length -lt 8) {
  throw "Password must be at least 8 characters."
}
if ($plainPass1 -cne $plainPass2) {
  throw "Passwords do not match."
}

$openssl = Resolve-OpenSsl
$outDir = Split-Path -Parent $OutputPath
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$tmpKey = Join-Path $env:TEMP ("gunglove-rel-key-" + [Guid]::NewGuid().ToString("N") + ".pem")
$tmpCrt = Join-Path $env:TEMP ("gunglove-rel-crt-" + [Guid]::NewGuid().ToString("N") + ".pem")

try {
  Write-Host "`nGenerating 4096-bit RSA upload key & X.509 certificate (valid 10,000 days)..." -ForegroundColor Cyan
  & $openssl req -x509 -newkey rsa:4096 -nodes `
    -keyout $tmpKey -out $tmpCrt -days 10000 `
    -subj "/CN=$cn/O=$cn/C=$country"
  if ($LASTEXITCODE -ne 0) { throw "openssl req failed" }

  # Export as PKCS12 keystore (natively supported by JDK 21 Gradle/apksigner/jarsigner)
  $env:GUNGLOVE_KS_PASS = $plainPass1
  & $openssl pkcs12 -export `
    -in $tmpCrt -inkey $tmpKey `
    -out $OutputPath `
    -name $Alias `
    -passout "env:GUNGLOVE_KS_PASS"
  if ($LASTEXITCODE -ne 0) { throw "openssl pkcs12 export failed" }

  Write-Host "`nCertificate info:" -ForegroundColor Green
  & $openssl x509 -in $tmpCrt -noout -subject -dates -fingerprint -sha256
} finally {
  Remove-Item -Force $tmpKey, $tmpCrt -ErrorAction SilentlyContinue
  Remove-Item Env:\GUNGLOVE_KS_PASS -ErrorAction SilentlyContinue
}

if (-not $SkipGitHubSecrets) {
  $gh = Get-Command gh -ErrorAction SilentlyContinue
  if (-not $gh) {
    Write-Warning "GitHub CLI (gh) not found. Upload the 4 secrets manually in GitHub repo settings."
  } else {
    Write-Host "`nUploading 4 signing secrets to GitHub repo '$Repo'..." -ForegroundColor Cyan
    $b64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes($OutputPath))
    $b64 | gh secret set ANDROID_RELEASE_KEYSTORE_BASE64 -R $Repo
    $plainPass1 | gh secret set ANDROID_RELEASE_STORE_PASSWORD -R $Repo
    $Alias | gh secret set ANDROID_RELEASE_KEY_ALIAS -R $Repo
    $plainPass1 | gh secret set ANDROID_RELEASE_KEY_PASSWORD -R $Repo
    Write-Host "GitHub Release Secrets updated!" -ForegroundColor Green
  }
}

Write-Host "`nIMPORTANT BACKUP REMINDER:" -ForegroundColor Yellow
Write-Host "1. Copy '$OutputPath' to a safe encrypted backup (e.g., personal cloud vault / USB)."
Write-Host "2. Save the password + alias ('$Alias') in your password manager."
Write-Host "3. NEVER commit the keystore file into Git."
Write-Host "4. Next: GitHub Actions -> 'Build Android Release AAB (Google Play)' -> Run workflow!"
