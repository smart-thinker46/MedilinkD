use base64::{engine::general_purpose::STANDARD as BASE64, Engine as _};
use ring::aead::{Aad, LessSafeKey, Nonce, UnboundKey, AES_256_GCM, NONCE_LEN};
use ring::rand::{SecureRandom, SystemRandom};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::fs::{self, OpenOptions};
use std::io::Write;
use std::path::{Path, PathBuf};
use zeroize::Zeroize;

const VAULT_DIR_NAME: &str = "security";
const MASTER_KEY_FILE: &str = "vault_master.key";
const VAULT_FILE: &str = "token_vault.json";
const VAULT_AAD: &[u8] = b"medilink.hmis.token-vault.v1";
const KEY_DOMAIN_SEPARATOR: &[u8] = b"com.almalick.desktop|medilink.hmis.token-vault.key.v1";
const MASTER_KEY_LEN: usize = 32;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct VaultSecrets {
    pub refresh_token: Option<String>,
    pub access_token: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct SealedVaultEnvelope {
    version: u8,
    algorithm: String,
    nonce_b64: String,
    ciphertext_b64: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SecureStorageStatus {
    pub available: bool,
    pub backend: String,
    pub has_refresh_token: bool,
}

fn security_dir(base_dir: &Path) -> PathBuf {
    base_dir.join(VAULT_DIR_NAME)
}

fn master_key_path(base_dir: &Path) -> PathBuf {
    security_dir(base_dir).join(MASTER_KEY_FILE)
}

fn vault_file_path(base_dir: &Path) -> PathBuf {
    security_dir(base_dir).join(VAULT_FILE)
}

fn enforce_private_dir_perms(path: &Path) -> Result<(), String> {
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        fs::set_permissions(path, fs::Permissions::from_mode(0o700))
            .map_err(|e| format!("Failed to restrict vault directory permissions: {e}"))?;
    }
    #[cfg(not(unix))]
    let _ = path;
    Ok(())
}

fn enforce_private_file_perms(path: &Path) -> Result<(), String> {
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        fs::set_permissions(path, fs::Permissions::from_mode(0o600))
            .map_err(|e| format!("Failed to restrict vault file permissions: {e}"))?;
    }
    #[cfg(not(unix))]
    let _ = path;
    Ok(())
}

fn write_atomic_private(path: &Path, bytes: &[u8]) -> Result<(), String> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("Failed to create secure storage directory: {e}"))?;
        enforce_private_dir_perms(parent)?;
    }

    let tmp_path = path.with_extension("tmp");
    {
        let mut opts = OpenOptions::new();
        opts.create(true).write(true).truncate(true);
        #[cfg(unix)]
        {
            use std::os::unix::fs::OpenOptionsExt;
            opts.mode(0o600);
        }
        let mut file = opts
            .open(&tmp_path)
            .map_err(|e| format!("Failed to open temporary secure file: {e}"))?;
        file.write_all(bytes)
            .and_then(|_| file.sync_all())
            .map_err(|e| format!("Failed to write temporary secure file: {e}"))?;
    }

    enforce_private_file_perms(&tmp_path)?;
    fs::rename(&tmp_path, path)
        .map_err(|e| format!("Failed to finalize secure file write: {e}"))?;
    enforce_private_file_perms(path)?;
    Ok(())
}

fn derive_aead_key(master_secret: &[u8]) -> Result<LessSafeKey, String> {
    let mut hasher = Sha256::new();
    hasher.update(KEY_DOMAIN_SEPARATOR);
    hasher.update(master_secret);
    let mut derived = hasher.finalize();

    let unbound = UnboundKey::new(&AES_256_GCM, derived.as_slice())
        .map_err(|_| "Failed to initialize AES-256-GCM vault key".to_string())?;
    derived.zeroize();
    Ok(LessSafeKey::new(unbound))
}

