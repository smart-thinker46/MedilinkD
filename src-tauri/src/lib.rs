mod token_vault;

use std::path::PathBuf;
use tauri::Manager;
use token_vault::{get_status, seal_tokens, unseal_tokens, wipe_tokens, SecureStorageStatus};

// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

fn vault_base_dir(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    app.path()
        .app_local_data_dir()
        .map_err(|e| format!("Failed to resolve OS local data directory: {e}"))
}

#[tauri::command]
fn save_secure_tokens(
    app: tauri::AppHandle,
    refresh_token: Option<String>,
    access_token: Option<String>,
) -> Result<(), String> {
    let base_dir = vault_base_dir(&app)?;
    seal_tokens(&base_dir, refresh_token.as_deref(), access_token.as_deref())
}

#[tauri::command]
fn load_secure_tokens(app: tauri::AppHandle) -> Result<Option<String>, String> {
    let base_dir = vault_base_dir(&app)?;
    let secrets = unseal_tokens(&base_dir)?;
    Ok(secrets.and_then(|s| s.refresh_token))
}

#[tauri::command]
fn clear_secure_tokens(app: tauri::AppHandle) -> Result<(), String> {
    let base_dir = vault_base_dir(&app)?;
    wipe_tokens(&base_dir)
}

#[tauri::command]
fn get_secure_storage_status(app: tauri::AppHandle) -> Result<SecureStorageStatus, String> {
    let base_dir = vault_base_dir(&app)?;
    Ok(get_status(&base_dir))
}

fn has_suspicious_runtime_flags() -> bool {
    // Only enforce strict anti-inspection checks in release builds.
    #[cfg(debug_assertions)]
    {
        return false;
    }

    #[cfg(not(debug_assertions))]
    {
        let suspicious_tokens = [
            "--inspect",
            "--inspect-brk",
            "--remote-debugging-port",
            "--remote-debugging-address",
            "--devtools",
            "--open-devtools",
        ];

        std::env::args().any(|arg| {
            let lower = arg.to_ascii_lowercase();
            suspicious_tokens.iter().any(|token| lower.contains(token))
        })
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    if has_suspicious_runtime_flags() {
        std::process::exit(1);
    }

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_process::init())
        .setup(|app| {
            #[cfg(desktop)]
            app.handle().plugin(tauri_plugin_updater::Builder::new().build())?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            greet,
            save_secure_tokens,
            load_secure_tokens,
            clear_secure_tokens,
            get_secure_storage_status
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
