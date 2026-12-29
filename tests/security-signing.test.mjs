import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";

const DESKTOP_ROOT = path.resolve(import.meta.dirname, "..");
const VAULT_DIR =
  "/home/almalick/.gemini/antigravity/brain/0c4bc047-db44-4048-8a02-69d3f01c24db/scratch/medilink-signing-vault";

test("Desktop repository contains no tracked or untracked signing keys/certs", () => {
  const tracked = execFileSync("git", ["ls-files"], { cwd: DESKTOP_ROOT, encoding: "utf8" })
    .split(/\r?\n/)
    .filter(Boolean);
  const badTracked = tracked.filter((f) => /\.(pem|key|pfx|p12)$/i.test(f));
  assert.deepEqual(badTracked, [], `Found tracked signing artifacts: ${badTracked.join(", ")}`);

  for (const removedFile of [
    "code_signing_cert.pem",
    "code_signing_key.pem",
    "medilink_code_signing.pfx",
  ]) {
    assert.equal(
      fs.existsSync(path.join(DESKTOP_ROOT, removedFile)),
      false,
      `${removedFile} must be removed from Desktop root`,
    );
  }

  const gitignore = fs.readFileSync(path.join(DESKTOP_ROOT, ".gitignore"), "utf8");
  for (const pattern of ["*.pem", "*.key", "*.pfx", "*.p12"]) {
    assert.match(gitignore, new RegExp(pattern.replace("*", "\\*")));
  }
});

