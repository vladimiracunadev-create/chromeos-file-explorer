//! Rutas autorizadas y operaciones que modifican archivos.
//!
//! Invariantes: nunca se reemplaza un destino existente, nunca se sigue un
//! enlace simbólico para modificar algo, y un origen solo se retira después de
//! comprobar que su copia es idéntica.

use serde::Serialize;
use std::{
    collections::BTreeSet,
    env,
    ffi::{CString, OsStr},
    fmt::Display,
    fs, io,
    io::{Read, Write},
    os::unix::{ffi::OsStrExt, fs::OpenOptionsExt},
    path::{Component, Path, PathBuf},
    sync::atomic::{AtomicBool, AtomicU64, Ordering},
    time::UNIX_EPOCH,
};

pub type R<T> = Result<T, String>;

pub const CANCELLED: &str = "Operación cancelada";

pub fn err(e: impl Display) -> String {
    e.to_string()
}

pub fn home() -> R<PathBuf> {
    env::var_os("HOME")
        .map(PathBuf::from)
        .ok_or("HOME no disponible".into())
}

pub struct Roots(Vec<PathBuf>);

impl Roots {
    /// HOME y las carpetas que ChromeOS comparte con Linux.
    pub fn system() -> Self {
        Self::of(
            home()
                .into_iter()
                .chain([PathBuf::from("/mnt/chromeos"), PathBuf::from("/mnt/shared")]),
        )
    }

    pub fn of(paths: impl IntoIterator<Item = PathBuf>) -> Self {
        Self(
            paths
                .into_iter()
                .filter_map(|p| p.canonicalize().ok())
                .collect(),
        )
    }

    fn contains(&self, p: &Path) -> bool {
        self.0.iter().any(|r| p.starts_with(r))
    }

    /// Ruta para leer: se resuelve por completo y debe quedar dentro de una raíz.
    pub fn checked(&self, path: &str) -> R<PathBuf> {
        let p = fs::canonicalize(path).map_err(err)?;
        if self.contains(&p) {
            Ok(p)
        } else {
            Err("Ruta fuera del espacio autorizado".into())
        }
    }

    pub fn dir(&self, path: &str) -> R<PathBuf> {
        let p = self.checked(path)?;
        if p.is_dir() {
            Ok(p)
        } else {
            Err("No es una carpeta".into())
        }
    }

    /// Ruta para modificar. Se resuelve la carpeta contenedora y se examina el
    /// último componente sin seguirlo: así `enlace/` o `enlace/.` no acaban
    /// actuando sobre la carpeta a la que apunta el enlace.
    pub fn mutable(&self, path: &str) -> R<PathBuf> {
        let raw = Path::new(path);
        if !raw.is_absolute() || raw.components().any(|c| c == Component::ParentDir) {
            return Err("Ruta no válida".into());
        }
        let (Some(parent), Some(name)) = (raw.parent(), raw.file_name()) else {
            return Err("No se puede modificar una raíz".into());
        };
        let p = fs::canonicalize(parent).map_err(err)?.join(name);
        if fs::symlink_metadata(&p)
            .map_err(err)?
            .file_type()
            .is_symlink()
        {
            return Err("Enlace simbólico: operación no permitida".into());
        }
        if !self.contains(&p) {
            return Err("Ruta fuera del espacio autorizado".into());
        }
        if self.0.iter().any(|r| r.starts_with(&p)) {
            return Err("No se puede modificar una raíz".into());
        }
        Ok(p)
    }
}

pub fn valid_name(name: &str) -> R<()> {
    if name.trim().is_empty()
        || name == "."
        || name == ".."
        || name.contains('/')
        || name.contains('\0')
    {
        Err("Nombre inválido".into())
    } else {
        Ok(())
    }
}

pub fn exists(p: &Path) -> bool {
    fs::symlink_metadata(p).is_ok()
}

const TAKEN: &str = "Ya existe un archivo o carpeta con ese nombre";

pub fn child(parent: &Path, name: &str) -> R<PathBuf> {
    valid_name(name)?;
    let p = parent.join(name);
    if exists(&p) {
        Err(TAKEN.into())
    } else {
        Ok(p)
    }
}

