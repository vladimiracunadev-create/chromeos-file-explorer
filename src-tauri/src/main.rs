#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod archive;
mod cli;
mod fsops;
mod memory;
mod query;
mod trash;
mod update;

use fsops::{err, Entry, Roots, R};
use serde::Serialize;
use std::{
    collections::HashMap,
    fs,
    path::PathBuf,
    process::{Command, ExitCode},
    sync::{
        atomic::{AtomicBool, AtomicU64, Ordering},
        Arc, LazyLock, Mutex,
    },
    time::{Duration, Instant},
};
use tauri::ipc::{Channel, Response};

/// Trabajo de disco fuera del hilo de la interfaz.
async fn work<T: Send + 'static>(f: impl FnOnce() -> R<T> + Send + 'static) -> R<T> {
    tauri::async_runtime::spawn_blocking(f).await.map_err(err)?
}

static JOBS: LazyLock<Mutex<HashMap<String, Arc<AtomicBool>>>> = LazyLock::new(Default::default);
/// Una sola operación pesada de escritura a la vez; las demás esperan en cola.
static WRITES: Mutex<()> = Mutex::new(());

/// Tarea cancelable: se registra con su id y se da de baja al soltarse.
struct Job(String, Arc<AtomicBool>);
impl Job {
    fn new(id: String) -> Self {
        let flag = Arc::new(AtomicBool::new(false));
        JOBS.lock().unwrap().insert(id.clone(), flag.clone());
        Job(id, flag)
    }
}
impl Drop for Job {
    fn drop(&mut self) {
        JOBS.lock().unwrap().remove(&self.0);
    }
}

#[tauri::command]
fn cancel(id: String) {
    if let Some(flag) = JOBS.lock().unwrap().get(&id) {
        flag.store(true, Ordering::Relaxed);
    }
}

#[derive(Serialize)]
struct Location {
    name: String,
    path: String,
}

#[tauri::command]
async fn locations() -> R<Vec<Location>> {
    work(|| {
        let h = fsops::home()?;
        let mut items: Vec<(&str, PathBuf)> = vec![("Archivos Linux", h.clone())];
        for (name, dirs) in [
            ("Escritorio", ["Desktop", "Escritorio"]),
            ("Documentos", ["Documents", "Documentos"]),
            ("Descargas Linux", ["Downloads", "Descargas"]),
            ("Imágenes", ["Pictures", "Imágenes"]),
            ("Música", ["Music", "Música"]),
            ("Videos", ["Videos", "Vídeos"]),
            ("Proyectos", ["Projects", "Proyectos"]),
        ] {
            items.extend(dirs.iter().map(|d| (name, h.join(d))));
        }
        for r in ["/mnt/chromeos", "/mnt/shared"] {
            let p = PathBuf::from(r);
            items.extend([
                ("ChromeOS compartido", p.clone()),
                ("Mis archivos", p.join("MyFiles")),
                ("Descargas ChromeOS", p.join("MyFiles/Downloads")),
                ("Google Drive", p.join("GoogleDrive")),
                ("USB y unidades", p.join("removable")),
            ]);
        }
        let roots = Roots::system();
        // /mnt/chromeos y /mnt/shared pueden ser la misma carpeta: se lista una vez.
        let mut seen = std::collections::HashSet::new();
        Ok(items
            .into_iter()
            .filter_map(|(name, p)| {
                let s = p.to_str()?;
                let real = roots.dir(s).ok()?;
                if !seen.insert(real) {
                    return None;
                }
                Some(Location {
                    name: name.into(),
                    path: s.into(),
                })
            })
            .collect())
    })
    .await
}

#[derive(Serialize)]
struct Listing {
    path: String,
    parent: Option<String>,
    entries: Vec<Entry>,
    truncated: bool,
}

