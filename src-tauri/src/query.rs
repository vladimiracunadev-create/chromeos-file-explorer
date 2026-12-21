//! Consultas de solo lectura: búsqueda, propiedades, tamaños, comparación,
//! vista previa y medidores.

use crate::fsops::{self, err, Entry, Roots, CANCELLED, R};
use serde::{Deserialize, Serialize};
use std::{
    collections::BTreeMap,
    ffi::CString,
    fs,
    io::Read,
    os::unix::{ffi::OsStrExt, fs::MetadataExt, fs::PermissionsExt},
    path::Path,
    sync::atomic::{AtomicBool, Ordering},
};

#[derive(Deserialize, Default)]
#[serde(default, rename_all = "camelCase")]
pub struct Filters {
    pub text: String,
    pub ext: String,
    pub kind: String,
    pub min_size: Option<u64>,
    pub max_size: Option<u64>,
    pub after: Option<u64>,
    pub before: Option<u64>,
}

impl Filters {
    fn matches(&self, e: &Entry, needle: &str, ext: &str) -> bool {
        let name = e.name.to_lowercase();
        if !needle.is_empty() && !name.contains(needle) {
            return false;
        }
        if !ext.is_empty() && !(e.kind == "file" && name.ends_with(&format!(".{ext}"))) {
            return false;
        }
        if !self.kind.is_empty() && self.kind != e.kind {
            return false;
        }
        if (self.min_size.is_some() || self.max_size.is_some()) && e.kind != "file" {
            return false;
        }
        self.min_size.is_none_or(|v| e.size >= v)
            && self.max_size.is_none_or(|v| e.size <= v)
            && self.after.is_none_or(|v| e.modified >= v)
            && self.before.is_none_or(|v| e.modified <= v)
    }
}

#[derive(Serialize)]
pub struct Found {
    pub entries: Vec<Entry>,
    pub scanned: usize,
    pub limited: bool,
    pub cancelled: bool,
}

pub fn search(
    roots: &Roots,
    path: &str,
    f: &Filters,
    hidden: bool,
    max_results: usize,
    max_scanned: usize,
    cancel: &AtomicBool,
    report: &mut dyn FnMut(usize),
) -> R<Found> {
    let needle = f.text.trim().to_lowercase();
    let ext = f.ext.trim().trim_start_matches('.').to_lowercase();
    let mut out = Found {
        entries: vec![],
        scanned: 0,
        limited: false,
        cancelled: false,
    };
    let mut stack = vec![roots.dir(path)?];
    'walk: while let Some(dir) = stack.pop() {
        let Ok(items) = fs::read_dir(dir) else {
            continue;
        };
        for item in items.flatten() {
            if cancel.load(Ordering::Relaxed) {
                out.cancelled = true;
                break 'walk;
            }
            if out.scanned >= max_scanned || out.entries.len() >= max_results {
                out.limited = true;
                break 'walk;
            }
            out.scanned += 1;
            if out.scanned.is_multiple_of(2000) {
                report(out.scanned);
            }
            if !hidden && item.file_name().as_bytes().starts_with(b".") {
                continue;
            }
            let Some(e) = fsops::entry(&item.path()) else {
                continue;
            };
            if e.kind == "folder" {
                stack.push(item.path());
            }
            if f.matches(&e, &needle, &ext) {
                out.entries.push(e);
            }
        }
    }
    Ok(out)
}

#[derive(Serialize)]
pub struct Properties {
    #[serde(flatten)]
    pub entry: Entry,
    pub created: u64,
    pub mode: String,
    pub owner: String,
    pub group: String,
    pub allocated: u64,
}

fn name_for_id(file: &str, id: u32) -> String {
    let found = fs::read_to_string(file).ok().and_then(|text| {
        text.lines().find_map(|line| {
            let mut f = line.split(':');
            let name = f.next()?;
            (f.nth(1)?.parse::<u32>().ok()? == id).then(|| name.to_owned())
        })
    });
    found.unwrap_or_else(|| id.to_string())
}

pub fn mode_text(mode: u32) -> String {
    let mut s = String::new();
    for shift in [6, 3, 0] {
        let bits = mode >> shift;
        s.push(if bits & 4 != 0 { 'r' } else { '-' });
        s.push(if bits & 2 != 0 { 'w' } else { '-' });
        s.push(if bits & 1 != 0 { 'x' } else { '-' });
    }
    format!("{s} ({:o})", mode & 0o777)
}