/// `informe.txt` → `informe (2).txt`, el primero que esté libre.
pub fn unique(dir: &Path, name: &OsStr, is_dir: bool) -> PathBuf {
    let first = dir.join(name);
    if !exists(&first) {
        return first;
    }
    let text = name.to_string_lossy();
    let (stem, ext) = match text.rfind('.') {
        Some(i) if i > 0 && !is_dir => text.split_at(i),
        _ => (text.as_ref(), ""),
    };
    (2..)
        .map(|n| dir.join(format!("{stem} ({n}){ext}")))
        .find(|p| !exists(p))
        .expect("siempre queda algún nombre libre")
}

/// Renombrado que falla si el destino existe, incluso si aparece en el último instante.
pub fn rename_noreplace(src: &Path, dst: &Path) -> io::Result<()> {
    let a = CString::new(src.as_os_str().as_bytes())?;
    let b = CString::new(dst.as_os_str().as_bytes())?;
    const RENAME_NOREPLACE: libc::c_uint = 1;
    // SAFETY: ambas cadenas terminan en NUL y viven durante toda la llamada.
    let r = unsafe {
        libc::syscall(
            libc::SYS_renameat2,
            libc::AT_FDCWD,
            a.as_ptr(),
            libc::AT_FDCWD,
            b.as_ptr(),
            RENAME_NOREPLACE,
        )
    };
    if r == 0 {
        return Ok(());
    }
    let e = io::Error::last_os_error();
    match e.raw_os_error() {
        // Algunos sistemas de archivos compartidos (FUSE, 9p) no admiten la bandera.
        Some(libc::EINVAL | libc::ENOSYS | libc::EOPNOTSUPP) => reserve_and_rename(src, dst),
        _ => Err(e),
    }
}

/// Alternativa: se reserva el nombre con una creación exclusiva y se renombra
/// sobre esa reserva, que es nuestra y está vacía.
fn reserve_and_rename(src: &Path, dst: &Path) -> io::Result<()> {
    if fs::symlink_metadata(src)?.is_dir() {
        fs::create_dir(dst)?;
        fs::rename(src, dst).inspect_err(|_| {
            let _ = fs::remove_dir(dst);
        })
    } else {
        fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(dst)?;
        fs::rename(src, dst).inspect_err(|_| {
            let _ = fs::remove_file(dst);
        })
    }
}

pub fn explain(e: io::Error) -> String {
    match e.raw_os_error() {
        Some(libc::EEXIST) => TAKEN.into(),
        Some(libc::ENOSPC) => "No queda espacio suficiente en el destino".into(),
        Some(libc::EACCES | libc::EPERM) => "Permiso denegado".into(),
        Some(libc::EROFS) => "El destino es de solo lectura".into(),
        Some(libc::ENOENT) => "El elemento ya no existe; actualiza con F5".into(),
        _ => e.to_string(),
    }
}

fn check(cancel: &AtomicBool) -> R<()> {
    if cancel.load(Ordering::Relaxed) {
        Err(CANCELLED.into())
    } else {
        Ok(())
    }
}

pub fn open_nofollow(p: &Path) -> io::Result<fs::File> {
    fs::OpenOptions::new()
        .read(true)
        .custom_flags(libc::O_NOFOLLOW | libc::O_NONBLOCK)
        .open(p)
}

fn copy_into(src: &Path, dst: &Path, cancel: &AtomicBool, bytes: &mut dyn FnMut(u64)) -> R<()> {
    check(cancel)?;
    let m = fs::symlink_metadata(src).map_err(explain)?;
    if m.file_type().is_symlink() {
        return Err("No se copian enlaces simbólicos".into());
    }
    if m.is_dir() {
        fs::create_dir(dst).map_err(explain)?;
        for item in fs::read_dir(src).map_err(explain)? {
            let item = item.map_err(explain)?;
            copy_into(&item.path(), &dst.join(item.file_name()), cancel, bytes)?;
        }
        fs::set_permissions(dst, m.permissions()).map_err(explain)?;
    } else if m.is_file() {
        let mut input = open_nofollow(src).map_err(explain)?;
        if !input.metadata().map_err(explain)?.is_file() {
            return Err("El origen cambió durante la copia".into());
        }
        let mut output = fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(dst)
            .map_err(explain)?;
        let mut buf = vec![0u8; 256 * 1024];
        loop {
            check(cancel)?;
            let n = input.read(&mut buf).map_err(explain)?;
            if n == 0 {
                break;
            }
            output.write_all(&buf[..n]).map_err(explain)?;
            bytes(n as u64);
        }
        output.sync_all().map_err(explain)?;
        let _ = output.set_permissions(m.permissions());
        if let Ok(t) = m.modified() {
            let _ = output.set_modified(t);
        }
    } else {
        return Err("Tipo de archivo no admitido".into());
    }
    Ok(())
}

