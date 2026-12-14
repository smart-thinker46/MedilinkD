# Desktop Signing Key Rotation & Git History Remediation Runbook

## 1. Current State Summary

- Tracked private signing artifacts (`code_signing_cert.pem`, `code_signing_key.pem`, `medilink_code_signing.pfx`) have been removed from the working tree and Git index and blocked via `.gitignore`.
- Replacement credentials were generated externally outside all repositories:
  - Windows Authenticode RSA-4096 certificate / encrypted PFX (SHA-256 fingerprint: `6C:5B:D3:21:7C:52:B7:16:7E:CB:5E:FE:C6:EA:FC:E0:45:64:CD:E0:07:18:95:B4:87:E1:D6:F6:55:0D:C2:0F`)
  - Replacement Tauri minisign updater keypair (Key ID: `60FB3DE69A2A2706`)

## 2. Two-Stage Updater Trust Transition (No Update Breakage)

Existing `v1.0.1` Desktop clients verify updater artifacts using pinned public key `61517F9404BBA71E` in `src-tauri/tauri.conf.json`.

1. **Stage 1 — Bridge Release (`v1.0.2`):**
   - Keep `61517F9404BBA71E` in `src-tauri/tauri.conf.json` for `v1.0.2`? **NO** — `v1.0.2` must embed the **new** replacement public key `60FB3DE69A2A2706` inside `tauri.conf.json`, while being **signed** by the old updater key so `v1.0.1` clients accept `v1.0.2` and install the new trust root cleanly.
   - Trigger GitHub Actions `workflow_dispatch` with `allow_bridge_key=true` when `TAURI_SIGNING_PRIVATE_KEY` signs that single bridge artifact (or sign bridge offline + distribute new installer `v1.0.2` directly).
2. **Stage 2 — Rotated Steady State (`v1.0.3+`):**
   - Run `scripts/rotate-signing-secrets.sh <external-vault-dir>` after updating `src-tauri/tauri.conf.json` `plugins.updater.pubkey` to:
     ```
     dW50cnVzdGVkIGNvbW1lbnQ6IG1pbmlzaWduIHB1YmxpYyBrZXk6IDYwRkIzREU2OUEyQTI3MDYKUldRR0p5cWE1ajM3WUQxSGR2cnRTdTcwREhacHJzbTAvUU51emtDb3R6VzJ4MnVDcTl0V2EyL2gK
     ```
   - `scripts/verify-release-signing.mjs` will fail closed in CI (`allow_bridge_key=false`) if the old updater key or compromised Windows certificate is ever used again.

## 3. Coordinated Git History Purge

Commit `c44a7a7` (`c44a7a7b79e7e4a96fac99a1e2071a3f96d395bf`) still holds the exposed key blobs in Git history.

1. Announce a repository freeze to all contributors.
2. Run dry-run audit: `bash scripts/remediate-signing-history.sh`.
3. Execute rewrite in coordinated window: `bash scripts/remediate-signing-history.sh --execute --confirm-history-rewrite`.
4. Force-push branches & tags, delete compromised GitHub release binaries/caches, and require fresh clones.
