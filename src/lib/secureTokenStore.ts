export const ACCESS_TOKEN_STORAGE_KEY = "hmis_access_token";
export const REFRESH_TOKEN_STORAGE_KEY = "hmis_refresh_token";

export type SecureTokenPayload = {
  accessToken?: string;
  refreshToken?: string;
};

export type SecureTokenStorageAdapter = {
  isAvailable: () => boolean;
  saveRefreshToken: (refreshToken: string) => Promise<void>;
  loadRefreshToken: () => Promise<string | null>;
  clearRefreshToken: () => Promise<void>;
};

let accessTokenMemory: string | null = null;
let refreshTokenMemory: string | null = null;
let initializedPromise: Promise<void> | null = null;
let customAdapter: SecureTokenStorageAdapter | null = null;

function isTauriWebview(): boolean {
  if (typeof window === "undefined") return false;
  const win = window as unknown as Record<string, unknown>;
  return Boolean(win.__TAURI_INTERNALS__ || win.__TAURI__);
}

const tauriDefaultAdapter: SecureTokenStorageAdapter = {
  isAvailable: () => isTauriWebview(),
  async saveRefreshToken(refreshToken: string) {
    const { invoke } = await import("@tauri-apps/api/core");
    await invoke("save_secure_tokens", {
      refreshToken,
      accessToken: null,
    });
  },
  async loadRefreshToken() {
    const { invoke } = await import("@tauri-apps/api/core");
    const result = await invoke<string | null>("load_secure_tokens");
    return typeof result === "string" && result.trim() ? result.trim() : null;
  },
  async clearRefreshToken() {
    const { invoke } = await import("@tauri-apps/api/core");
    await invoke("clear_secure_tokens");
  },
};

function getAdapter(): SecureTokenStorageAdapter {
  return customAdapter || tauriDefaultAdapter;
}

export function setSecureTokenStorageAdapterForTesting(
  adapter: SecureTokenStorageAdapter | null,
) {
  customAdapter = adapter;
  initializedPromise = null;
}

export function isSecureTokenStorageAvailable(): boolean {
  try {
    return getAdapter().isAvailable();
  } catch {
    return false;
  }
}

export function purgeLegacyWebStorageTokens(): {
  hadLegacyAccessToken: boolean;
  hadLegacyRefreshToken: boolean;
} {
  let hadLegacyAccessToken = false;
  let hadLegacyRefreshToken = false;
  const win = typeof window !== "undefined" ? window : (globalThis as any).window;
  if (!win) return { hadLegacyAccessToken, hadLegacyRefreshToken };

  for (const storeName of ["sessionStorage", "localStorage"] as const) {
    try {
      const store = win[storeName];
      if (!store) continue;
      if (store.getItem(ACCESS_TOKEN_STORAGE_KEY)) hadLegacyAccessToken = true;
      if (store.getItem(REFRESH_TOKEN_STORAGE_KEY)) hadLegacyRefreshToken = true;
      store.removeItem(ACCESS_TOKEN_STORAGE_KEY);
      store.removeItem(REFRESH_TOKEN_STORAGE_KEY);
    } catch {
      // Ignore storage access restrictions
    }
  }
  return { hadLegacyAccessToken, hadLegacyRefreshToken };
}

function readLegacyRefreshTokenBeforePurge(): string | null {
  const win = typeof window !== "undefined" ? window : (globalThis as any).window;
  if (!win) return null;
  for (const storeName of ["sessionStorage", "localStorage"] as const) {
    try {
      const raw = win[storeName]?.getItem(REFRESH_TOKEN_STORAGE_KEY);
      if (typeof raw === "string" && raw.trim()) {
        return raw.trim();
      }
    } catch {
      // Ignore storage access errors
    }
  }
  return null;
}

export function getInMemoryAccessToken(): string | null {
  return accessTokenMemory;
}

export function getInMemoryRefreshToken(): string | null {
  return refreshTokenMemory;
}

export async function initializeSecureTokenSession(): Promise<void> {
  if (initializedPromise) return initializedPromise;

  initializedPromise = (async () => {
    const legacyRefreshToken = readLegacyRefreshTokenBeforePurge();
    purgeLegacyWebStorageTokens();

    const adapter = getAdapter();
    if (!adapter.isAvailable()) {
      // Fail safe: never read/persist tokens into localStorage/sessionStorage.
      return;
    }

    try {
      const vaultToken = await adapter.loadRefreshToken();
      if (vaultToken) {
        refreshTokenMemory = vaultToken;
        return;
      }
      if (legacyRefreshToken) {
        await adapter.saveRefreshToken(legacyRefreshToken);
        refreshTokenMemory = legacyRefreshToken;
      }
    } catch {
      // Fail safe: corrupt or inaccessible secure storage leaves session signed out.
      refreshTokenMemory = null;
    }
  })();

  return initializedPromise;
}

export async function persistSecureTokens(tokens: SecureTokenPayload): Promise<void> {
  purgeLegacyWebStorageTokens();

  if (tokens.accessToken) {
    accessTokenMemory = tokens.accessToken;
  }

  if (tokens.refreshToken) {
    const adapter = getAdapter();
    if (adapter.isAvailable()) {
      await adapter.saveRefreshToken(tokens.refreshToken);
    }
    refreshTokenMemory = tokens.refreshToken;
  }
}

export function setMemoryTokensAndQueueSecurePersist(
  tokens: SecureTokenPayload,
  onPersistError?: () => void,
) {
  purgeLegacyWebStorageTokens();
  if (tokens.accessToken) {
    accessTokenMemory = tokens.accessToken;
  }
  if (tokens.refreshToken) {
    refreshTokenMemory = tokens.refreshToken;
    const adapter = getAdapter();
    if (adapter.isAvailable()) {
      void adapter.saveRefreshToken(tokens.refreshToken).catch(() => {
        if (onPersistError) onPersistError();
      });
    }
  }
}

export async function clearSecureTokens(): Promise<void> {
  accessTokenMemory = null;
  refreshTokenMemory = null;
  initializedPromise = null;
  purgeLegacyWebStorageTokens();

  const adapter = getAdapter();
  if (adapter.isAvailable()) {
    try {
      await adapter.clearRefreshToken();
    } catch {
      // Ensure web/memory tokens stay cleared even if native wipe fails
    }
  }
}