fn load_or_create_master_key(base_dir: &Path, create_if_missing: bool) -> Result<Option<Vec<u8>>, String> {
    let key_path = master_key_path(base_dir);
    if key_path.exists() {
        let mut encoded = fs::read_to_string(&key_path)
            .map_err(|e| format!("Failed to read vault master key: {e}"))?;
        let trimmed = encoded.trim().to_string();
        encoded.zeroize();
        let raw = BASE64
            .decode(trimmed.as_bytes())
            .map_err(|_| "Vault master key is corrupted".to_string())?;
        if raw.len() != MASTER_KEY_LEN {
            return Err("Vault master key has invalid length".to_string());
        }
        enforce_private_file_perms(&key_path)?;
        return Ok(Some(raw));
    }

    if !create_if_missing {
        return Ok(None);
    }

    let rng = SystemRandom::new();
    let mut raw = vec![0u8; MASTER_KEY_LEN];
    rng.fill(&mut raw)
        .map_err(|_| "CSPRNG failed while generating vault master key".to_string())?;
    let mut encoded = BASE64.encode(&raw);
    write_atomic_private(&key_path, encoded.as_bytes())?;
    encoded.zeroize();
    Ok(Some(raw))
}

pub fn seal_tokens(
    base_dir: &Path,
    refresh_token: Option<&str>,
    access_token: Option<&str>,
) -> Result<(), String> {
    let normalized_refresh = refresh_token
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty());
    let normalized_access = access_token
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty());

    if normalized_refresh.is_none() && normalized_access.is_none() {
        return wipe_tokens(base_dir);
    }

    let mut master_key = load_or_create_master_key(base_dir, true)?
        .ok_or_else(|| "Unable to provision vault master key".to_string())?;
    let key = derive_aead_key(&master_key)?;
    master_key.zeroize();

    let payload = VaultSecrets {
        refresh_token: normalized_refresh,
        access_token: normalized_access,
    };
    let mut plaintext = serde_json::to_vec(&payload)
        .map_err(|e| format!("Failed to serialize secure token payload: {e}"))?;

    let mut nonce_bytes = [0u8; NONCE_LEN];
    SystemRandom::new()
        .fill(&mut nonce_bytes)
        .map_err(|_| "CSPRNG failed while generating vault nonce".to_string())?;
    let nonce = Nonce::assume_unique_for_key(nonce_bytes);

    let mut sealed_bytes = plaintext.clone();
    plaintext.zeroize();

    key.seal_in_place_append_tag(nonce, Aad::from(VAULT_AAD), &mut sealed_bytes)
        .map_err(|_| "Failed to encrypt token vault".to_string())?;

    let envelope = SealedVaultEnvelope {
        version: 1,
        algorithm: "AES-256-GCM".to_string(),
        nonce_b64: BASE64.encode(nonce_bytes),
        ciphertext_b64: BASE64.encode(&sealed_bytes),
    };
    let envelope_json = serde_json::to_vec(&envelope)
        .map_err(|e| format!("Failed to serialize encrypted token envelope: {e}"))?;
    write_atomic_private(&vault_file_path(base_dir), &envelope_json)?;
    Ok(())
}