/// Nombre temporal propio, en la misma carpeta que el destino final.
pub fn staging_path(dir: &Path) -> PathBuf {
    static N: AtomicU64 = AtomicU64::new(0);
    dir.join(format!(
        ".cfe-parcial-{}-{}",
        std::process::id(),
        N.fetch_add(1, Ordering::Relaxed)
    ))
}

/// Borra un temporal creado por esta misma operación. Nunca se llama con otra cosa.
pub fn discard(staging: &Path) {
    match fs::symlink_metadata(staging) {
        Ok(m) if m.is_dir() => {
            let _ = fs::remove_dir_all(staging);
        }
        Ok(_) => {
            let _ = fs::remove_file(staging);
        }
        Err(_) => {}
    }
}

/// Copia a un temporal y solo al terminar le da el nombre definitivo: si algo
/// falla o se cancela, en el destino no queda nada a medias.
pub fn copy_item(src: &Path, dst: &Path, cancel: &AtomicBool, bytes: &mut dyn FnMut(u64)) -> R<()> {
    if exists(dst) {
        return Err(TAKEN.into());
    }
    let staging = staging_path(dst.parent().ok_or("Sin carpeta de destino")?);
    let done = copy_into(src, &staging, cancel, bytes)
        .and_then(|_| rename_noreplace(&staging, dst).map_err(explain));
    if done.is_err() {
        discard(&staging);
    }
    done
}

/// Compara dos archivos byte a byte, por bloques.
pub fn same_file(a: &Path, b: &Path, cancel: &AtomicBool) -> R<bool> {
    let mut x = open_nofollow(a).map_err(explain)?;
    let mut y = open_nofollow(b).map_err(explain)?;
    if x.metadata().map_err(explain)?.len() != y.metadata().map_err(explain)?.len() {
        return Ok(false);
    }
    let (mut p, mut q) = (vec![0u8; 128 * 1024], vec![0u8; 128 * 1024]);
    loop {
        check(cancel)?;
        let n = x.read(&mut p).map_err(explain)?;
        if n == 0 {
            return Ok(y.read(&mut q[..1]).map_err(explain)? == 0);
        }
        if y.read_exact(&mut q[..n]).is_err() || p[..n] != q[..n] {
            return Ok(false);
        }
    }
}

pub fn same_tree(a: &Path, b: &Path, cancel: &AtomicBool) -> R<bool> {
    let (m, n) = (
        fs::symlink_metadata(a).map_err(explain)?,
        fs::symlink_metadata(b).map_err(explain)?,
    );
    if m.is_file() && n.is_file() {
        return same_file(a, b, cancel);
    }
    if !(m.is_dir() && n.is_dir()) {
        return Ok(false);
    }
    let names = |p: &Path| -> R<BTreeSet<_>> {
        fs::read_dir(p)
            .map_err(explain)?
            .map(|e| e.map(|e| e.file_name()).map_err(explain))
            .collect()
    };
    let left = names(a)?;
    if left != names(b)? {
        return Ok(false);
    }
    for name in left {
        if !same_tree(&a.join(&name), &b.join(&name), cancel)? {
            return Ok(false);
        }
    }
    Ok(true)
}

pub fn move_item(src: &Path, dst: &Path, cancel: &AtomicBool, bytes: &mut dyn FnMut(u64)) -> R<()> {
    match rename_noreplace(src, dst) {
        Ok(()) => Ok(()),
        Err(e) if e.raw_os_error() == Some(libc::EXDEV) => {
            copy_item(src, dst, cancel, bytes)?;
            if !same_tree(src, dst, cancel).unwrap_or(false) {
                return Err(
                    "La copia no se pudo verificar. El original sigue intacto; revisa el destino"
                        .into(),
                );
            }
            let removed = if src.is_dir() {
                fs::remove_dir_all(src)
            } else {
                fs::remove_file(src)
            };
            removed.map_err(|e| {
                format!(
                    "Se copió y verificó, pero no se pudo retirar el original: {}",
                    explain(e)
                )
            })
        }
        Err(e) => Err(explain(e)),
    }
}

#[derive(Serialize, Debug)]
pub struct Entry {
    pub name: String,
    pub path: String,
    pub kind: &'static str,
    pub size: u64,
    pub modified: u64,
}

