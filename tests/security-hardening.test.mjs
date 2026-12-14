import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const DESKTOP_ROOT = path.resolve(import.meta.dirname, "..");

function createMockWebStorage() {
  const map = new Map();
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
    removeItem(key) {
      map.delete(key);
    },
    dump() {
      return Object.fromEntries(map.entries());
    },
  };
}

function parseCspDirectives(csp) {
  const directives = new Map();
  for (const part of String(csp || "").split(";")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const [name, ...values] = trimmed.split(/\s+/);
    directives.set(name.toLowerCase(), values);
  }
  return directives;
}

test("tauri.conf.json enforces a strict CSP without unsafe script directives or null policy", () => {
  const tauriConfig = JSON.parse(
    fs.readFileSync(path.join(DESKTOP_ROOT, "src-tauri/tauri.conf.json"), "utf8"),
  );
  const csp = tauriConfig?.app?.security?.csp;
  assert.equal(typeof csp, "string", "app.security.csp must be an explicit CSP string");
  assert.ok(csp.length > 20, "CSP must not be empty");

  const directives = parseCspDirectives(csp);
  assert.deepEqual(directives.get("default-src"), ["'self'"]);
  assert.deepEqual(directives.get("object-src"), ["'none'"]);
  assert.deepEqual(directives.get("frame-ancestors"), ["'none'"]);
  assert.deepEqual(directives.get("base-uri"), ["'self'"]);
  assert.deepEqual(directives.get("form-action"), ["'self'"]);

  const scriptSrc = directives.get("script-src") || [];
  assert.ok(scriptSrc.includes("'self'"), "script-src must include 'self'");
  assert.equal(scriptSrc.includes("'unsafe-inline'"), false, "script-src must disallow 'unsafe-inline'");
  assert.equal(scriptSrc.includes("'unsafe-eval'"), false, "script-src must disallow 'unsafe-eval'");
  assert.equal(scriptSrc.includes("*"), false, "script-src must disallow '*'");

  const connectSrc = directives.get("connect-src") || [];
  assert.ok(connectSrc.includes("'self'"));
  assert.ok(connectSrc.includes("ipc:"));
  assert.ok(connectSrc.includes("http://localhost:3000"));
  assert.ok(connectSrc.includes("https://medilinkke.onrender.com"));
  assert.equal(connectSrc.includes("*"), false, "connect-src must not contain '*'");
});

