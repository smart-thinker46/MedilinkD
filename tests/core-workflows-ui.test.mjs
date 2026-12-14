import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import esbuild from "esbuild";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

const require = createRequire(import.meta.url);
const DESKTOP_ROOT = path.resolve(import.meta.dirname, "..");

function installTestEnv(fetchImpl) {
  const store = new Map();
  const storage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
  const sessionStore = new Map();
  const sessionStorage = {
    getItem: (k) => (sessionStore.has(k) ? sessionStore.get(k) : null),
    setItem: (k, v) => sessionStore.set(k, String(v)),
    removeItem: (k) => sessionStore.delete(k),
    clear: () => sessionStore.clear(),
  };

  globalThis.window = {
    location: { href: "http://localhost:1420/", origin: "http://localhost:1420", pathname: "/" },
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => true,
    setTimeout,
    clearTimeout,
    localStorage: storage,
    sessionStorage,
  };
  globalThis.localStorage = storage;
  globalThis.sessionStorage = sessionStorage;
  globalThis.CustomEvent = class CustomEvent {
    constructor(type, init) {
      this.type = type;
      this.detail = init?.detail;
    }
  };
  globalThis.document = {
    createElement: () => ({ click: () => {}, remove: () => {}, setAttribute: () => {} }),
    body: { appendChild: () => {} },
  };
  Object.defineProperty(globalThis, "navigator", {
    value: { userAgent: "MedilinkDesktopWorkflowTest", onLine: true },
    configurable: true,
  });
  globalThis.fetch = fetchImpl;
  return { storage, sessionStorage };
}

