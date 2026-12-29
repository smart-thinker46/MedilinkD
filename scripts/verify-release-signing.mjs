#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const COMPROMISED_WINDOWS_CERT_SHA256 =
  "8F36580062FB51FEEE82405326B78276AB5088877AC70CF6DAFF5EECBCF23802";
const COMPROMISED_UPDATER_KEY_ID = "61517F9404BBA71E";

function parseArgs(argv) {
  const flags = new Set(argv.slice(2));
  return {
    allowBridgeKey:
      flags.has("--allow-bridge-key") ||
      String(process.env.ALLOW_BRIDGE_UPDATER_KEY || "").toLowerCase() === "true",
    requireSecrets:
      flags.has("--require-secrets") ||
      Boolean(process.env.CI) ||
      Boolean(process.env.GITHUB_ACTIONS),
    projectDir: process.env.PROJECT_PATH
      ? path.resolve(process.env.PROJECT_PATH)
      : path.resolve(import.meta.dirname, ".."),
  };
}

export function extractMinisignKeyId(decodedText) {
  const lines = String(decodedText || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return null;
  const commentMatch = lines[0].match(/key:\s*([0-9A-Fa-f]{16})/i);
  if (commentMatch) return commentMatch[1].toUpperCase();
  const payload = Buffer.from(lines[1], "base64");
  // Minisign public key: 2-byte alg ('Ed') + 8-byte little-endian key id + 32-byte key
  // Minisign private key: 2-byte alg ('Ed') + 2-byte kdf + 2-byte cksum + 32 salt + 8 ops + 8 mem + encrypted/raw keyid at offset 40..48 or header
  if (payload.length >= 10 && payload.subarray(0, 2).toString("utf8") === "Ed") {
    const rev = Buffer.from(payload.subarray(2, 10)).reverse();
    return rev.toString("hex").toUpperCase();
  }
  return null;
}

export function extractPrivateMinisignCommentKeyId(rawKeyInput) {
  const raw = String(rawKeyInput || "").trim();
  if (!raw) return null;
  const decoded = raw.includes("untrusted comment:")
    ? raw
    : Buffer.from(raw.replace(/\s+/g, ""), "base64").toString("utf8");
  const lines = decoded
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    throw new Error("Invalid TAURI_SIGNING_PRIVATE_KEY format (missing key body).");
  }
  const commentMatch = lines[0].match(/(?:encrypted key|minisign secret key|public key)?[:\s]+([0-9A-Fa-f]{16})/i);
  const payload = Buffer.from(lines[1], "base64");
  if (payload.length < 64) {
    throw new Error("Invalid TAURI_SIGNING_PRIVATE_KEY binary payload length.");
  }
  return commentMatch ? commentMatch[1].toUpperCase() : "PARSED_VALID_NO_COMMENT_ID";
}

export function verifySigningConfiguration(opts = {}) {
  const projectDir = opts.projectDir || path.resolve(import.meta.dirname, "..");
  const allowBridgeKey = Boolean(opts.allowBridgeKey);
  const requireSecrets = Boolean(opts.requireSecrets);

  const confPath = path.join(projectDir, "src-tauri/tauri.conf.json");
  const conf = JSON.parse(fs.readFileSync(confPath, "utf8"));

  const csp = conf?.app?.security?.csp;
  if (!csp || typeof csp !== "string") {
    throw new Error("Strict CSP must be configured in src-tauri/tauri.conf.json.");
  }

  const pubB64 = String(conf?.plugins?.updater?.pubkey || "").trim();
  if (!pubB64) {
    throw new Error("plugins.updater.pubkey is missing in src-tauri/tauri.conf.json.");
  }
  const pubDecoded = Buffer.from(pubB64, "base64").toString("utf8");
  const pubKeyId = extractMinisignKeyId(pubDecoded);
  if (!pubKeyId) {
    throw new Error("Unable to parse minisign Key ID from plugins.updater.pubkey.");
  }
  if (pubKeyId === COMPROMISED_UPDATER_KEY_ID && !allowBridgeKey) {
    throw new Error(
      `tauri.conf.json still pins compromised updater key ${COMPROMISED_UPDATER_KEY_ID}. Pass --allow-bridge-key only when shipping the signed bridge update.`,
    );
  }

  const signingPriv = String(opts.tauriPrivateKey ?? process.env.TAURI_SIGNING_PRIVATE_KEY ?? "").trim();
  const signingPass = String(
    opts.tauriPrivateKeyPassword ?? process.env.TAURI_SIGNING_PRIVATE_KEY_PASSWORD ?? "",
  ).trim();
  if (requireSecrets && (!signingPriv || !signingPass)) {
    throw new Error("TAURI_SIGNING_PRIVATE_KEY and TAURI_SIGNING_PRIVATE_KEY_PASSWORD are required.");
  }
  if (signingPriv) {
    const privKeyId = extractPrivateMinisignCommentKeyId(signingPriv);
    if (privKeyId && privKeyId !== "PARSED_VALID_NO_COMMENT_ID" && privKeyId !== pubKeyId) {
      throw new Error(
        `TAURI_SIGNING_PRIVATE_KEY (${privKeyId}) does not match tauri.conf.json plugins.updater.pubkey (${pubKeyId}).`,
      );
    }
  }

  const winPfxB64 = String(
    opts.windowsPfxBase64 ?? process.env.WINDOWS_CERTIFICATE_BASE64 ?? "",
  ).trim();
  const winPfxPass = String(
    opts.windowsPfxPassword ?? process.env.WINDOWS_CERTIFICATE_PASSWORD ?? "",
  ).trim();
  const platform = String(opts.platform ?? process.env.MATRIX_PLATFORM ?? "").trim();
  if (winPfxB64 && !winPfxPass) {
    throw new Error("WINDOWS_CERTIFICATE_PASSWORD is required when WINDOWS_CERTIFICATE_BASE64 is configured.");
  }
  let windowsAuthenticode = false;
  if (winPfxB64 && winPfxPass) {
    const tmpPfx = path.join(os.tmpdir(), `medilink-verify-${process.pid}-${Date.now()}.pfx`);
    try {
      fs.writeFileSync(tmpPfx, Buffer.from(winPfxB64.replace(/\s+/g, ""), "base64"));
      const certPem = execFileSync(
        "openssl",
        ["pkcs12", "-in", tmpPfx, "-passin", "env:VERIFY_PFX_PASS", "-clcerts", "-nokeys"],
        { env: { ...process.env, VERIFY_PFX_PASS: winPfxPass }, encoding: "utf8" },
      );
      const x509 = new crypto.X509Certificate(certPem);
      const fp = x509.fingerprint256.replace(/:/g, "").toUpperCase();
      if (fp === COMPROMISED_WINDOWS_CERT_SHA256) {
        throw new Error("WINDOWS_CERTIFICATE_BASE64 uses the revoked/compromised signing certificate.");
      }
      if (new Date(x509.validTo).getTime() < Date.now()) {
        throw new Error(`WINDOWS_CERTIFICATE_BASE64 expired on ${x509.validTo}.`);
      }
      windowsAuthenticode = true;
    } finally {
      if (fs.existsSync(tmpPfx)) fs.unlinkSync(tmpPfx);
    }
  }

  return {
    ok: true,
    updaterPubKeyId: pubKeyId,
    bridgeMode: allowBridgeKey,
    windowsAuthenticode,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const opts = parseArgs(process.argv);
    const result = verifySigningConfiguration(opts);
    console.log(JSON.stringify(result));
  } catch (err) {
    console.error(`SIGNING VERIFICATION FAILED: ${err?.message || err}`);
    process.exit(1);
  }
}
