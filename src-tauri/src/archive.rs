//! ZIP, TAR, TAR.GZ/TGZ y GZ. Toda extracción ocurre en una carpeta temporal
//! propia, con límites de tamaño y de entradas, y solo recibe su nombre
//! definitivo si terminó entera.

use crate::fsops::{self, err, explain, Roots, CANCELLED, R};
use serde::Serialize;
use std::{
    ffi::OsStr,
    fs,
    io::{self, Read, Write},
    path::{Component, Path, PathBuf},
    sync::atomic::{AtomicBool, Ordering},
};

const MAX_ENTRIES: usize = 100_000;
const MAX_BYTES: u64 = 8 * 1024 * 1024 * 1024;
const LIST_LIMIT: usize = 5_000;

#[derive(PartialEq, Debug)]
enum Format {
    Zip,
    Tar,
    TarGz,
    Gz,
}

fn detect(p: &Path) -> R<(Format, String)> {
    let name = p.file_name().and_then(OsStr::to_str).unwrap_or("");
    let lower = name.to_ascii_lowercase();
    for (suffix, f) in [
        (".tar.gz", Format::TarGz),
        (".tgz", Format::TarGz),
        (".tar", Format::Tar),
        (".zip", Format::Zip),
        (".gz", Format::Gz),
    ] {
        if lower.ends_with(suffix) && lower.len() > suffix.len() {
            return Ok((f, name[..name.len() - suffix.len()].to_owned()));
        }
    }
    Err("Formato no admitido (se admiten ZIP, TAR, TAR.GZ, TGZ y GZ)".into())
}

/// Ruta relativa segura de una entrada, o error si intenta salir del destino.
fn safe(name: &Path) -> R<PathBuf> {
    let mut out = PathBuf::new();
    for c in name.components() {
        match c {
            Component::Normal(part) => out.push(part),
            Component::CurDir => {}
            _ => {
                return Err(format!(
                    "Entrada peligrosa en el archivo: {}",
                    name.display()
                ))
            }
        }
    }
    Ok(out)
}

#[derive(Serialize)]
pub struct Item {
    pub name: String,
    pub size: u64,
    pub folder: bool,
}

pub fn list(roots: &Roots, path: &str) -> R<Vec<Item>> {
    let p = roots.checked(path)?;
    let (format, stem) = detect(&p)?;
    let file = fsops::open_nofollow(&p).map_err(explain)?;
    let mut out = vec![];
    let tar = |reader: &mut dyn Read, out: &mut Vec<Item>| -> R<()> {
        // Listar un .tar.gz obliga a descomprimirlo: también se acota.
        let mut archive = tar::Archive::new(reader.take(MAX_BYTES));
        for e in archive.entries().map_err(err)?.take(LIST_LIMIT) {
            let e = e.map_err(err)?;
            out.push(Item {
                name: e.path().map_err(err)?.to_string_lossy().into_owned(),
                size: e.size(),
                folder: e.header().entry_type().is_dir(),
            });
        }
        Ok(())
    };
    match format {
        Format::Zip => {
            let mut zip = zip::ZipArchive::new(file).map_err(err)?;
            for i in 0..zip.len().min(LIST_LIMIT) {
                let e = zip.by_index_raw(i).map_err(err)?;
                out.push(Item {
                    name: e.name().map_err(err)?.into_owned(),
                    size: e.size(),
                    folder: e.is_dir(),
                });
            }
        }
        Format::Tar => tar(&mut io::BufReader::new(file), &mut out)?,
        Format::TarGz => tar(&mut flate2::read::MultiGzDecoder::new(file), &mut out)?,
        Format::Gz => out.push(Item {
            name: stem,
            size: 0,
            folder: false,
        }),
    }
    Ok(out)
}

struct Sink<'a> {
    root: &'a Path,
    left: u64,
    entries: usize,
    cancel: &'a AtomicBool,
}

impl Sink<'_> {
    fn put(&mut self, name: &Path, folder: bool, data: &mut dyn Read) -> R<()> {
        self.entries += 1;
        if self.entries > MAX_ENTRIES {
            return Err("El archivo contiene demasiadas entradas".into());
        }
        let rel = safe(name)?;
        if rel.as_os_str().is_empty() {
            return Ok(());
        }
        let target = self.root.join(rel);
        if folder {
            return fs::create_dir_all(&target).map_err(explain);
        }
        fs::create_dir_all(target.parent().ok_or("Entrada sin carpeta")?).map_err(explain)?;
        let mut output = fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&target)
            .map_err(explain)?;
        let mut buf = vec![0u8; 128 * 1024];
        loop {
            if self.cancel.load(Ordering::Relaxed) {
                return Err(CANCELLED.into());
            }
            let n = data.read(&mut buf).map_err(err)?;
            if n == 0 {
                return Ok(());
            }
            // Se cuentan los bytes reales, no los que declara la cabecera.
            self.left = self.left.checked_sub(n as u64).ok_or(
                "La descompresión supera el límite permitido (posible bomba o falta de espacio)",
            )?;
            output.write_all(&buf[..n]).map_err(explain)?;
        }
    }

    fn tar(&mut self, reader: impl Read) -> R<()> {
        let mut archive = tar::Archive::new(reader);
        for e in archive.entries().map_err(err)? {
            let mut e = e.map_err(err)?;
            let kind = e.header().entry_type();
            let name = e.path().map_err(err)?.into_owned();
            if kind.is_pax_global_extensions() {
                continue;
            }
            if !(kind.is_file() || kind.is_dir()) {
                return Err(format!(
                    "El archivo contiene un enlace o archivo especial: {}",
                    name.display()
                ));
            }
            self.put(&name, kind.is_dir(), &mut e)?;
        }
        Ok(())
    }
}

