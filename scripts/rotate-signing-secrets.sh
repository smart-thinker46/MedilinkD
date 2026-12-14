#!/usr/bin/env bash
set -euo pipefail

# Rotates GitHub Actions release signing secrets from a local offline vault
# without ever printing secret contents or writing keys into the repository.

VAULT_DIR="${1:-}"
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

if [[ -z "$VAULT_DIR" || ! -d "$VAULT_DIR" ]]; then
  echo "Usage: $0 <path-to-external-signing-vault>" >&2
  exit 1
fi

for required in \
  "windows-codesign.pfx" \
  "windows-codesign.pass" \
  "tauri-updater.key" \
  "tauri-updater.pass" \
  "tauri-updater.key.pub"
do
  if [[ ! -f "$VAULT_DIR/$required" ]]; then
    echo "Missing required vault artifact: $VAULT_DIR/$required" >&2
    exit 1
  fi
done

if ! command -v gh >/dev/null 2>&1; then
  echo "GitHub CLI (gh) is required." >&2
  exit 1
fi

if ! gh auth status >/dev/null 2>&1; then
  echo "GitHub CLI is not authenticated. Run 'gh auth login' first." >&2
  exit 1
fi

cd "$REPO_DIR"

PFX_B64="$(base64 -w0 "$VAULT_DIR/windows-codesign.pfx")"
PFX_PASS="$(tr -d '\r\n' < "$VAULT_DIR/windows-codesign.pass")"
TAURI_RAW_KEY="$(tr -d '\r\n' < "$VAULT_DIR/tauri-updater.key")"
if [[ "$TAURI_RAW_KEY" == "untrusted comment:"* ]]; then
  TAURI_PRIV_B64="$(base64 -w0 "$VAULT_DIR/tauri-updater.key")"
else
  TAURI_PRIV_B64="$TAURI_RAW_KEY"
fi
TAURI_PASS="$(tr -d '\r\n' < "$VAULT_DIR/tauri-updater.pass")"

# Verify locally before pushing secrets
TAURI_SIGNING_PRIVATE_KEY="$TAURI_PRIV_B64" \
TAURI_SIGNING_PRIVATE_KEY_PASSWORD="$TAURI_PASS" \
WINDOWS_CERTIFICATE_BASE64="$PFX_B64" \
WINDOWS_CERTIFICATE_PASSWORD="$PFX_PASS" \
node "$REPO_DIR/scripts/verify-release-signing.mjs" --require-secrets "${ALLOW_BRIDGE_FLAG:-}"

printf '%s' "$PFX_B64" | gh secret set WINDOWS_CERTIFICATE_BASE64
printf '%s' "$PFX_PASS" | gh secret set WINDOWS_CERTIFICATE_PASSWORD
printf '%s' "$TAURI_PRIV_B64" | gh secret set TAURI_SIGNING_PRIVATE_KEY
printf '%s' "$TAURI_PASS" | gh secret set TAURI_SIGNING_PRIVATE_KEY_PASSWORD

echo "Updated GitHub Actions signing secrets cleanly from external vault."