pub fn unseal_tokens(base_dir: &Path) -> Result<Option<VaultSecrets>, String> {
    let vault_path = vault_file_path(base_dir);
    if !vault_path.exists() {
        return Ok(None);
    }

    let mut master_key = match load_or_create_master_key(base_dir, false)? {
        Some(key) => key,
        None => return Err("Vault master key is missing; cannot decrypt token vault".to_string()),
    };
    let key = derive_aead_key(&master_key)?;
    master_key.zeroize();

    let raw_json = fs::read(&vault_path)
        .map_err(|e| format!("Failed to read encrypted token vault: {e}"))?;
    let envelope: SealedVaultEnvelope = serde_json::from_slice(&raw_json)
        .map_err(|_| "Encrypted token vault metadata is invalid".to_string())?;
    if envelope.version != 1 {
        return Err("Unsupported token vault version".to_string());
    }

    let nonce_vec = BASE64
        .decode(envelope.nonce_b64.as_bytes())
        .map_err(|_| "Invalid vault nonce encoding".to_string())?;
    let nonce_arr: [u8; NONCE_LEN] = nonce_vec
        .try_into()
        .map_err(|_| "Invalid vault nonce length".to_string())?;
    let nonce = Nonce::assume_unique_for_key(nonce_arr);

    let mut ciphertext = BASE64
        .decode(envelope.ciphertext_b64.as_bytes())
        .map_err(|_| "Invalid vault ciphertext encoding".to_string())?;
    let plaintext = key
        .open_in_place(nonce, Aad::from(VAULT_AAD), &mut ciphertext)
        .map_err(|_| "Token vault integrity verification failed".to_string())?;

    let secrets: VaultSecrets = serde_json::from_slice(plaintext)
        .map_err(|_| "Decrypted token vault payload is invalid".to_string())?;
    ciphertext.zeroize();
    Ok(Some(secrets))
}

pub fn wipe_tokens(base_dir: &Path) -> Result<(), String> {
    let vault_path = vault_file_path(base_dir);
    if vault_path.exists() {
        if let Ok(meta) = fs::metadata(&vault_path) {
            let len = usize::try_from(meta.len()).unwrap_or(0);
            if len > 0 {
                let zeros = vec![0u8; len];
                let _ = fs::write(&vault_path, &zeros);
            }
        }
        fs::remove_file(&vault_path)
            .map_err(|e| format!("Failed to remove token vault: {e}"))?;
    }
    Ok(())
}

pub fn get_status(base_dir: &Path) -> SecureStorageStatus {
    let has_refresh_token = matches!(
        unseal_tokens(base_dir),
        Ok(Some(VaultSecrets { refresh_token: Some(ref t), .. })) if !t.trim().is_empty()
    );
    SecureStorageStatus {
        available: true,
        backend: "tauri-aes256-gcm-vault".to_string(),
        has_refresh_token,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::{SystemTime, UNIX_EPOCH};

    fn temp_vault_dir(name: &str) -> PathBuf {
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        std::env::temp_dir().join(format!("medilink_vault_test_{name}_{nanos}"))
    }

    #[test]
    fn seal_and_unseal_round_trip_without_plaintext_on_disk() {
        let dir = temp_vault_dir("round_trip");
        let secret_refresh = "refresh.jwt.super_sensitive_token_value";
        seal_tokens(&dir, Some(secret_refresh), None).expect("seal succeeds");

        let raw_on_disk = fs::read_to_string(vault_file_path(&dir)).expect("vault exists");
        assert!(!raw_on_disk.contains(secret_refresh));
        assert!(raw_on_disk.contains("AES-256-GCM"));

        let unsealed = unseal_tokens(&dir)
            .expect("unseal succeeds")
            .expect("secrets present");
        assert_eq!(unsealed.refresh_token.as_deref(), Some(secret_refresh));
        assert_eq!(unsealed.access_token, None);

        wipe_tokens(&dir).expect("wipe succeeds");
        assert_eq!(unseal_tokens(&dir).expect("read after wipe"), None);
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn tampered_ciphertext_fails_closed() {
        let dir = temp_vault_dir("tamper");
        seal_tokens(&dir, Some("refresh.token.abc"), None).expect("seal succeeds");

        let vpath = vault_file_path(&dir);
        let mut envelope: SealedVaultEnvelope =
            serde_json::from_slice(&fs::read(&vpath).unwrap()).unwrap();
        let mut bytes = BASE64.decode(envelope.ciphertext_b64.as_bytes()).unwrap();
        bytes[0] ^= 0xff;
        envelope.ciphertext_b64 = BASE64.encode(bytes);
        fs::write(&vpath, serde_json::to_vec(&envelope).unwrap()).unwrap();

        let err = unseal_tokens(&dir).expect_err("tampered vault must fail closed");
        assert!(err.contains("integrity verification failed"));
        let _ = fs::remove_dir_all(&dir);
    }
}