pub fn secs(t: io::Result<std::time::SystemTime>) -> u64 {
    t.ok()
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

pub fn kind_of(m: &fs::Metadata) -> &'static str {
    if m.file_type().is_symlink() {
        "link"
    } else if m.is_dir() {
        "folder"
    } else if m.is_file() {
        "file"
    } else {
        "other"
    }
}

pub fn entry(p: &Path) -> Option<Entry> {
    let m = fs::symlink_metadata(p).ok()?;
    Some(Entry {
        name: p.file_name()?.to_str()?.to_owned(),
        path: p.to_str()?.to_owned(),
        kind: kind_of(&m),
        size: m.len(),
        modified: secs(m.modified()),
    })
}

#[derive(Serialize, Default, Debug)]
pub struct Outcome {
    pub done: usize,
    pub skipped: usize,
    pub errors: Vec<String>,
    pub cancelled: bool,
}

#[derive(Serialize, Clone)]
pub struct Progress {
    pub item: usize,
    pub items: usize,
    pub name: String,
    pub bytes: u64,
    pub total: u64,
}

fn size_of(p: &Path, cancel: &AtomicBool) -> u64 {
    if cancel.load(Ordering::Relaxed) {
        return 0;
    }
    match fs::symlink_metadata(p) {
        Ok(m) if m.is_dir() => fs::read_dir(p)
            .map(|it| it.flatten().map(|e| size_of(&e.path(), cancel)).sum())
            .unwrap_or(0),
        Ok(m) if m.is_file() => m.len(),
        _ => 0,
    }
}

/// Nombres de `paths` que ya existen en `destination`.
pub fn conflicts(roots: &Roots, paths: &[String], destination: &str) -> R<Vec<String>> {
    let dst = roots.dir(destination)?;
    Ok(paths
        .iter()
        .filter_map(|p| Path::new(p).file_name())
        .filter(|n| exists(&dst.join(n)))
        .map(|n| n.to_string_lossy().into_owned())
        .collect())
}

/// Copia o mueve cada elemento. Un fallo en uno no detiene ni oculta los demás.
/// `conflict`: "skip" omite los que chocan, "rename" les busca otro nombre y
/// cualquier otro valor los informa como error. Nunca se sobrescribe.
pub fn transfer(
    roots: &Roots,
    paths: &[String],
    destination: &str,
    cut: bool,
    conflict: &str,
    cancel: &AtomicBool,
    report: &mut dyn FnMut(Progress),
) -> R<Outcome> {
    let dst = roots.dir(destination)?;
    let mut out = Outcome::default();
    let total = paths.iter().map(|p| size_of(Path::new(p), cancel)).sum();
    let mut bytes = 0u64;
    for (i, raw) in paths.iter().enumerate() {
        if cancel.load(Ordering::Relaxed) {
            out.cancelled = true;
            break;
        }
        let label = Path::new(raw)
            .file_name()
            .map(|n| n.to_string_lossy().into_owned())
            .unwrap_or_else(|| raw.clone());
        let mut progress = Progress {
            item: i + 1,
            items: paths.len(),
            name: label.clone(),
            bytes,
            total,
        };
        report(progress.clone());
        let result = (|| -> R<bool> {
            let src = roots.mutable(raw)?;
            let name = src.file_name().ok_or("Sin nombre")?;
            let is_dir = src.is_dir();
            if is_dir && dst.starts_with(&src) {
                return Err("No se puede copiar o mover una carpeta dentro de sí misma".into());
            }
            if cut && src.parent() == Some(dst.as_path()) {
                return Ok(false);
            }
            let mut target = dst.join(name);
            if exists(&target) {
                match conflict {
                    "skip" => return Ok(false),
                    "rename" => target = unique(&dst, name, is_dir),
                    _ => return Err(TAKEN.into()),
                }
            }
            let mut on_bytes = |n: u64| {
                bytes += n;
                progress.bytes = bytes;
                report(progress.clone());
            };
            if cut {
                move_item(&src, &target, cancel, &mut on_bytes)?;
            } else {
                copy_item(&src, &target, cancel, &mut on_bytes)?;
            }
            Ok(true)
        })();
        match result {
            Ok(true) => out.done += 1,
            Ok(false) => out.skipped += 1,
            Err(e) if e == CANCELLED => {
                out.cancelled = true;
                break;
            }
            Err(e) => out.errors.push(format!("{label}: {e}")),
        }
    }
    Ok(out)
}