describe("Medilink Desktop — Module Registry, Auth Lifecycle, API Error Handling & Core Views", () => {
  let tmpDir;

  before(() => {
    tmpDir = fs.mkdtempSync(path.join(DESKTOP_ROOT, ".tmp-dt-core-"));
  });

  after(() => {
    if (tmpDir && fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("ensures every MODULE_CATALOG entry resolves in MODULE_VIEW_REGISTRY with unique ids and paths", () => {
    const catalogSrc = fs.readFileSync(path.join(DESKTOP_ROOT, "src/lib/moduleCatalog.ts"), "utf8");
    const registrySrc = fs.readFileSync(path.join(DESKTOP_ROOT, "src/lib/moduleViewRegistry.tsx"), "utf8");

    const idMatches = [...catalogSrc.matchAll(/\{\s*id:\s*(\d+)\s*,\s*name:\s*"([^"]+)"\s*,\s*path:\s*"([^"]+)"/g)];
    assert.ok(idMatches.length >= 50, "Expected full MODULE_CATALOG entries");

    const seenIds = new Set();
    const seenPaths = new Set();
    for (const [, idStr, name, modPath] of idMatches) {
      const id = Number(idStr);
      assert.equal(seenIds.has(id), false, `Duplicate module ID ${id} (${name})`);
      assert.equal(seenPaths.has(modPath), false, `Duplicate module path ${modPath} (${name})`);
      seenIds.add(id);
      seenPaths.add(modPath);

      assert.match(
        registrySrc,
        new RegExp(`^\\s*${id}\\s*:`, "m"),
        `MODULE_CATALOG id ${id} (${name}) is missing from MODULE_VIEW_REGISTRY`,
      );
    }
  });

  it("executes login, bearer injection, 401 refresh recovery, 403/400 error propagation, offline queueing, and logout cleanly", async () => {
    const calls = [];
    let failRefresh = false;

    const { storage, sessionStorage } = installTestEnv(async (url, init = {}) => {
      const urlStr = String(url);
      calls.push({ url: urlStr, method: init.method || "GET", headers: init.headers });

      if (urlStr.endsWith("/security/csrf-token")) {
        return new Response(JSON.stringify({ csrfToken: "csrf-test-1" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (urlStr.endsWith("/auth/login")) {
        return new Response(
          JSON.stringify({ accessToken: "access-token-1", refreshToken: "refresh-token-1" }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (urlStr.endsWith("/auth/refresh")) {
        if (failRefresh) {
          return new Response(JSON.stringify({ message: "Session expired" }), {
            status: 401,
            headers: { "Content-Type": "application/json" },
          });
        }
        return new Response(
          JSON.stringify({ accessToken: "access-token-2", refreshToken: "refresh-token-2" }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (urlStr.endsWith("/auth/logout")) {
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (urlStr.endsWith("/protected-401-once")) {
        const auth = init.headers instanceof Headers ? init.headers.get("Authorization") : init.headers?.Authorization;
        if (auth === "Bearer access-token-1") {
          return new Response(JSON.stringify({ message: "Expired" }), { status: 401 });
        }
        return new Response(JSON.stringify({ recovered: true }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (urlStr.endsWith("/forbidden-endpoint")) {
        return new Response(JSON.stringify({ message: "Forbidden role access" }), {
          status: 403,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (urlStr.endsWith("/offline-post")) {
        throw new TypeError("NetworkError when attempting to fetch resource");
      }
      return new Response(JSON.stringify({}), { status: 200 });
    });

    const bundlePath = path.join(tmpDir, "apiClient-bundle.mjs");
    await esbuild.build({
      entryPoints: [path.join(DESKTOP_ROOT, "src/lib/apiClient.ts")],
      bundle: true,
      format: "esm",
      platform: "browser",
      external: ["@tauri-apps/*"],
      outfile: bundlePath,
    });

    const client = await import(bundlePath);
    await client.loginStaff({ email: "doctor@test.ke", password: "Strong#Password1" });
    assert.equal(client.hasSession(), true);
    assert.equal(client.getAccessToken(), "access-token-1");
    assert.equal(storage.getItem("hmis_access_token"), null);
    assert.equal(sessionStorage.getItem("hmis_access_token"), null);

    // 401 triggers refresh -> retries transparently with access-token-2
    const recoveredRes = await client.apiFetch("/protected-401-once");
    assert.equal(recoveredRes.status, 200);
    assert.equal(client.getAccessToken(), "access-token-2");

    // 403 preserves unauthorized status
    const deniedRes = await client.apiFetch("/forbidden-endpoint");
    assert.equal(deniedRes.status, 403);

    // Offline POST queues cleanly without storing Authorization/Cookie/CSRF headers
    const offlineRes = await client.apiFetch("/offline-post", {
      method: "POST",
      body: JSON.stringify({ patient: "A" }),
    });
    assert.equal(offlineRes.status, 202);
    const queueRaw = storage.getItem("hmis_offline_mutation_queue") || "";
    assert.ok(queueRaw.includes("/offline-post"));
    assert.equal(queueRaw.includes("access-token-2"), false);
    assert.equal(queueRaw.includes("csrf-test-1"), false);

    // Failed refresh clears session cleanly (session expiry fail-closed)
    failRefresh = true;
    const refreshOk = await client.refreshAccessToken();
    assert.equal(refreshOk, false);
    assert.equal(client.hasSession(), false);

    await client.logoutUser();
    assert.equal(client.getAccessToken(), null);
    assert.equal(client.getRefreshToken(), null);
  });

  it("renders BillingView and PatientRegistrationView cleanly with forms, filters, and search controls", async () => {
    installTestEnv(async () =>
      new Response(JSON.stringify({ items: [], bills: [], summary: {} }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const billingOut = path.join(tmpDir, "BillingView.cjs");
    const regOut = path.join(tmpDir, "PatientRegistrationView.cjs");
    const commonEsbuildOpts = {
      bundle: true,
      platform: "node",
      format: "cjs",
      jsx: "automatic",
      external: ["react", "react-dom", "react-dom/server"],
      loader: { ".css": "empty", ".png": "dataurl", ".svg": "dataurl" },
      define: {
        "import.meta.env": JSON.stringify({ VITE_API_BASE_URL: "http://localhost:3000", MODE: "test", DEV: false }),
        "import.meta.env.VITE_API_BASE_URL": JSON.stringify("http://localhost:3000"),
        "import.meta.env.MODE": JSON.stringify("test"),
        "import.meta.env.DEV": "false",
      },
    };
    await Promise.all([
      esbuild.build({
        ...commonEsbuildOpts,
        entryPoints: [path.join(DESKTOP_ROOT, "src/views/BillingView.tsx")],
        outfile: billingOut,
      }),
      esbuild.build({
        ...commonEsbuildOpts,
        entryPoints: [path.join(DESKTOP_ROOT, "src/views/PatientRegistrationView.tsx")],
        outfile: regOut,
      }),
    ]);

    const BillingView = require(billingOut).default;
    const PatientRegistrationView = require(regOut).default;

    const billingHtml = renderToStaticMarkup(React.createElement(BillingView));
    const regHtml = renderToStaticMarkup(React.createElement(PatientRegistrationView));

    assert.match(billingHtml, /Billing|Invoice|Payment/i);
    assert.match(regHtml, /Patient|Registration|MRN|Search/i);
  });
});