#[tauri::command]
async fn list_dir(path: String, hidden: bool) -> R<Listing> {
    work(move || {
        let roots = Roots::system();
        let p = roots.dir(&path)?;
        let mut entries = Vec::new();
        let mut truncated = false;
        for item in fs::read_dir(&p).map_err(fsops::explain)? {
            let item = item.map_err(err)?;
            if !hidden && item.file_name().to_string_lossy().starts_with('.') {
                continue;
            }
            if entries.len() >= 10_000 {
                truncated = true;
                break;
            }
            if let Some(e) = fsops::entry(&item.path()) {
                entries.push(e)
            }
        }
        let parent = p
            .parent()
            .and_then(|q| q.to_str())
            .filter(|s| roots.dir(s).is_ok())
            .map(str::to_owned);
        Ok(Listing {
            path: p.to_string_lossy().into_owned(),
            parent,
            entries,
            truncated,
        })
    })
    .await
}

#[tauri::command]
async fn search(
    id: String,
    path: String,
    filters: query::Filters,
    hidden: bool,
    max_results: usize,
    max_scanned: usize,
    on_progress: Channel<usize>,
) -> R<query::Found> {
    let job = Job::new(id);
    work(move || {
        query::search(
            &Roots::system(),
            &path,
            &filters,
            hidden,
            max_results.min(10_000),
            max_scanned.min(500_000),
            &job.1,
            &mut |n| {
                let _ = on_progress.send(n);
            },
        )
    })
    .await
}

#[tauri::command]
async fn new_folder(path: String, name: String) -> R<()> {
    work(move || {
        let target = fsops::child(&Roots::system().dir(&path)?, &name)?;
        fs::create_dir(target).map_err(fsops::explain)
    })
    .await
}

#[tauri::command]
async fn new_file(path: String, name: String) -> R<()> {
    work(move || {
        let target = fsops::child(&Roots::system().dir(&path)?, &name)?;
        fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(target)
            .map(|_| ())
            .map_err(fsops::explain)
    })
    .await
}

#[tauri::command]
async fn rename_item(path: String, name: String) -> R<()> {
    work(move || {
        let p = Roots::system().mutable(&path)?;
        let dst = fsops::child(p.parent().ok_or("Sin carpeta padre")?, &name)?;
        fsops::rename_noreplace(&p, &dst).map_err(fsops::explain)
    })
    .await
}

#[tauri::command]
async fn conflicts(paths: Vec<String>, destination: String) -> R<Vec<String>> {
    work(move || fsops::conflicts(&Roots::system(), &paths, &destination)).await
}

#[tauri::command]
async fn transfer(
    id: String,
    paths: Vec<String>,
    destination: String,
    cut: bool,
    conflict: String,
    on_progress: Channel<fsops::Progress>,
) -> R<fsops::Outcome> {
    let job = Job::new(id);
    work(move || {
        let _turn = WRITES.lock().unwrap_or_else(|e| e.into_inner());
        let mut last: Option<Instant> = None;
        fsops::transfer(
            &Roots::system(),
            &paths,
            &destination,
            cut,
            &conflict,
            &job.1,
            &mut |p| {
                // Como mucho unas 7 actualizaciones por segundo hacia la interfaz.
                if last.is_none_or(|t| t.elapsed() > Duration::from_millis(150)) {
                    last = Some(Instant::now());
                    let _ = on_progress.send(p);
                }
            },
        )
    })
    .await
}

#[tauri::command]
async fn trash_item(path: String) -> R<()> {
    work(move || trash::send(&Roots::system(), &path)).await
}

#[tauri::command]
async fn trash_list() -> R<Vec<trash::Trashed>> {
    work(|| Ok(trash::list(&trash::location()?))).await
}

#[tauri::command]
async fn trash_restore(id: String, destination: Option<String>) -> R<String> {
    work(move || {
        trash::restore(
            &Roots::system(),
            &trash::location()?,
            &id,
            destination.as_deref(),
        )
    })
    .await
}

