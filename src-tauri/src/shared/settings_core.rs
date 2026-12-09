use std::path::PathBuf;

use serde_json::{json, Value};
use tokio::sync::Mutex;
use toml_edit::{Document, Item};

use crate::codex::config as codex_config;
use crate::codex::home::resolve_default_codex_home;
use crate::shared::config_toml_core::load_global_config_document;
use crate::storage::write_settings;
use crate::types::AppSettings;
use crate::utils::normalize_windows_namespace_path;

fn normalize_personality(value: &str) -> Option<&'static str> {
    match value.trim() {
        "friendly" => Some("friendly"),
        "pragmatic" => Some("pragmatic"),
        _ => None,
    }
}

pub(crate) async fn get_app_settings_core(app_settings: &Mutex<AppSettings>) -> AppSettings {
    let mut settings = app_settings.lock().await.clone();
    if let Ok(Some(collaboration_modes_enabled)) = codex_config::read_collaboration_modes_enabled()
    {
        settings.collaboration_modes_enabled = collaboration_modes_enabled;
    }
    if let Ok(Some(steer_enabled)) = codex_config::read_steer_enabled() {
        settings.steer_enabled = steer_enabled;
    }
    if let Ok(Some(unified_exec_enabled)) = codex_config::read_unified_exec_enabled() {
        settings.unified_exec_enabled = unified_exec_enabled;
    }
    if let Ok(Some(apps_enabled)) = codex_config::read_apps_enabled() {
        settings.experimental_apps_enabled = apps_enabled;
    }
    if let Ok(personality) = codex_config::read_personality() {
        settings.personality = personality
            .as_deref()
            .and_then(normalize_personality)
            .unwrap_or("friendly")
            .to_string();
    }
    settings
}

pub(crate) async fn update_app_settings_core(
    mut settings: AppSettings,
    app_settings: &Mutex<AppSettings>,
    settings_path: &PathBuf,
    sync_codex_config: bool,
) -> Result<AppSettings, String> {
    settings.global_worktrees_folder = settings
        .global_worktrees_folder
        .map(|path| normalize_windows_namespace_path(&path));
    if sync_codex_config {
        let _ =
            codex_config::write_collaboration_modes_enabled(settings.collaboration_modes_enabled);
        let _ = codex_config::write_steer_enabled(settings.steer_enabled);
        let _ = codex_config::write_unified_exec_enabled(settings.unified_exec_enabled);
        let _ = codex_config::write_apps_enabled(settings.experimental_apps_enabled);
        let _ = codex_config::write_personality(settings.personality.as_str());
    }
    write_settings(settings_path, &settings)?;
    let mut current = app_settings.lock().await;
    *current = settings.clone();
    Ok(settings)
}

pub(crate) fn read_local_codex_settings(system_dark: bool) -> Result<Option<Value>, String> {
    let Some(home) = resolve_default_codex_home() else {
        return Ok(None);
    };
    read_codex_settings_at(&home, system_dark)
}

fn read_codex_settings_at(
    home: &std::path::Path,
    system_dark: bool,
) -> Result<Option<Value>, String> {
    let (exists, document) =
        load_global_config_document(home).map_err(|_| "Could not read Codex configuration")?;
    let state = std::fs::read(home.join(".codex-global-state.json"))
        .ok()
        .and_then(|bytes| serde_json::from_slice::<Value>(&bytes).ok());
    if !exists && state.is_none() {
        return Ok(None);
    }
    let mut exported = export_importable_settings(&document, system_dark);
    if let Some(state) = state {
        let atoms = &state["electron-persisted-atom-state"];
        let find = |keys: &[&str]| {
            keys.iter().find_map(|key| atoms.get(*key).or_else(|| state.get(*key)))
        };
        exported["layout"] = json!({
            "sidebarWidth": find(&["app-shell:sidebar-width:v2:/", "app-shell:sidebar-width", "sidebar-width", "sidebarWidth"]).and_then(Value::as_f64),
            "rightPanelWidth": find(&["app-shell:right-panel-width:v2:/", "app-shell:right-panel-width", "right-panel-width", "rightPanelWidth"]).and_then(Value::as_f64),
            "sidebarCollapsed": find(&["app-shell:sidebar-collapsed", "sidebar-collapsed", "sidebarCollapsed"]).and_then(Value::as_bool),
            "rightPanelCollapsed": find(&["app-shell:right-panel-collapsed", "right-panel-collapsed", "rightPanelCollapsed"]).and_then(Value::as_bool),
        });
    }
    Ok(Some(exported))
}