#[cfg(test)]
pub mod tests {
    use super::*;
    use std::os::unix::fs::symlink;

    pub struct Tmp(pub PathBuf);
    impl Tmp {
        pub fn new() -> Self {
            let p = staging_path(&env::temp_dir().canonicalize().unwrap());
            fs::create_dir(&p).unwrap();
            Tmp(p)
        }
        pub fn roots(&self) -> Roots {
            Roots::of([self.0.clone()])
        }
        pub fn file(&self, rel: &str, data: &[u8]) -> PathBuf {
            let p = self.0.join(rel);
            fs::create_dir_all(p.parent().unwrap()).unwrap();
            fs::write(&p, data).unwrap();
            p
        }
        pub fn s(&self, rel: &str) -> String {
            format!("{}/{rel}", self.0.display())
        }
    }
    impl Drop for Tmp {
        fn drop(&mut self) {
            let _ = fs::remove_dir_all(&self.0);
        }
    }

    fn run(t: &Tmp, paths: &[String], dst: &str, cut: bool, conflict: &str) -> Outcome {
        let cancel = AtomicBool::new(false);
        transfer(&t.roots(), paths, dst, cut, conflict, &cancel, &mut |_| {}).unwrap()
    }

    #[test]
    fn reject_invalid_names() {
        for s in ["", " ", ".", "..", "../a", "a/b", "a\0b"] {
            assert!(valid_name(s).is_err());
        }
        assert!(valid_name("Informe ñ 2026.txt").is_ok());
    }

    #[test]
    fn child_rejects_existing_name() {
        let t = Tmp::new();
        t.file("a", b"x");
        assert!(child(&t.0, "a").is_err());
        assert!(child(&t.0, "b").is_ok());
    }

    #[test]
    fn mutable_does_not_follow_links_with_trailing_slash() {
        let t = Tmp::new();
        t.file("real/dato", b"x");
        symlink(t.0.join("real"), t.0.join("enlace")).unwrap();
        for suffix in ["enlace", "enlace/", "enlace/.", "enlace//"] {
            assert!(t.roots().mutable(&t.s(suffix)).is_err(), "{suffix}");
        }
        assert!(t.roots().mutable(&t.s("real")).is_ok());
    }

    #[test]
    fn roots_and_outside_paths_are_protected() {
        let t = Tmp::new();
        let outside = Tmp::new();
        outside.file("ajeno", b"x");
        let r = t.roots();
        assert!(r.mutable(t.0.to_str().unwrap()).is_err());
        assert!(r.mutable(&outside.s("ajeno")).is_err());
        assert!(r.mutable(&t.s("../x")).is_err());
        symlink(&outside.0, t.0.join("salida")).unwrap();
        assert!(r.mutable(&t.s("salida/ajeno")).is_err());
        assert!(r.checked(&t.s("salida/ajeno")).is_err());
    }

    #[test]
    fn rename_never_replaces() {
        let t = Tmp::new();
        let a = t.file("a", b"origen");
        let b = t.file("b", b"destino");
        assert!(rename_noreplace(&a, &b).is_err());
        assert_eq!(fs::read(&b).unwrap(), b"destino");
        assert!(reserve_and_rename(&a, &b).is_err());
        assert_eq!(fs::read(&b).unwrap(), b"destino");
        reserve_and_rename(&a, &t.0.join("c")).unwrap();
        assert!(!exists(&a));
    }

    #[test]
    fn copy_does_not_overwrite() {
        let t = Tmp::new();
        let a = t.file("a", b"origen");
        let b = t.file("b", b"destino");
        let cancel = AtomicBool::new(false);
        assert!(copy_item(&a, &b, &cancel, &mut |_| {}).is_err());
        assert_eq!(fs::read(&b).unwrap(), b"destino");
        copy_item(&a, &t.0.join("c"), &cancel, &mut |_| {}).unwrap();
        assert_eq!(fs::read(t.0.join("c")).unwrap(), b"origen");
    }

    #[test]
    fn failed_copy_leaves_nothing_behind() {
        let t = Tmp::new();
        t.file("src/uno", b"1");
        symlink("/etc/hostname", t.0.join("src/enlace")).unwrap();
        let cancel = AtomicBool::new(false);
        assert!(copy_item(&t.0.join("src"), &t.0.join("dst"), &cancel, &mut |_| {}).is_err());
        let left: Vec<_> = fs::read_dir(&t.0).unwrap().collect();
        assert_eq!(left.len(), 1);
    }