pub fn properties(roots: &Roots, path: &str) -> R<Properties> {
    let p = roots.checked(path)?;
    let m = fs::symlink_metadata(&p).map_err(err)?;
    Ok(Properties {
        entry: fsops::entry(&p).ok_or("No se pudieron leer propiedades")?,
        created: fsops::secs(m.created()),
        mode: mode_text(m.permissions().mode()),
        owner: name_for_id("/etc/passwd", m.uid()),
        group: name_for_id("/etc/group", m.gid()),
        allocated: m.blocks() * 512,
    })
}

#[derive(Serialize, Default)]
pub struct FolderSize {
    pub files: usize,
    pub folders: usize,
    pub bytes: u64,
    pub limited: bool,
}

pub fn folder_size(roots: &Roots, path: &str, cancel: &AtomicBool) -> R<FolderSize> {
    let mut out = FolderSize::default();
    let mut stack = vec![roots.dir(path)?];
    while let Some(dir) = stack.pop() {
        let Ok(items) = fs::read_dir(dir) else {
            continue;
        };
        for item in items.flatten() {
            if cancel.load(Ordering::Relaxed) {
                return Err(CANCELLED.into());
            }
            if out.files + out.folders >= 500_000 {
                out.limited = true;
                return Ok(out);
            }
            let Ok(m) = item.metadata() else { continue };
            if m.is_dir() {
                out.folders += 1;
                stack.push(item.path());
            } else {
                out.files += 1;
                if m.is_file() {
                    out.bytes += m.len();
                }
            }
        }
    }
    Ok(out)
}

#[derive(Serialize, Debug)]
pub struct Difference {
    pub name: String,
    pub status: &'static str,
}

/// Compara el primer nivel de dos carpetas. Con `contents`, además compara
/// byte a byte los archivos que tienen el mismo tamaño.
pub fn compare(
    roots: &Roots,
    left: &str,
    right: &str,
    contents: bool,
    cancel: &AtomicBool,
) -> R<Vec<Difference>> {
    let read = |path: &str| -> R<BTreeMap<String, Entry>> {
        let mut map = BTreeMap::new();
        for item in fs::read_dir(roots.dir(path)?).map_err(err)? {
            if let Some(e) = fsops::entry(&item.map_err(err)?.path()) {
                if map.len() >= 10_000 {
                    return Err("La carpeta supera los 10.000 elementos".into());
                }
                map.insert(e.name.clone(), e);
            }
        }
        Ok(map)
    };
    let (a, mut b) = (read(left)?, read(right)?);
    let mut out = vec![];
    for (name, x) in a {
        let status = match b.remove(&name) {
            None => "left",
            Some(y) if x.kind != y.kind => "type",
            Some(_) if x.kind != "file" => "both",
            Some(y) if x.size != y.size => "size",
            Some(y) if contents => {
                if fsops::same_file(Path::new(&x.path), Path::new(&y.path), cancel)? {
                    "identical"
                } else {
                    "content"
                }
            }
            Some(y) if x.modified != y.modified => "date",
            Some(_) => "same",
        };
        out.push(Difference { name, status });
    }
    out.extend(b.into_keys().map(|name| Difference {
        name,
        status: "right",
    }));
    Ok(out)
}

/// Bytes iniciales de un archivo normal, con tope.
pub fn read_head(roots: &Roots, path: &str, max: u64) -> R<Vec<u8>> {
    let p = roots.checked(path)?;
    let file = fsops::open_nofollow(&p).map_err(err)?;
    if !file.metadata().map_err(err)?.is_file() {
        return Err("No es un archivo normal".into());
    }
    let mut data = Vec::new();
    file.take(max.min(32 * 1024 * 1024))
        .read_to_end(&mut data)
        .map_err(err)?;
    Ok(data)
}

#[derive(Serialize)]
pub struct Meters {
    pub mem_used: u64,
    pub mem_total: u64,
    pub disk_used: u64,
    pub disk_total: u64,
}

pub fn parse_meminfo(text: &str) -> (u64, u64) {
    let get = |key: &str| {
        text.lines()
            .find_map(|l| l.strip_prefix(key)?.split_whitespace().next()?.parse().ok())
            .unwrap_or(0u64)
            * 1024
    };
    let total = get("MemTotal:");
    (total.saturating_sub(get("MemAvailable:")), total)
}

pub fn parse_available(text: &str) -> Option<u64> {
    let line = text.lines().find_map(|l| l.strip_prefix("MemAvailable:"))?;
    Some(line.split_whitespace().next()?.parse::<u64>().ok()? * 1024)
}

