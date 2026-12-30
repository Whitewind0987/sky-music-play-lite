use std::{
    fs,
    io::Write,
    path::{Path, PathBuf},
};
use tauri::Manager;
use tauri_plugin_dialog::DialogExt;

const LAST_DIRECTORY_FILE: &str = "score-import-directory.json";
const MAX_SCORE_FILE_BYTES: u64 = 10 * 1024 * 1024;

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SelectedScoreFile {
    file_name: String,
    result: Result<Vec<u8>, String>,
}

fn read_selected_file(path: PathBuf) -> SelectedScoreFile {
    let file_name = path
        .file_name()
        .unwrap_or_default()
        .to_string_lossy()
        .into_owned();
    let result = match path.extension().and_then(|ext| ext.to_str()) {
        Some(ext)
            if ext.eq_ignore_ascii_case("txt")
                || ext.eq_ignore_ascii_case("json")
                || ext.eq_ignore_ascii_case("skysheet") =>
        {
            match fs::metadata(&path) {
                Ok(metadata) if metadata.len() > MAX_SCORE_FILE_BYTES => {
                    Err("Score file is too large.".into())
                }
                Ok(_) => fs::read(&path).map_err(|error| error.to_string()),
                Err(error) => Err(error.to_string()),
            }
        }
        _ => Err("Unsupported score file extension.".into()),
    };
    SelectedScoreFile { file_name, result }
}

fn read_last_directory(state_path: &Path) -> Option<PathBuf> {
    let directory: PathBuf = serde_json::from_slice(&fs::read(state_path).ok()?).ok()?;
    (directory.is_absolute() && directory.is_dir()).then_some(directory)
}

fn save_last_directory(state_path: &Path, selected: &[PathBuf]) -> std::io::Result<()> {
    let Some(directory) = selected.first().and_then(|file| file.parent()) else {
        return Ok(());
    };

    fs::create_dir_all(
        state_path
            .parent()
            .expect("picker state has a parent directory"),
    )?;
    let temp_path = state_path.with_extension(format!("{}.tmp", std::process::id()));
    let result = (|| {
        let mut file = fs::File::create(&temp_path)?;
        serde_json::to_writer(&mut file, directory)?;
        file.flush()?;
        file.sync_all()?;
        drop(file);
        fs::rename(&temp_path, state_path)
    })();
    if result.is_err() {
        let _ = fs::remove_file(temp_path);
    }
    result
}

#[tauri::command]
pub async fn pick_score_import_files(
    window: tauri::WebviewWindow,
    title: String,
) -> Result<Vec<SelectedScoreFile>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let state_path = window
            .path()
            .app_config_dir()
            .ok()
            .map(|directory| directory.join(LAST_DIRECTORY_FILE));
        let mut dialog = window
            .dialog()
            .file()
            .set_parent(&window)
            .set_title(title)
            .add_filter("JSON / TXT / SkySheet", &["json", "txt", "skysheet"]);
        if let Some(directory) = state_path
            .as_deref()
            .and_then(read_last_directory)
            .or_else(|| {
                window
                    .path()
                    .download_dir()
                    .ok()
                    .filter(|path| path.is_dir())
            })
        {
            dialog = dialog.set_directory(directory);
        }
        let selected = dialog
            .blocking_pick_files()
            .unwrap_or_default()
            .into_iter()
            .map(|file| file.into_path())
            .collect::<Result<Vec<_>, _>>()
            .map_err(|error| error.to_string())?;
        if let Some(state_path) = state_path {
            // Keep the selected files usable even if saving this preference fails.
            let _ = save_last_directory(&state_path, &selected);
        }
        Ok(selected.into_iter().map(read_selected_file).collect())
    })
    .await
    .map_err(|error| error.to_string())?
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn remembers_last_selection_and_preserves_it_on_cancel() {
        let root = std::env::temp_dir().join(format!("sky-import-picker-{}", std::process::id()));
        let first = root.join("first");
        let second = root.join("曲谱");
        fs::create_dir_all(&first).unwrap();
        fs::create_dir_all(&second).unwrap();
        let state = root.join("config").join(LAST_DIRECTORY_FILE);

        assert_eq!(read_last_directory(&state), None);
        save_last_directory(&state, &[first.join("a.txt")]).unwrap();
        assert_eq!(read_last_directory(&state), Some(first));
        save_last_directory(&state, &[second.join("b.json")]).unwrap();
        save_last_directory(&state, &[]).unwrap();
        assert_eq!(read_last_directory(&state), Some(second.clone()));
        fs::remove_dir(second).unwrap();
        assert_eq!(read_last_directory(&state), None);

        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn reads_skysheet_files_and_rejects_unsupported_extensions() {
        let root =
            std::env::temp_dir().join(format!("sky-import-picker-ext-{}", std::process::id()));
        fs::create_dir_all(&root).unwrap();
        let sheet_path = root.join("song.skysheet");
        fs::write(&sheet_path, b"[{\"name\":\"sheet\"}]").unwrap();

        let selected = read_selected_file(sheet_path);

        assert_eq!(selected.file_name, "song.skysheet");
        assert_eq!(selected.result.unwrap(), b"[{\"name\":\"sheet\"}]".to_vec());
        assert!(read_selected_file(root.join("song.mid")).result.is_err());

        let oversized_path = root.join("too-large.skysheet");
        let oversized = fs::File::create(&oversized_path).unwrap();
        oversized.set_len(MAX_SCORE_FILE_BYTES + 1).unwrap();
        drop(oversized);
        assert!(read_selected_file(oversized_path).result.is_err());

        fs::remove_dir_all(root).unwrap();
    }
}