    #[test]
    fn cancelled_copy_leaves_nothing_behind() {
        let t = Tmp::new();
        t.file("grande", &vec![7u8; 1024 * 1024]);
        let cancel = AtomicBool::new(false);
        let r = copy_item(
            &t.0.join("grande"),
            &t.0.join("copia"),
            &cancel,
            &mut |_| cancel.store(true, Ordering::Relaxed),
        );
        assert_eq!(r.unwrap_err(), CANCELLED);
        assert_eq!(fs::read_dir(&t.0).unwrap().count(), 1);
    }

    #[test]
    fn same_tree_detects_differences() {
        let t = Tmp::new();
        t.file("a/x/1", b"uno");
        t.file("b/x/1", b"uno");
        let cancel = AtomicBool::new(false);
        assert!(same_tree(&t.0.join("a"), &t.0.join("b"), &cancel).unwrap());
        t.file("b/x/1", b"dos");
        assert!(!same_tree(&t.0.join("a"), &t.0.join("b"), &cancel).unwrap());
        t.file("b/x/1", b"uno");
        t.file("a/nuevo", b"");
        assert!(!same_tree(&t.0.join("a"), &t.0.join("b"), &cancel).unwrap());
    }

    #[test]
    fn unique_names() {
        let t = Tmp::new();
        t.file("informe.txt", b"");
        t.file("informe (2).txt", b"");
        assert_eq!(
            unique(&t.0, OsStr::new("informe.txt"), false),
            t.0.join("informe (3).txt")
        );
        fs::create_dir(t.0.join("v1.2")).unwrap();
        assert_eq!(unique(&t.0, OsStr::new("v1.2"), true), t.0.join("v1.2 (2)"));
    }

    #[test]
    fn transfer_conflict_policies() {
        let t = Tmp::new();
        t.file("a/f.txt", b"nuevo");
        t.file("b/f.txt", b"previo");
        let p = vec![t.s("a/f.txt")];
        assert_eq!(run(&t, &p, &t.s("b"), false, "fail").errors.len(), 1);
        assert_eq!(run(&t, &p, &t.s("b"), true, "skip").skipped, 1);
        assert!(t.0.join("a/f.txt").exists());
        assert_eq!(run(&t, &p, &t.s("b"), true, "rename").done, 1);
        assert_eq!(fs::read(t.0.join("b/f.txt")).unwrap(), b"previo");
        assert_eq!(fs::read(t.0.join("b/f (2).txt")).unwrap(), b"nuevo");
    }

    #[test]
    fn transfer_reports_partial_results() {
        let t = Tmp::new();
        t.file("a/uno", b"1");
        fs::create_dir(t.0.join("b")).unwrap();
        let out = run(
            &t,
            &[t.s("a/no-existe"), t.s("a/uno")],
            &t.s("b"),
            false,
            "fail",
        );
        assert_eq!((out.done, out.errors.len()), (1, 1));
    }

    #[test]
    fn folder_cannot_enter_itself() {
        let t = Tmp::new();
        t.file("a/dentro/x", b"");
        let out = run(&t, &[t.s("a")], &t.s("a/dentro"), true, "rename");
        assert_eq!(out.errors.len(), 1);
        assert!(t.0.join("a/dentro/x").exists());
    }

    #[test]
    fn unicode_spaces_and_long_names() {
        let t = Tmp::new();
        let name = format!("año nuevo 日本 {}.txt", "x".repeat(180));
        t.file(&format!("a/{name}"), b"ok");
        fs::create_dir(t.0.join("b")).unwrap();
        assert_eq!(
            run(&t, &[t.s(&format!("a/{name}"))], &t.s("b"), false, "fail").done,
            1
        );
    }

    #[test]
    fn move_across_filesystems_when_available() {
        // /dev/shm suele ser otro sistema de archivos que /tmp; si no, es un rename normal.
        let shm = Path::new("/dev/shm");
        if !shm.is_dir() {
            return;
        }
        let t = Tmp::new();
        t.file("carpeta/a", b"contenido");
        let other = staging_path(shm);
        let cancel = AtomicBool::new(false);
        move_item(&t.0.join("carpeta"), &other, &cancel, &mut |_| {}).unwrap();
        assert_eq!(fs::read(other.join("a")).unwrap(), b"contenido");
        assert!(!exists(&t.0.join("carpeta")));
        discard(&other);
    }
}