/// Extrae en una carpeta nueva dentro de `destination` y devuelve su ruta.
pub fn extract(roots: &Roots, path: &str, destination: &str, cancel: &AtomicBool) -> R<String> {
    let free = crate::query::disk(&roots.dir(destination)?).2;
    let reserve = 128 * 1024 * 1024;
    extract_limited(
        roots,
        path,
        destination,
        MAX_BYTES.min(free.saturating_sub(reserve)),
        cancel,
    )
}

fn extract_limited(
    roots: &Roots,
    path: &str,
    destination: &str,
    limit: u64,
    cancel: &AtomicBool,
) -> R<String> {
    let p = roots.checked(path)?;
    let dst = roots.dir(destination)?;
    let (format, stem) = detect(&p)?;
    let file = fsops::open_nofollow(&p).map_err(explain)?;
    let staging = fsops::staging_path(&dst);
    fs::create_dir(&staging).map_err(explain)?;
    let mut sink = Sink {
        root: &staging,
        left: limit,
        entries: 0,
        cancel,
    };
    let filled = (|| -> R<()> {
        match format {
            Format::Zip => {
                let mut zip = zip::ZipArchive::new(file).map_err(err)?;
                for i in 0..zip.len() {
                    let mut e = zip.by_index(i).map_err(err)?;
                    if e.is_symlink() {
                        let name = e.name().map_err(err)?;
                        return Err(format!("El archivo contiene un enlace: {name}"));
                    }
                    let name = PathBuf::from(e.name().map_err(err)?.as_ref());
                    let folder = e.is_dir();
                    sink.put(&name, folder, &mut e)?;
                }
                Ok(())
            }
            Format::Tar => sink.tar(io::BufReader::new(file)),
            Format::TarGz => sink.tar(flate2::read::MultiGzDecoder::new(file)),
            Format::Gz => sink.put(
                Path::new(&stem),
                false,
                &mut flate2::read::MultiGzDecoder::new(file),
            ),
        }
    })();
    let target = fsops::unique(&dst, OsStr::new(&stem), true);
    let done = filled.and_then(|_| fsops::rename_noreplace(&staging, &target).map_err(explain));
    if let Err(e) = done {
        fsops::discard(&staging);
        return Err(e);
    }
    Ok(target.to_string_lossy().into_owned())
}

