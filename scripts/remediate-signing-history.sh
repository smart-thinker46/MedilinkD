#!/usr/bin/env bash
set -euo pipefail

# Safely audits and (only with explicit --execute --confirm-history-rewrite)
# scrubs compromised signing key blobs from Git history using git-filter-repo.

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
EXPOSED_PATHS=(
  "code_signing_cert.pem"
  "code_signing_key.pem"
  "medilink_code_signing.pfx"
)

EXECUTE=false
CONFIRMED=false
for arg in "$@"; do
  case "$arg" in
    --execute) EXECUTE=true ;;
    --confirm-history-rewrite) CONFIRMED=true ;;
  esac
done

echo "=== Compromised Signing Material History Audit ==="
cd "$REPO_DIR"
git log --all --stat -- "${EXPOSED_PATHS[@]}"

if [[ "$EXECUTE" != "true" || "$CONFIRMED" != "true" ]]; then
  echo ""
  echo "DRY RUN ONLY — no Git history was modified."
  echo "To execute coordinated history scrub in a fresh mirror clone:"
  echo "  1. Coordinate freeze window with all contributors."
  echo "  2. Re-run with: $0 --execute --confirm-history-rewrite"
  echo "  3. Force-push rewritten branches/tags and purge old GitHub release artifacts."
  exit 0
fi

if ! command -v git-filter-repo >/dev/null 2>&1; then
  echo "ERROR: git-filter-repo is not installed." >&2
  exit 1
fi

BACKUP_DIR="${TMPDIR:-/tmp}/medilink-desktop-backup-$(date +%s)"
echo "Creating safety mirror backup at $BACKUP_DIR..."
git clone --mirror "$REPO_DIR" "$BACKUP_DIR"

git filter-repo --force \
  --invert-paths \
  --path code_signing_cert.pem \
  --path code_signing_key.pem \
  --path medilink_code_signing.pfx

echo "History rewrite complete locally. Verify commits and run coordinated force-push."