test("Desktop source never stores JWT access or refresh tokens in localStorage or sessionStorage", () => {
  const apiClientSrc = fs.readFileSync(
    path.join(DESKTOP_ROOT, "src/lib/apiClient.ts"),
    "utf8",
  );
  const utilsSrc = fs.readFileSync(
    path.join(DESKTOP_ROOT, "src/lib/utils.ts"),
    "utf8",
  );
  const syncEngineSrc = fs.readFileSync(
    path.join(DESKTOP_ROOT, "src/lib/syncEngine.ts"),
    "utf8",
  );

  assert.equal(
    /localStorage\.(setItem|getItem)\s*\(\s*(ACCESS_TOKEN_STORAGE_KEY|REFRESH_TOKEN_STORAGE_KEY|"hmis_access_token"|"hmis_refresh_token")/.test(
      apiClientSrc,
    ),
    false,
    "apiClient.ts must not read or write JWT tokens in localStorage",
  );
  assert.equal(
    /sessionStorage\.(setItem|getItem)\s*\(\s*(ACCESS_TOKEN_STORAGE_KEY|REFRESH_TOKEN_STORAGE_KEY|"hmis_access_token"|"hmis_refresh_token")/.test(
      apiClientSrc,
    ),
    false,
    "apiClient.ts must not read or write JWT tokens in sessionStorage",
  );
  assert.equal(
    /(localStorage|sessionStorage)\.getItem\s*\(\s*"hmis_access_token"/.test(utilsSrc),
    false,
    "utils.ts must not read hmis_access_token from web storage",
  );
  assert.match(syncEngineSrc, /authorization/i);
  assert.match(syncEngineSrc, /cookie/i);
});

test("secureTokenStore keeps access tokens memory-only, migrates legacy tokens, and uses native vault", async () => {
  const localStorage = createMockWebStorage();
  const sessionStorage = createMockWebStorage();
  localStorage.setItem("hmis_access_token", "legacy.access.token");
  localStorage.setItem("hmis_refresh_token", "legacy.refresh.token");
  sessionStorage.setItem("hmis_access_token", "legacy.session.access");

  globalThis.window = { localStorage, sessionStorage };

  const store = await import("../src/lib/secureTokenStore.ts");

  let vaultValue = null;
  let saveCalls = 0;
  let clearCalls = 0;

  store.setSecureTokenStorageAdapterForTesting({
    isAvailable: () => true,
    async saveRefreshToken(token) {
      saveCalls += 1;
      vaultValue = token;
    },
    async loadRefreshToken() {
      return vaultValue;
    },
    async clearRefreshToken() {
      clearCalls += 1;
      vaultValue = null;
    },
  });

  await store.initializeSecureTokenSession();

  assert.equal(saveCalls, 1, "Legacy refresh token must be migrated to native vault");
  assert.equal(vaultValue, "legacy.refresh.token");
  assert.equal(store.getInMemoryRefreshToken(), "legacy.refresh.token");
  assert.equal(store.getInMemoryAccessToken(), null, "Legacy access token must not remain");
  assert.deepEqual(localStorage.dump(), {}, "Legacy localStorage tokens must be purged");
  assert.deepEqual(sessionStorage.dump(), {}, "Legacy sessionStorage tokens must be purged");

  await store.persistSecureTokens({
    accessToken: "fresh.access.jwt",
    refreshToken: "fresh.refresh.jwt",
  });

  assert.equal(store.getInMemoryAccessToken(), "fresh.access.jwt");
  assert.equal(store.getInMemoryRefreshToken(), "fresh.refresh.jwt");
  assert.equal(vaultValue, "fresh.refresh.jwt");
  assert.deepEqual(localStorage.dump(), {}, "persistSecureTokens must never write to localStorage");
  assert.deepEqual(sessionStorage.dump(), {}, "persistSecureTokens must never write to sessionStorage");

  await store.clearSecureTokens();
  assert.equal(clearCalls, 1);
  assert.equal(vaultValue, null);
  assert.equal(store.getInMemoryAccessToken(), null);
  assert.equal(store.getInMemoryRefreshToken(), null);
});

test("secureTokenStore fails safely when native secure storage is unavailable without downgrading to web storage", async () => {
  const localStorage = createMockWebStorage();
  const sessionStorage = createMockWebStorage();
  globalThis.window = { localStorage, sessionStorage };

  const store = await import("../src/lib/secureTokenStore.ts");

  store.setSecureTokenStorageAdapterForTesting({
    isAvailable: () => true,
    async saveRefreshToken() {
      throw new Error("OS vault locked");
    },
    async loadRefreshToken() {
      throw new Error("OS vault locked");
    },
    async clearRefreshToken() {},
  });

  await assert.rejects(
    store.persistSecureTokens({
      accessToken: "mem.only.access",
      refreshToken: "should.not.fallback.refresh",
    }),
    /OS vault locked/,
  );

  assert.deepEqual(localStorage.dump(), {}, "Failed vault save must never downgrade to localStorage");
  assert.deepEqual(sessionStorage.dump(), {}, "Failed vault save must never downgrade to sessionStorage");

  await store.clearSecureTokens();
  store.setSecureTokenStorageAdapterForTesting(null);
  delete globalThis.window;
});

test("Desktop MODULE_CATALOG canonical IDs stay aligned with Backend RBAC catalog", () => {
  const desktopCatalog = fs.readFileSync(
    path.join(DESKTOP_ROOT, "src/lib/moduleCatalog.ts"),
    "utf8",
  );
  const backendCatalogPath = path.resolve(
    DESKTOP_ROOT,
    "../Medilink-Backend/src/security/rbac.catalog.ts",
  );
  const backendCatalog = fs.readFileSync(backendCatalogPath, "utf8");

  for (const [id, backendKey] of [
    [62, "GOVERNANCE: 62"],
    [63, "OPERATIONS: 63"],
    [64, "MIGRATION: 64"],
    [65, "FULL_SYSTEM_SETUP: 65"],
    [66, "PAYROLL: 66"],
    [71, "CALL_CENTER: 71"],
  ]) {
    assert.ok(desktopCatalog.includes(`id: ${id},`), `Desktop MODULE_CATALOG missing id ${id}`);
    assert.ok(backendCatalog.includes(backendKey), `Backend RBAC catalog missing ${backendKey}`);
  }
});

test("syncEngine offline mutation queue and apiClient token lifecycle never leak credentials to web storage", async () => {
  const esbuild = (await import("esbuild")).default;
  const os = await import("node:os");
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "medilink-sec-bundle-"));
  try {
    const syncOut = path.join(tmpDir, "syncEngine.mjs");
    const apiOut = path.join(tmpDir, "apiClient.mjs");
    await esbuild.build({
      entryPoints: [path.join(DESKTOP_ROOT, "src/lib/syncEngine.ts")],
      bundle: true,
      format: "esm",
      platform: "browser",
      outfile: syncOut,
    });
    await esbuild.build({
      entryPoints: [path.join(DESKTOP_ROOT, "src/lib/apiClient.ts")],
      bundle: true,
      format: "esm",
      platform: "browser",
      external: ["@tauri-apps/*"],
      outfile: apiOut,
    });

    const localStorage = createMockWebStorage();
    const sessionStorage = createMockWebStorage();
    globalThis.window = {
      localStorage,
      sessionStorage,
      dispatchEvent: () => true,
      addEventListener: () => {},
    };
    globalThis.localStorage = localStorage;
    globalThis.sessionStorage = sessionStorage;
    globalThis.CustomEvent = class CustomEvent {
      constructor(type, init) {
        this.type = type;
        this.detail = init?.detail;
      }
    };
    if (!globalThis.navigator) {
      Object.defineProperty(globalThis, "navigator", { value: { onLine: false }, configurable: true });
    }

    const { syncEngine } = await import(syncOut);
    const queued = syncEngine.enqueueMutation("/patients", "POST", JSON.stringify({ name: "Test" }), {
      "Content-Type": "application/json",
      Authorization: "Bearer super.secret.jwt",
      Cookie: "hmis_refresh=secret",
      "X-CSRF-Token": "csrf-secret",
    });

    assert.equal(queued.headers["Content-Type"], "application/json");
    assert.equal(queued.headers.Authorization, undefined);
    assert.equal(queued.headers.Cookie, undefined);
    assert.equal(queued.headers["X-CSRF-Token"], undefined);

    const rawStored = localStorage.getItem("hmis_offline_mutation_queue") || "";
    assert.equal(rawStored.includes("super.secret.jwt"), false);
    assert.equal(rawStored.includes("hmis_refresh=secret"), false);
    assert.equal(rawStored.includes("csrf-secret"), false);

    const apiClient = await import(apiOut);
    apiClient.setTokens({ accessToken: "runtime.access.jwt", refreshToken: "runtime.refresh.jwt" });
    assert.equal(apiClient.getAccessToken(), "runtime.access.jwt");
    assert.equal(apiClient.getRefreshToken(), "runtime.refresh.jwt");
    assert.equal(localStorage.getItem("hmis_access_token"), null);
    assert.equal(localStorage.getItem("hmis_refresh_token"), null);
    assert.equal(sessionStorage.getItem("hmis_access_token"), null);
    assert.equal(sessionStorage.getItem("hmis_refresh_token"), null);

    apiClient.clearTokens();
    assert.equal(apiClient.getAccessToken(), null);
    assert.equal(apiClient.getRefreshToken(), null);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
    delete globalThis.window;
  }
});
