mod connect;
mod crud_persistence;
mod git_orchestration;
mod helpers;
mod io;
mod runtime_codex_args;
mod worktree;

pub(crate) use connect::connect_workspace_core;
pub(crate) use crud_persistence::{
    add_clone_core, add_workspace_core, add_workspace_from_git_url_core, remove_workspace_core,
    update_workspace_settings_core,
};
pub(crate) use git_orchestration::{apply_worktree_changes_core, run_git_command_unit};
pub(crate) use helpers::{is_workspace_path_dir_core, list_workspaces_core};

pub(crate) fn merge_codex_desktop_projects(
    workspaces: &mut std::collections::HashMap<String, crate::types::WorkspaceEntry>,
) {
    let Some(home) = crate::codex::home::resolve_default_codex_home() else {
        return;
    };
    let state = std::fs::read(home.join(".codex-global-state.json"))
        .ok()
        .and_then(|bytes| serde_json::from_slice::<serde_json::Value>(&bytes).ok())
        .unwrap_or_default();
    let atoms = &state["electron-persisted-atom-state"];
    let mut existing = workspaces
        .values()
        .filter_map(|entry| std::fs::canonicalize(&entry.path).ok())
        .collect::<std::collections::HashSet<_>>();
    let mut candidates = Vec::new();
    for key in [
        "electron-saved-workspace-roots",
        "active-workspace-roots",
        "thread-workspace-root-hints",
        "local-projects",
    ] {
        let entries = state.get(key).or_else(|| atoms.get(key));
        let values: Vec<_> = match entries {
            Some(serde_json::Value::Array(values)) => values.iter().collect(),
            Some(serde_json::Value::Object(values))
                if matches!(key, "thread-workspace-root-hints" | "local-projects") =>
            {
                values.values().collect()
            }
            _ => Vec::new(),
        };
        for value in values {
            if let Some(raw) = value.as_str().or_else(|| {
                ["path", "rootPath", "workspaceRoot", "cwd"]
                    .into_iter()
                    .find_map(|key| value.get(key).and_then(serde_json::Value::as_str))
            }) {
                candidates.push(std::path::PathBuf::from(raw));
            }
        }
    }
    let mut session_roots = helpers::codex_session_roots(&home.join("sessions"));
    session_roots.sort_by_key(|path| path.components().count());
    for (raw, inferred) in candidates
        .into_iter()
        .map(|path| (path, false))
        .chain(session_roots.into_iter().map(|path| (path, true)))
    {
        if !raw.is_absolute() {
            continue;
        }
        let Ok(path) = std::fs::canonicalize(&raw) else {
            continue;
        };
        if !path.is_dir()
            || (inferred && existing.iter().any(|root| path.starts_with(root)))
            || !existing.insert(path.clone())
        {
            continue;
        }
        let path_string = helpers::workspace_path_to_string(&path);
        let id = format!("codex-desktop:{path_string}");
        let name = path
            .file_name()
            .map(|name| name.to_string_lossy().into_owned())
            .unwrap_or_else(|| path_string.clone());
        workspaces.insert(
            id.clone(),
            crate::types::WorkspaceEntry {
                id,
                name,
                path: path_string,
                kind: Default::default(),
                parent_id: None,
                worktree: None,
                settings: Default::default(),
            },
        );
    }
}
pub(crate) use io::{
    edit_workspace_folder_core,
    get_open_app_icon_core, list_workspace_files_core, open_workspace_in_core,
    read_workspace_file_core,
};
pub(crate) use runtime_codex_args::{
    set_workspace_runtime_codex_args_core, WorkspaceRuntimeCodexArgsResult,
};
pub(crate) use worktree::{
    add_worktree_core, remove_worktree_core, rename_worktree_core, rename_worktree_upstream_core,
    worktree_setup_mark_ran_core, worktree_setup_status_core,
};