#[cfg(all(test, not(target_os = "android"), not(target_os = "ios")))]
mod tests {
    use super::*;

    #[test]
    fn codex_import_reads_only_supported_fields_from_the_given_home() {
        let home = std::env::temp_dir().join(format!("codex-import-{}", uuid::Uuid::new_v4()));
        assert!(read_codex_settings_at(&home, false).unwrap().is_none());
        std::fs::create_dir(&home).unwrap();
        let path = home.join("config.toml");
        let config = r##"
model = "default-model"
[models.new_thread]
model = "new-model"
model_reasoning_effort = "high"
[desktop]
appearanceTheme = "system"
appearanceDarkChromeTheme = { accent = "#0033ff", fonts = { ui = "Inter" } }
[desktop.appearanceLightChromeTheme]
surface = "#ffffff"
[mcp_servers.example]
command = "not-for-import"
"##;
        std::fs::write(&path, config).unwrap();
        let light = read_codex_settings_at(&home, false).unwrap().unwrap();
        let dark = read_codex_settings_at(&home, true).unwrap().unwrap();
        assert_eq!(std::fs::read_to_string(&path).unwrap(), config);
        std::fs::remove_file(path).unwrap();
        std::fs::remove_dir(home).unwrap();
        assert_eq!(light["theme"]["surface"], "#ffffff");
        assert_eq!(dark["theme"]["accent"], "#0033ff");
        assert_eq!(dark["theme"]["fonts"]["ui"], "Inter");
        assert_eq!(dark["variant"], "system");
        assert_eq!(dark["model"], "new-model");
        assert_eq!(dark["reasoningEffort"], "high");
        assert!(dark.get("mcp_servers").is_none());
    }
}

fn export_importable_settings(document: &Document, system_dark: bool) -> Value {
    let root = document.as_item();
    let desktop = root.get("desktop").unwrap_or(&Item::None);
    let mode = desktop
        .get("appearanceTheme")
        .or_else(|| root.get("appearanceTheme"))
        .and_then(Item::as_str)
        .filter(|value| matches!(*value, "light" | "dark" | "system"));
    let dark = match mode {
        Some("light") => false,
        Some("dark") => true,
        _ => system_dark,
    };
    let theme_key = if dark {
        "appearanceDarkChromeTheme"
    } else {
        "appearanceLightChromeTheme"
    };
    let active_palette = desktop.get(theme_key);
    let palette = active_palette.unwrap_or(&Item::None);
    let fonts = palette.get("fonts").unwrap_or(&Item::None);
    let new_thread = root
        .get("models")
        .and_then(|models| models.get("new_thread"))
        .unwrap_or(&Item::None);
    let composer_setting = |key| {
        new_thread
            .get(key)
            .and_then(Item::as_str)
            .or_else(|| root.get(key).and_then(Item::as_str))
    };
    let mut font_values = serde_json::Map::new();
    for key in ["ui", "code"] {
        if let Some(value) = fonts.get(key).and_then(Item::as_str) {
            font_values.insert(key.to_string(), json!(value));
        }
    }
    json!({
        "variant": mode.or(active_palette.map(|_| "system")),
        "theme": {
            "accent": palette.get("accent").and_then(Item::as_str),
            "surface": palette.get("surface").and_then(Item::as_str),
            "ink": palette.get("ink").and_then(Item::as_str),
            "fonts": font_values,
        },
        "model": composer_setting("model"),
        "reasoningEffort": composer_setting("model_reasoning_effort"),
    })
}

pub(crate) fn get_codex_config_path_core() -> Result<String, String> {
    codex_config::config_toml_path()
        .ok_or_else(|| "Unable to resolve CODEX_HOME".to_string())
        .and_then(|path| {
            path.to_str()
                .map(|value| value.to_string())
                .ok_or_else(|| "Unable to resolve CODEX_HOME".to_string())
        })
}