/// (bytes usados, bytes totales, bytes disponibles para el usuario)
pub fn disk(p: &Path) -> (u64, u64, u64) {
    let Ok(c) = CString::new(p.as_os_str().as_bytes()) else {
        return (0, 0, 0);
    };
    // SAFETY: `c` termina en NUL y `s` es una estructura válida para escribir.
    let mut s: libc::statvfs = unsafe { std::mem::zeroed() };
    if unsafe { libc::statvfs(c.as_ptr(), &mut s) } != 0 {
        return (0, 0, 0);
    }
    let block = s.f_frsize as u64;
    (
        (s.f_blocks as u64).saturating_sub(s.f_bfree as u64) * block,
        s.f_blocks as u64 * block,
        s.f_bavail as u64 * block,
    )
}

pub fn meters(roots: &Roots, path: &str) -> R<Meters> {
    let (mem_used, mem_total) =
        parse_meminfo(&fs::read_to_string("/proc/meminfo").unwrap_or_default());
    let (disk_used, disk_total, _) = disk(&roots.dir(path)?);
    Ok(Meters {
        mem_used,
        mem_total,
        disk_used,
        disk_total,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::fsops::tests::Tmp;

    fn find(t: &Tmp, f: Filters, max: usize) -> Found {
        let cancel = AtomicBool::new(false);
        search(
            &t.roots(),
            t.0.to_str().unwrap(),
            &f,
            false,
            max,
            50_000,
            &cancel,
            &mut |_| {},
        )
        .unwrap()
    }

    #[test]
    fn search_filters() {
        let t = Tmp::new();
        t.file("sub/Informe.PDF", &[0; 100]);
        t.file("sub/informe.txt", &[0; 5]);
        t.file(".oculto/informe.txt", &[0; 5]);
        let f = |text: &str, ext: &str, min| Filters {
            text: text.into(),
            ext: ext.into(),
            min_size: min,
            ..Default::default()
        };
        assert_eq!(find(&t, f("informe", "", None), 100).entries.len(), 2);
        assert_eq!(find(&t, f("", "pdf", None), 100).entries.len(), 1);
        assert_eq!(find(&t, f("informe", "", Some(50)), 100).entries.len(), 1);
        assert!(find(&t, f("informe", "", None), 1).limited);
    }

    #[test]
    fn search_can_be_cancelled() {
        let t = Tmp::new();
        t.file("a", b"");
        let cancel = AtomicBool::new(true);
        let r = search(
            &t.roots(),
            t.0.to_str().unwrap(),
            &Filters::default(),
            false,
            10,
            10,
            &cancel,
            &mut |_| {},
        )
        .unwrap();
        assert!(r.cancelled);
    }

    #[test]
    fn folder_size_counts() {
        let t = Tmp::new();
        t.file("a/uno", &[0; 10]);
        t.file("a/b/dos", &[0; 20]);
        let s = folder_size(&t.roots(), &t.s("a"), &AtomicBool::new(false)).unwrap();
        assert_eq!((s.files, s.folders, s.bytes), (2, 1, 30));
    }

    #[test]
    fn compare_classifies() {
        let t = Tmp::new();
        t.file("a/solo", b"");
        t.file("b/otro", b"");
        t.file("a/x", b"123");
        t.file("b/x", b"124");
        t.file("a/y", b"1");
        t.file("b/y", b"12");
        let r = compare(
            &t.roots(),
            &t.s("a"),
            &t.s("b"),
            true,
            &AtomicBool::new(false),
        )
        .unwrap();
        let got: Vec<_> = r.iter().map(|d| (d.name.as_str(), d.status)).collect();
        assert_eq!(
            got,
            [
                ("solo", "left"),
                ("x", "content"),
                ("y", "size"),
                ("otro", "right")
            ]
        );
    }

    #[test]
    fn preview_is_bounded_and_confined() {
        let t = Tmp::new();
        t.file("grande", &[1; 5000]);
        assert_eq!(
            read_head(&t.roots(), &t.s("grande"), 100).unwrap().len(),
            100
        );
        assert!(read_head(&t.roots(), "/etc/hostname", 100).is_err());
    }

    #[test]
    fn meminfo() {
        let (used, total) = parse_meminfo("MemTotal:  1000 kB\nMemAvailable:  400 kB\n");
        assert_eq!((used, total), (600 * 1024, 1000 * 1024));
        assert_eq!(parse_available("MemAvailable:  400 kB\n"), Some(400 * 1024));
        assert_eq!(parse_available("sin datos"), None);
    }

    #[test]
    fn permissions_text() {
        assert_eq!(mode_text(0o100644), "rw-r--r-- (644)");
    }
}
