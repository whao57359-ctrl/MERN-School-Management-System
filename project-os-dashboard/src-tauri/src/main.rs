use notify::{Config, Event, RecommendedWatcher, RecursiveMode, Watcher};
use serde::Serialize;
use serde_json::Value;
use std::env;
use std::fs;
use std::path::PathBuf;
use std::process::Command;
use std::sync::mpsc::channel;
use std::thread;
use std::time::{Duration, Instant};
use tauri::Emitter;

const DEFAULT_OBSIDIAN_PROJECT_DIR: &str = "/Users/wanghao/Documents/knowledge/10-projects";

#[derive(Clone, Serialize)]
struct SnapshotEvent {
    reason: String,
    snapshot: Value,
}

fn obsidian_project_dir() -> PathBuf {
    env::var("PROJECT_OS_OBSIDIAN_PROJECT_DIR")
        .map(PathBuf::from)
        .unwrap_or_else(|_| PathBuf::from(DEFAULT_OBSIDIAN_PROJECT_DIR))
}

fn latest_snapshot_path() -> PathBuf {
    obsidian_project_dir().join("git-snapshots").join("latest.json")
}

fn storage_state_path() -> PathBuf {
    obsidian_project_dir().join("git-snapshots").join("storage-state.json")
}

fn control_center_path() -> PathBuf {
    obsidian_project_dir().join("舞蹈老师教务系统-总控台.md")
}

fn mindmap_path() -> PathBuf {
    obsidian_project_dir().join("舞蹈老师教务系统-完整思维导图.md")
}

#[tauri::command]
fn read_snapshot() -> Result<Value, String> {
    read_snapshot_file()
}

#[tauri::command]
fn open_obsidian_page(page: String) -> Result<(), String> {
    let target = match page.as_str() {
        "snapshot" => latest_snapshot_path(),
        "mindmap" => mindmap_path(),
        _ => control_center_path(),
    };

    if !target.exists() {
        return Err(format!("file does not exist: {}", target.display()));
    }

    Command::new("open")
        .arg(target)
        .status()
        .map_err(|err| format!("failed to open file: {err}"))?;
    Ok(())
}

fn read_snapshot_file() -> Result<Value, String> {
    let path = latest_snapshot_path();
    let raw = fs::read_to_string(&path).map_err(|err| format!("read {} failed: {err}", path.display()))?;
    let mut snapshot: Value =
        serde_json::from_str(&raw).map_err(|err| format!("parse {} failed: {err}", path.display()))?;

    let storage_path = storage_state_path();
    if storage_path.exists() {
        let storage_raw = fs::read_to_string(&storage_path)
            .map_err(|err| format!("read {} failed: {err}", storage_path.display()))?;
        let storage_state: Value = serde_json::from_str(&storage_raw)
            .map_err(|err| format!("parse {} failed: {err}", storage_path.display()))?;
        if let Some(object) = snapshot.as_object_mut() {
            object.insert("storage_state".to_string(), storage_state);
        }
    }

    Ok(snapshot)
}

fn spawn_snapshot_watcher(app: tauri::AppHandle) {
    thread::spawn(move || {
        let latest = latest_snapshot_path();
        let storage = storage_state_path();
        let (tx, rx) = channel::<notify::Result<Event>>();
        let mut watcher = match RecommendedWatcher::new(tx, Config::default()) {
            Ok(watcher) => watcher,
            Err(err) => {
                let _ = app.emit("snapshot-watcher-error", format!("watcher init failed: {err}"));
                return;
            }
        };

        for path in [latest, storage] {
            if path.exists() {
                if let Err(err) = watcher.watch(&path, RecursiveMode::NonRecursive) {
                    let _ = app.emit("snapshot-watcher-error", format!("watch {} failed: {err}", path.display()));
                }
            }
        }

        let mut last_emit = Instant::now() - Duration::from_secs(10);
        while let Ok(message) = rx.recv() {
            match message {
                Ok(event) => {
                    if last_emit.elapsed() < Duration::from_millis(700) {
                        continue;
                    }
                    last_emit = Instant::now();
                    match read_snapshot_file() {
                        Ok(snapshot) => {
                            let _ = app.emit(
                                "snapshot-updated",
                                SnapshotEvent {
                                    reason: format!("snapshot file event: {:?}", event.kind),
                                    snapshot,
                                },
                            );
                        }
                        Err(err) => {
                            let _ = app.emit("snapshot-watcher-error", err);
                        }
                    }
                }
                Err(err) => {
                    let _ = app.emit("snapshot-watcher-error", format!("watcher event error: {err}"));
                }
            }
        }
    });
}

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            spawn_snapshot_watcher(app.handle().clone());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![read_snapshot, open_obsidian_page])
        .run(tauri::generate_context!())
        .expect("error while running Project OS dashboard");
}
