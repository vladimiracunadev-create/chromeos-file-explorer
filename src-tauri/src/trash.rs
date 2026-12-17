//! Papelera de Linux (especificación freedesktop.org). Se envía con `gio` y se
//! lista y restaura leyendo la papelera personal. No hay borrado permanente.

use crate::fsops::{self, err, Roots, R};
use serde::Serialize;
use std::{
    env, fs,
    path::{Path, PathBuf},
    process::Command,
    sync::atomic::AtomicBool,
};

pub fn send(roots: &Roots, path: &str) -> R<()> {
    let p = roots.mutable(path)?;
    let status = Command::new("gio")
        .arg("trash")
        .arg("--")
        .arg(p)
        .status()
        .map_err(err)?;
    if status.success() {
        Ok(())
    } else {
        Err("La papelera no está disponible en esta unidad; no se eliminó permanentemente".into())
    }
}

pub fn location() -> R<PathBuf> {
    let base = match env::var_os("XDG_DATA_HOME").map(PathBuf::from) {
        Some(p) if p.is_absolute() => p,
        _ => fsops::home()?.join(".local/share"),
    };
    Ok(base.join("Trash"))
}

#[derive(Serialize, Debug)]
pub struct Trashed {
    pub id: String,
    pub name: String,
    pub original: String,
    pub deleted: String,
    pub kind: &'static str,
}

fn decode(value: &str) -> Option<String> {
    let b = value.as_bytes();
    let mut out = Vec::with_capacity(b.len());
    let mut i = 0;
    while i < b.len() {
        if b[i] == b'%' {
            let hex = std::str::from_utf8(b.get(i + 1..i + 3)?).ok()?;
            out.push(u8::from_str_radix(hex, 16).ok()?);
            i += 3;
        } else {
            out.push(b[i]);
            i += 1;
        }
    }
    String::from_utf8(out).ok()
}

fn read_info(trash: &Path, id: &str) -> Option<Trashed> {
    let text = fs::read_to_string(trash.join("info").join(format!("{id}.trashinfo"))).ok()?;
    let field = |key: &str| text.lines().find_map(|l| l.strip_prefix(key));
    let original = decode(field("Path=")?)?;
    if !original.starts_with('/') {
        return None;
    }
    let m = fs::symlink_metadata(trash.join("files").join(id)).ok()?;
    Some(Trashed {
        id: id.to_owned(),
        name: Path::new(&original).file_name()?.to_str()?.to_owned(),
        deleted: field("DeletionDate=").unwrap_or("").to_owned(),
        original,
        kind: fsops::kind_of(&m),
    })
}

pub fn list(trash: &Path) -> Vec<Trashed> {
    let Ok(items) = fs::read_dir(trash.join("info")) else {
        return vec![];
    };
    let mut out: Vec<_> = items
        .flatten()
        .filter_map(|i| {
            let name = i.file_name().into_string().ok()?;
            read_info(trash, name.strip_suffix(".trashinfo")?)
        })
        .take(10_000)
        .collect();
    out.sort_by(|a, b| b.deleted.cmp(&a.deleted));
    out
}

/// Devuelve la ruta final. Si el nombre ya está ocupado se restaura con otro.
pub fn restore(roots: &Roots, trash: &Path, id: &str, destination: Option<&str>) -> R<String> {
    fsops::valid_name(id)?;
    let item = read_info(trash, id).ok_or("Ese elemento ya no está en la papelera")?;
    if item.kind == "link" {
        return Err("Enlace simbólico: restáuralo desde Terminal".into());
    }
    let original = Path::new(&item.original);
    let folder = match destination {
        Some(d) => roots.dir(d)?,
        None => {
            let parent = original.parent().and_then(Path::to_str).unwrap_or("/");
            roots.dir(parent).map_err(|_| {
                "La carpeta original ya no existe o no está autorizada. Elige otra ubicación"
                    .to_string()
            })?
        }
    };
    let name = original.file_name().ok_or("Sin nombre")?;
    let target = fsops::unique(&folder, name, item.kind == "folder");
    fsops::move_item(
        &trash.join("files").join(id),
        &target,
        &AtomicBool::new(false),
        &mut |_| {},
    )?;
    let _ = fs::remove_file(trash.join("info").join(format!("{id}.trashinfo")));
    Ok(target.to_string_lossy().into_owned())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::fsops::tests::Tmp;

    fn put(t: &Tmp, id: &str, original: &str) {
        t.file(&format!("Trash/files/{id}"), b"en papelera");
        t.file(
            &format!("Trash/info/{id}.trashinfo"),
            format!("[Trash Info]\nPath={original}\nDeletionDate=2026-12-17T10:00:00\n").as_bytes(),
        );
    }

    #[test]
    fn list_and_restore() {
        let t = Tmp::new();
        std::fs::create_dir(t.0.join("docs")).unwrap();
        put(&t, "a.txt", &t.s("docs/a%20%C3%B1.txt"));
        let trash = t.0.join("Trash");
        assert_eq!(list(&trash)[0].name, "a ñ.txt");
        let out = restore(&t.roots(), &trash, "a.txt", None).unwrap();
        assert_eq!(out, t.s("docs/a ñ.txt"));
        assert!(list(&trash).is_empty());
    }

    #[test]
    fn restore_does_not_overwrite() {
        let t = Tmp::new();
        t.file("docs/a.txt", b"actual");
        put(&t, "a.txt", &t.s("docs/a.txt"));
        let out = restore(&t.roots(), &t.0.join("Trash"), "a.txt", None).unwrap();
        assert_eq!(out, t.s("docs/a (2).txt"));
        assert_eq!(fs::read(t.0.join("docs/a.txt")).unwrap(), b"actual");
    }

    #[test]
    fn restore_outside_roots_is_refused() {
        let t = Tmp::new();
        put(&t, "x", "/etc/x");
        assert!(restore(&t.roots(), &t.0.join("Trash"), "x", None).is_err());
        assert!(restore(&t.roots(), &t.0.join("Trash"), "../x", None).is_err());
    }
}
