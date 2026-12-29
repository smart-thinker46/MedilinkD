# -------------------------------------------------
# sign-windows.ps1 – Hardened Authenticode signing for Tauri binaries
# -------------------------------------------------
param(
    [Parameter(Mandatory=$true)][string]$binaryPath
)

$ErrorActionPreference = "Stop"

# Fail closed if signing secret or passphrase is missing
$certBase64 = [string]$env:WINDOWS_CERTIFICATE_BASE64
if ([string]::IsNullOrWhiteSpace($certBase64)) {
    Write-Error "WINDOWS_CERTIFICATE_BASE64 is required for Windows release signing."
    exit 1
}

$password = [string]$env:WINDOWS_CERTIFICATE_PASSWORD
if ([string]::IsNullOrWhiteSpace($password)) {
    Write-Error "WINDOWS_CERTIFICATE_PASSWORD is required; passwordless signing certificates are rejected."
    exit 1
}

if (-not (Test-Path -LiteralPath $binaryPath)) {
    Write-Error "Target binary not found: $binaryPath"
    exit 1
}

$pfxPath = Join-Path $env:TEMP ("medilink_cert_" + [guid]::NewGuid().ToString("N") + ".pfx")
$compromisedThumbprint = "8F36580062FB51FEEE82405326B78276AB5088877AC70CF6DAFF5EECBCF23802"

try {
    [IO.File]::WriteAllBytes($pfxPath, [Convert]::FromBase64String($certBase64.Trim()))

    # Verify the PFX opens and is not the compromised repository test certificate
    $cert = New-Object System.Security.Cryptography.X509Certificates.X509Certificate2(
        $pfxPath,
        $password,
        [System.Security.Cryptography.X509Certificates.X509KeyStorageFlags]::EphemeralKeySet
    )
    $sha256 = $cert.GetCertHashString([System.Security.Cryptography.HashAlgorithmName]::SHA256).ToUpperInvariant()
    if ($sha256 -eq $compromisedThumbprint) {
        Write-Error "Refusing to sign with compromised repository test certificate ($compromisedThumbprint)."
        exit 1
    }
    if ($cert.NotAfter -lt (Get-Date)) {
        Write-Error "Signing certificate has expired ($($cert.NotAfter))."
        exit 1
    }
    if ($cert.Subject -eq $cert.Issuer) {
        Write-Error "Signing certificate is self-signed ($($cert.Subject)). signtool /pa requires a CA-issued Authenticode certificate."
        exit 1
    }

    $timestampSrv = "http://timestamp.digicert.com"
    & "signtool.exe" sign `
        /fd SHA256 `
        /f $pfxPath `
        /p $password `
        /tr $timestampSrv `
        /td SHA256 `
        "$binaryPath"
    if ($LASTEXITCODE -ne 0) {
        Write-Error "signtool.exe sign failed with exit code $LASTEXITCODE"
        exit $LASTEXITCODE
    }

    & "signtool.exe" verify /pa "$binaryPath"
    if ($LASTEXITCODE -ne 0) {
        Write-Error "signtool.exe verify failed with exit code $LASTEXITCODE"
        exit $LASTEXITCODE
    }
}
finally {
    if (Test-Path -LiteralPath $pfxPath) {
        Remove-Item -LiteralPath $pfxPath -Force -ErrorAction SilentlyContinue
    }
}