test("Windows signing script and release workflow enforce fail-closed signing gates", () => {
  const signPs1 = fs.readFileSync(
    path.join(DESKTOP_ROOT, "src-tauri/scripts/sign-windows.ps1"),
    "utf8",
  );
  assert.match(signPs1, /WINDOWS_CERTIFICATE_BASE64/);
  assert.match(signPs1, /WINDOWS_CERTIFICATE_PASSWORD/);
  assert.match(signPs1, /8F36580062FB51FEEE82405326B78276AB5088877AC70CF6DAFF5EECBCF23802/);
  assert.match(signPs1, /\$LASTEXITCODE -ne 0/);
  assert.match(signPs1, /finally\s*\{/);

  const releaseYml = fs.readFileSync(
    path.join(DESKTOP_ROOT, ".github/workflows/release.yml"),
    "utf8",
  );
  assert.match(releaseYml, /Security & signing gate/);
  assert.match(releaseYml, /TAURI_SIGNING_PRIVATE_KEY_PASSWORD/);
  assert.match(releaseYml, /verify-release-signing\.mjs/);
  assert.ok(fs.existsSync(path.join(DESKTOP_ROOT, "scripts/rotate-signing-secrets.sh")));
  assert.ok(fs.existsSync(path.join(DESKTOP_ROOT, "scripts/remediate-signing-history.sh")));
  assert.ok(fs.existsSync(path.join(DESKTOP_ROOT, "docs/SECURITY_KEY_ROTATION_RUNBOOK.md")));
});

test("verify-release-signing rejects compromised updater key by default, permits explicit bridge flag, and validates rotated config", async () => {
  const { verifySigningConfiguration } = await import("../scripts/verify-release-signing.mjs");

  // 1. Live tauri.conf.json must no longer pin compromised key 61517F9404BBA71E
  const liveOk = verifySigningConfiguration({ projectDir: DESKTOP_ROOT, requireSecrets: false });
  assert.equal(liveOk.ok, true);
  assert.notEqual(liveOk.updaterPubKeyId, "61517F9404BBA71E");
  assert.equal(liveOk.bridgeMode, false);

  // 2. Simulated legacy config pinning 61517F9404BBA71E must fail strict mode and allow explicit bridge mode
  const legacyTmp = fs.mkdtempSync(path.join(os.tmpdir(), "medilink-legacy-check-"));
  try {
    fs.mkdirSync(path.join(legacyTmp, "src-tauri"), { recursive: true });
    const legacyConf = JSON.parse(
      fs.readFileSync(path.join(DESKTOP_ROOT, "src-tauri/tauri.conf.json"), "utf8"),
    );
    legacyConf.plugins.updater.pubkey =
      "dW50cnVzdGVkIGNvbW1lbnQ6IG1pbmlzaWduIHB1YmxpYyBrZXk6IDYxNTE3Rjk0MDRCQkE3MUUKUldRZXA3c0VsSDlSWVlGWXJ4VkQxWDBrR0Z4SHJnNHpYZ3hNOXdWTVdIMG1mUFNxZTZFeWdQUkMK";
    fs.writeFileSync(path.join(legacyTmp, "src-tauri/tauri.conf.json"), JSON.stringify(legacyConf));

    assert.throws(
      () => verifySigningConfiguration({ projectDir: legacyTmp, requireSecrets: false }),
      /61517F9404BBA71E/,
    );

    const bridgeOk = verifySigningConfiguration({
      projectDir: legacyTmp,
      allowBridgeKey: true,
      requireSecrets: false,
    });
    assert.equal(bridgeOk.ok, true);
    assert.equal(bridgeOk.bridgeMode, true);
  } finally {
    fs.rmSync(legacyTmp, { recursive: true, force: true });
  }

  // 3. Simulated rotated release config using replacement vault keypair & PFX succeeds without bridge flag
  const privVault = path.join(VAULT_DIR, "tauri-updater.key");
  const pubVault = path.join(VAULT_DIR, "tauri-updater.key.pub");
  const passVault = path.join(VAULT_DIR, "tauri-updater.pass");
  const pfxVault = path.join(VAULT_DIR, "windows-codesign.pfx");
  const pfxPassVault = path.join(VAULT_DIR, "windows-codesign.pass");
  if (fs.existsSync(privVault) && fs.existsSync(pubVault) && fs.existsSync(pfxVault)) {
    const tmpProject = fs.mkdtempSync(path.join(os.tmpdir(), "medilink-rotated-check-"));
    try {
      fs.mkdirSync(path.join(tmpProject, "src-tauri"), { recursive: true });
      const origConf = JSON.parse(
        fs.readFileSync(path.join(DESKTOP_ROOT, "src-tauri/tauri.conf.json"), "utf8"),
      );
      const pubRaw = fs.readFileSync(pubVault, "utf8").trim();
      origConf.plugins.updater.pubkey = pubRaw.startsWith("untrusted comment:")
        ? Buffer.from(pubRaw, "utf8").toString("base64")
        : pubRaw;
      fs.writeFileSync(path.join(tmpProject, "src-tauri/tauri.conf.json"), JSON.stringify(origConf));

      const rawPriv = fs.readFileSync(privVault, "utf8").trim();
      const rotated = verifySigningConfiguration({
        projectDir: tmpProject,
        requireSecrets: true,
        platform: "windows-latest",
        tauriPrivateKey: rawPriv.startsWith("untrusted comment:")
          ? Buffer.from(rawPriv, "utf8").toString("base64")
          : rawPriv,
        tauriPrivateKeyPassword: fs.readFileSync(passVault, "utf8").trim(),
        windowsPfxBase64: fs.readFileSync(pfxVault).toString("base64"),
        windowsPfxPassword: fs.readFileSync(pfxPassVault, "utf8").trim(),
      });
      assert.equal(rotated.ok, true);
      assert.equal(rotated.updaterPubKeyId, "60FB3DE69A2A2706");

      // Mismatched private key ID fails closed
      assert.throws(
        () =>
          verifySigningConfiguration({
            projectDir: tmpProject,
            requireSecrets: true,
            tauriPrivateKey: Buffer.from("untrusted comment: encrypted key 1111222233334444\n" + "A".repeat(120)).toString("base64"),
            tauriPrivateKeyPassword: "pass",
          }),
        /does not match/,
      );
    } finally {
      fs.rmSync(tmpProject, { recursive: true, force: true });
    }
  }
});

test("Tauri updater configuration pins valid minisign pubkey and replacement vault verifies cryptographically", () => {
  const tauriConf = JSON.parse(
    fs.readFileSync(path.join(DESKTOP_ROOT, "src-tauri/tauri.conf.json"), "utf8"),
  );
  const pubB64 = String(tauriConf?.plugins?.updater?.pubkey || "");
  assert.ok(pubB64.length > 20, "Updater pubkey must be configured");
  const decoded = Buffer.from(pubB64, "base64").toString("utf8");
  assert.match(decoded, /minisign public key:/i);

  // If external replacement vault is present in this dev audit host, verify real RSA signature + tamper rejection
  const certPath = path.join(VAULT_DIR, "windows-codesign-cert.pem");
  const keyPath = path.join(VAULT_DIR, "windows-codesign-key.pem");
  if (fs.existsSync(certPath) && fs.existsSync(keyPath)) {
    const certPem = fs.readFileSync(certPath, "utf8");
    const keyPem = fs.readFileSync(keyPath, "utf8");
    const sampleArtifact = Buffer.from("medilink-hmis-installer-v1.0.2-binary-payload");

    const signer = crypto.createSign("SHA256");
    signer.update(sampleArtifact);
    signer.end();
    const signature = signer.sign(keyPem);

    const verifierOk = crypto.createVerify("SHA256");
    verifierOk.update(sampleArtifact);
    verifierOk.end();
    assert.equal(verifierOk.verify(certPem, signature), true, "Valid signature must verify");

    const tamperedArtifact = Buffer.from("medilink-hmis-installer-v1.0.2-TAMPERED");
    const verifierTampered = crypto.createVerify("SHA256");
    verifierTampered.update(tamperedArtifact);
    verifierTampered.end();
    assert.equal(verifierTampered.verify(certPem, signature), false, "Tampered payload must fail");

    const { privateKey: wrongKey, publicKey: wrongPub } = crypto.generateKeyPairSync("rsa", {
      modulusLength: 2048,
    });
    const wrongSig = crypto.sign("SHA256", sampleArtifact, wrongKey);
    const verifierWrong = crypto.createVerify("SHA256");
    verifierWrong.update(sampleArtifact);
    verifierWrong.end();
    assert.equal(verifierWrong.verify(certPem, wrongSig), false, "Wrong-key signature must fail");
    assert.ok(wrongPub);
  }
});

test("Built dist artifacts do not leak private key material", () => {
  const distDir = path.join(DESKTOP_ROOT, "dist");
  if (!fs.existsSync(distDir)) return;
  const stack = [distDir];
  while (stack.length) {
    const dir = stack.pop();
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) stack.push(full);
      else {
        assert.equal(/\.(pem|key|pfx|p12)$/i.test(ent.name), false, `Key artifact in dist: ${full}`);
      }
    }
  }
});