/// Crea un ZIP nuevo en `destination`. Si el nombre existe, usa otro.
pub fn create(
    roots: &Roots,
    paths: &[String],
    destination: &str,
    name: &str,
    cancel: &AtomicBool,
) -> R<String> {
    fsops::valid_name(name)?;
    let dst = roots.dir(destination)?;
    let name = if name.to_ascii_lowercase().ends_with(".zip") {
        name.to_owned()
    } else {
        format!("{name}.zip")
    };
    let sources = paths
        .iter()
        .map(|p| roots.mutable(p))
        .collect::<R<Vec<_>>>()?;
    let staging = fsops::staging_path(&dst);
    let file = fs::OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(&staging)
        .map_err(explain)?;
    let options = zip::write::SimpleFileOptions::default()
        .compression_method(zip::CompressionMethod::Deflated)
        .large_file(true);
    let mut zip = zip::ZipWriter::new(file);
    fn add(
        zip: &mut zip::ZipWriter<fs::File>,
        options: zip::write::SimpleFileOptions,
        src: &Path,
        rel: &str,
        skip: &Path,
        cancel: &AtomicBool,
    ) -> R<()> {
        if cancel.load(Ordering::Relaxed) {
            return Err(CANCELLED.into());
        }
        if src == skip {
            return Ok(());
        }
        let m = fs::symlink_metadata(src).map_err(explain)?;
        if m.is_dir() {
            zip.add_directory(rel, options).map_err(err)?;
            for item in fs::read_dir(src).map_err(explain)? {
                let item = item.map_err(explain)?;
                let child = item
                    .file_name()
                    .into_string()
                    .map_err(|_| "Nombre de archivo no válido en UTF-8".to_string())?;
                add(
                    zip,
                    options,
                    &item.path(),
                    &format!("{rel}/{child}"),
                    skip,
                    cancel,
                )?;
            }
        } else if m.is_file() {
            zip.start_file(rel, options).map_err(err)?;
            io::copy(&mut fsops::open_nofollow(src).map_err(explain)?, zip).map_err(explain)?;
        } else {
            return Err(format!(
                "No se comprimen enlaces ni archivos especiales: {rel}"
            ));
        }
        Ok(())
    }
    let filled = sources
        .iter()
        .try_for_each(|src| {
            let rel = src
                .file_name()
                .and_then(OsStr::to_str)
                .ok_or("Nombre de archivo no válido en UTF-8".to_string())?;
            add(&mut zip, options, src, rel, &staging, cancel)
        })
        .and_then(|_| zip.finish().map(|_| ()).map_err(err));
    let target = fsops::unique(&dst, OsStr::new(&name), false);
    let done = filled.and_then(|_| fsops::rename_noreplace(&staging, &target).map_err(explain));
    if let Err(e) = done {
        fsops::discard(&staging);
        return Err(e);
    }
    Ok(target.to_string_lossy().into_owned())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::fsops::tests::Tmp;

    fn zip_with(t: &Tmp, name: &str, data: &[u8]) -> String {
        let f = fs::File::create(t.0.join("malo.zip")).unwrap();
        let mut z = zip::ZipWriter::new(f);
        z.start_file(name, zip::write::SimpleFileOptions::default())
            .unwrap();
        z.write_all(data).unwrap();
        z.finish().unwrap();
        t.s("malo.zip")
    }

    fn open(t: &Tmp, path: &str, limit: u64) -> R<String> {
        extract_limited(
            &t.roots(),
            path,
            t.0.to_str().unwrap(),
            limit,
            &AtomicBool::new(false),
        )
    }

    #[test]
    fn roundtrip() {
        let t = Tmp::new();
        t.file("datos/uno.txt", b"hola");
        t.file("datos/sub/dos.txt", b"chao");
        let out = create(
            &t.roots(),
            &[t.s("datos")],
            t.0.to_str().unwrap(),
            "copia",
            &AtomicBool::new(false),
        )
        .unwrap();
        assert!(out.ends_with("copia.zip"));
        assert!(list(&t.roots(), &out)
            .unwrap()
            .iter()
            .any(|i| i.name == "datos/sub/dos.txt"));
        let dir = open(&t, &out, 1000).unwrap();
        assert_eq!(
            fs::read(Path::new(&dir).join("datos/uno.txt")).unwrap(),
            b"hola"
        );
    }

    #[test]
    fn zip_slip_is_rejected() {
        let t = Tmp::new();
        for name in ["../fuera.txt", "/tmp/absoluta.txt", "a/../../fuera.txt"] {
            let p = zip_with(&t, name, b"x");
            assert!(open(&t, &p, 1000).is_err(), "{name}");
            assert_eq!(fs::read_dir(&t.0).unwrap().count(), 1);
        }
    }

    #[test]
    fn bomb_is_stopped_and_cleaned() {
        let t = Tmp::new();
        let p = zip_with(&t, "ceros", &vec![0u8; 2_000_000]);
        assert!(open(&t, &p, 100_000).is_err());
        assert_eq!(fs::read_dir(&t.0).unwrap().count(), 1);
    }

    #[test]
    fn damaged_archive() {
        let t = Tmp::new();
        t.file("roto.zip", b"esto no es un zip");
        assert!(open(&t, &t.s("roto.zip"), 1000).is_err());
    }

    #[test]
    fn tar_links_are_rejected() {
        let t = Tmp::new();
        let mut b = tar::Builder::new(fs::File::create(t.0.join("malo.tar")).unwrap());
        let mut h = tar::Header::new_gnu();
        h.set_entry_type(tar::EntryType::Symlink);
        h.set_size(0);
        b.append_link(&mut h, "enlace", "/etc").unwrap();
        b.finish().unwrap();
        assert!(open(&t, &t.s("malo.tar"), 1000).is_err());
    }

    #[test]
    fn gz_single_file() {
        let t = Tmp::new();
        let f = fs::File::create(t.0.join("nota.txt.gz")).unwrap();
        let mut e = flate2::write::GzEncoder::new(f, flate2::Compression::default());
        e.write_all(b"hola").unwrap();
        e.finish().unwrap();
        let dir = open(&t, &t.s("nota.txt.gz"), 1000).unwrap();
        // La carpeta creada evita chocar con un «nota.txt» existente.
        assert_eq!(fs::read(Path::new(&dir).join("nota.txt")).unwrap(), b"hola");
    }
}