#[tauri::command]
async fn open_item(path: String) -> R<()> {
    work(move || {
        let p = Roots::system().checked(&path)?;
        if !p.is_file() {
            return Err("No es un archivo normal".into());
        }
        let mut child = Command::new("xdg-open").arg(p).spawn().map_err(err)?;
        // Se recoge el proceso al terminar para no dejar zombis.
        std::thread::spawn(move || {
            let _ = child.wait();
        });
        Ok(())
    })
    .await
}

#[tauri::command]
async fn properties(path: String) -> R<query::Properties> {
    work(move || query::properties(&Roots::system(), &path)).await
}

#[tauri::command]
async fn folder_size(id: String, path: String) -> R<query::FolderSize> {
    let job = Job::new(id);
    work(move || query::folder_size(&Roots::system(), &path, &job.1)).await
}

#[tauri::command]
async fn compare(
    id: String,
    left: String,
    right: String,
    contents: bool,
) -> R<Vec<query::Difference>> {
    let job = Job::new(id);
    work(move || query::compare(&Roots::system(), &left, &right, contents, &job.1)).await
}

#[tauri::command]
async fn read_head(path: String, max: u64) -> R<Response> {
    work(move || query::read_head(&Roots::system(), &path, max))
        .await
        .map(Response::new)
}

#[tauri::command]
async fn meters(path: String) -> R<query::Meters> {
    work(move || query::meters(&Roots::system(), &path)).await
}

#[tauri::command]
async fn archive_list(path: String) -> R<Vec<archive::Item>> {
    work(move || archive::list(&Roots::system(), &path)).await
}

#[tauri::command]
async fn archive_extract(id: String, path: String, destination: String) -> R<String> {
    let job = Job::new(id);
    work(move || {
        let _turn = WRITES.lock().unwrap_or_else(|e| e.into_inner());
        archive::extract(&Roots::system(), &path, &destination, &job.1)
    })
    .await
}

#[tauri::command]
async fn archive_create(
    id: String,
    paths: Vec<String>,
    destination: String,
    name: String,
) -> R<String> {
    let job = Job::new(id);
    work(move || {
        let _turn = WRITES.lock().unwrap_or_else(|e| e.into_inner());
        archive::create(&Roots::system(), &paths, &destination, &name, &job.1)
    })
    .await
}

#[tauri::command]
async fn new_window(app: tauri::AppHandle, path: String) -> R<()> {
    static N: AtomicU64 = AtomicU64::new(1);
    if let Some(message) = memory::shortage() {
        return Err(message);
    }
    let checked = Roots::system().dir(&path)?;
    let script = format!(
        "window.__EXPLORER_START__ = {};",
        serde_json::to_string(&checked.to_string_lossy()).map_err(err)?
    );
    let label = format!("w-{}", N.fetch_add(1, Ordering::Relaxed));
    tauri::WebviewWindowBuilder::new(&app, label, tauri::WebviewUrl::App("index.html".into()))
        .title("Explorador de archivos")
        .inner_size(1080.0, 680.0)
        .min_inner_size(720.0, 460.0)
        .disable_drag_drop_handler()
        .initialization_script(&script)
        .build()
        .map_err(err)?;
    Ok(())
}

fn main() -> ExitCode {
    if let Some(code) = cli::main() {
        return code;
    }
    if let Some(message) = memory::shortage() {
        if !memory::confirm(&message) {
            return ExitCode::FAILURE;
        }
    }
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            cancel,
            locations,
            list_dir,
            search,
            new_folder,
            new_file,
            rename_item,
            conflicts,
            transfer,
            trash_item,
            trash_list,
            trash_restore,
            open_item,
            properties,
            folder_size,
            compare,
            read_head,
            meters,
            archive_list,
            archive_extract,
            archive_create,
            new_window
        ])
        .run(tauri::generate_context!())
        .expect("Error al iniciar el explorador");
    ExitCode::SUCCESS
}
