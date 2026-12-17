//! `chromeos-file-explorer actualizar`: cierra la aplicación, instala un .deb
//! de este mismo producto con APT y la vuelve a abrir.

use crate::fsops::{self, err, R};
use std::{
    fs,
    os::unix::{fs::MetadataExt, process::CommandExt},
    path::{Path, PathBuf},
    process::{Command, Stdio},
    thread,
    time::{Duration, SystemTime},
};

const PACKAGE: &str = "chrome-os-file-explorer";
const BINARY: &str = "/usr/bin/chromeos-file-explorer";

fn is_candidate(name: &str) -> bool {
    let lower = name.to_ascii_lowercase();
    lower.ends_with(".deb")
        && (lower.starts_with("chromeos-file-explorer_")
            || lower.starts_with("chromeos file explorer_"))
}

fn newest_in(folders: &[PathBuf]) -> Option<PathBuf> {
    folders
        .iter()
        .filter_map(|d| fs::read_dir(d).ok())
        .flat_map(|items| items.flatten())
        .filter(|e| e.file_name().to_str().is_some_and(is_candidate))
        .filter_map(|e| {
            let m = e.metadata().ok()?;
            m.is_file()
                .then(|| (m.modified().unwrap_or(SystemTime::UNIX_EPOCH), e.path()))
        })
        .max()
        .map(|(_, p)| p)
}

fn field(deb: &Path, name: &str) -> R<String> {
    let out = Command::new("dpkg-deb")
        .arg("-f")
        .arg(deb)
        .arg(name)
        .output()
        .map_err(err)?;
    if !out.status.success() {
        return Err(format!("{} no es un paquete .deb válido", deb.display()));
    }
    Ok(String::from_utf8_lossy(&out.stdout).trim().to_owned())
}

/// Procesos de la ventana instalada (sin contar este mismo comando).
fn running() -> Vec<i32> {
    let me = std::process::id() as i32;
    let Ok(items) = fs::read_dir("/proc") else {
        return vec![];
    };
    items
        .flatten()
        .filter_map(|e| e.file_name().to_str()?.parse::<i32>().ok())
        .filter(|pid| *pid != me)
        .filter(|pid| {
            let cmd = fs::read(format!("/proc/{pid}/cmdline")).unwrap_or_default();
            let args: Vec<_> = cmd.split(|b| *b == 0).filter(|a| !a.is_empty()).collect();
            args.len() == 1
                && Path::new(String::from_utf8_lossy(args[0]).as_ref())
                    .file_name()
                    .is_some_and(|n| n == "chromeos-file-explorer")
        })
        .collect()
}

fn close() {
    let pids = running();
    for pid in &pids {
        // SAFETY: kill solo envía una señal a un pid; no toca memoria.
        unsafe { libc::kill(*pid, libc::SIGTERM) };
    }
    for _ in 0..50 {
        if running().is_empty() {
            return;
        }
        thread::sleep(Duration::from_millis(100));
    }
}

fn reopen() {
    let started = Command::new(BINARY)
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .process_group(0)
        .spawn();
    if let Err(e) = started {
        eprintln!("No se pudo reabrir la aplicación: {e}");
    }
}

pub fn run(args: &[String]) -> R<()> {
    let open_after = !args.iter().any(|a| a == "--sin-abrir");
    let deb = match args.iter().find(|a| !a.starts_with("--")) {
        Some(path) => {
            fs::canonicalize(path).map_err(|e| format!("{path}: {}", fsops::explain(e)))?
        }
        None => {
            let mut folders = vec![std::env::current_dir().map_err(err)?];
            if let Ok(h) = fsops::home() {
                folders.push(h.join("Downloads"));
                folders.push(h.join("Descargas"));
            }
            folders.push("/mnt/chromeos/MyFiles/Downloads".into());
            newest_in(&folders).ok_or(
                "No encontré ningún chromeos-file-explorer_*.deb en esta carpeta ni en Descargas. \
                 Indica la ruta: chromeos-file-explorer actualizar ruta/al/archivo.deb",
            )?
        }
    };
    // Todo lo que puede fallar se comprueba antes de cerrar nada.
    if field(&deb, "Package")? != PACKAGE {
        return Err(format!(
            "{} no es un paquete de ChromeOS File Explorer. No se instaló nada",
            deb.display()
        ));
    }
    let version = field(&deb, "Version")?;
    println!("Paquete: {} (versión {version})", deb.display());
    let root = fs::metadata("/proc/self")
        .map(|m| m.uid() == 0)
        .unwrap_or(false);
    if !root {
        let ok = Command::new("sudo").arg("-v").status().map_err(err)?;
        if !ok.success() {
            return Err("APT necesita permisos de administrador. No se cambió nada".into());
        }
    }
    println!("1/3 Cerrando la aplicación…");
    close();
    println!("2/3 Instalando…");
    let mut apt = Command::new(if root { "apt-get" } else { "sudo" });
    if !root {
        apt.arg("apt-get");
    }
    let status = apt.args(["install", "-y"]).arg(&deb).status().map_err(err);
    if open_after {
        println!("3/3 Abriendo la aplicación…");
        reopen();
    }
    if !status?.success() {
        return Err("APT no pudo instalar el paquete. Sigues con la versión anterior".into());
    }
    println!("Listo: ChromeOS File Explorer {version}");
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::fsops::tests::Tmp;

    #[test]
    fn finds_only_our_packages() {
        let t = Tmp::new();
        t.file("otra-cosa_9.9_amd64.deb", b"");
        t.file("chromeos-file-explorer_0.3.0_amd64.txt", b"");
        assert!(newest_in(std::slice::from_ref(&t.0)).is_none());
        let p = t.file("chromeos-file-explorer_0.3.0_amd64.deb", b"");
        assert_eq!(newest_in(std::slice::from_ref(&t.0)), Some(p));
    }
}
