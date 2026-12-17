//! Modo línea de comandos: las mismas operaciones que la ventana, sin cargar
//! WebKitGTK. `chromeos-file-explorer ayuda` explica el uso.

use crate::{
    archive,
    fsops::{self, Roots, R},
    query, trash, update,
};
use std::{env, fs, path::Path, process::ExitCode, sync::atomic::AtomicBool};

const HELP: &str = "ChromeOS File Explorer — línea de comandos (no abre la ventana)

Uso: chromeos-file-explorer <comando> [argumentos]

  ls [carpeta]                     lista una carpeta (por defecto, la actual)
  buscar <texto> [carpeta]         busca por nombre, incluidas las subcarpetas
  info <ruta>                      propiedades de un archivo o carpeta
  carpeta <ruta>                   crea una carpeta nueva
  copiar <origen>... <destino>     copia a una carpeta; nunca sobrescribe
  mover <origen>... <destino>      mueve a una carpeta; nunca sobrescribe
  papelera <ruta>...               envía a la papelera (recuperable)
  comprimir <nombre.zip> <ruta>... crea un ZIP en la carpeta actual
  extraer <archivo> [destino]      extrae ZIP, TAR, TAR.GZ, TGZ o GZ
  comparar <carpeta> <carpeta>     compara dos carpetas
  estado                           uso de memoria y de disco
  actualizar [archivo.deb]         cierra la app, instala el .deb y la vuelve a abrir
                                   (sin archivo, usa el más nuevo de Descargas)
  ayuda                            muestra este texto
  version                          muestra la versión

Si en el destino ya hay algo con ese nombre, la copia recibe otro: «informe (2).txt».
Solo se trabaja dentro de HOME, /mnt/chromeos y /mnt/shared.
Sin comando, se abre la ventana gráfica.";

fn absolute(path: &str) -> R<String> {
    let p = Path::new(path);
    let full = if p.is_absolute() {
        p.to_path_buf()
    } else {
        env::current_dir().map_err(fsops::err)?.join(p)
    };
    // `..` se resuelve en la carpeta contenedora; el último nombre no se sigue.
    match (full.parent(), full.file_name()) {
        (Some(parent), Some(name)) => Ok(fs::canonicalize(parent)
            .map_err(|e| format!("{path}: {}", fsops::explain(e)))?
            .join(name)
            .to_string_lossy()
            .into_owned()),
        _ => Ok(fs::canonicalize(&full)
            .map_err(fsops::explain)?
            .to_string_lossy()
            .into_owned()),
    }
}

fn gib(bytes: u64) -> f64 {
    bytes as f64 / 1024f64.powi(3)
}

fn run(command: &str, args: &[String]) -> R<bool> {
    let roots = Roots::system();
    let cancel = AtomicBool::new(false);
    let need = |n: usize| -> R<()> {
        if args.len() < n {
            Err("Faltan argumentos. Escribe: chromeos-file-explorer ayuda".into())
        } else {
            Ok(())
        }
    };
    match command {
        "ayuda" | "--help" | "-h" => println!("{HELP}"),
        "version" | "--version" => println!("{}", env!("CARGO_PKG_VERSION")),
        "ls" => {
            let dir = roots.dir(&absolute(args.first().map_or(".", String::as_str))?)?;
            let mut names = vec![];
            for item in fs::read_dir(dir).map_err(fsops::explain)? {
                let item = item.map_err(fsops::explain)?;
                let slash = if item.file_type().is_ok_and(|t| t.is_dir()) {
                    "/"
                } else {
                    ""
                };
                names.push(format!("{}{slash}", item.file_name().to_string_lossy()));
            }
            names.sort();
            for n in names {
                println!("{n}");
            }
        }
        "buscar" => {
            need(1)?;
            let filters = query::Filters {
                text: args[0].clone(),
                ..Default::default()
            };
            let at = absolute(args.get(1).map_or(".", String::as_str))?;
            let found = query::search(
                &roots,
                &at,
                &filters,
                false,
                1_000,
                50_000,
                &cancel,
                &mut |_| {},
            )?;
            for e in &found.entries {
                println!("{}", e.path);
            }
            if found.limited {
                eprintln!("(resultados limitados: acota la carpeta o el texto)");
            }
        }
        "info" => {
            need(1)?;
            let p = query::properties(&roots, &absolute(&args[0])?)?;
            println!(
                "ruta      {}\ntipo      {}\ntamaño    {} bytes\npermisos  {}\npropietario {}:{}",
                p.entry.path, p.entry.kind, p.entry.size, p.mode, p.owner, p.group
            );
        }
        "carpeta" => {
            need(1)?;
            let full = absolute(&args[0])?;
            let p = Path::new(&full);
            let parent = roots.dir(p.parent().and_then(Path::to_str).unwrap_or("/"))?;
            let name = p.file_name().and_then(|n| n.to_str()).unwrap_or("");
            fs::create_dir(fsops::child(&parent, name)?).map_err(fsops::explain)?;
        }
        "copiar" | "mover" => {
            need(2)?;
            let (dest, sources) = args.split_last().expect("hay dos argumentos o más");
            let paths = sources.iter().map(|p| absolute(p)).collect::<R<Vec<_>>>()?;
            let out = fsops::transfer(
                &roots,
                &paths,
                &absolute(dest)?,
                command == "mover",
                "rename",
                &cancel,
                &mut |_| {},
            )?;
            println!("{} completado(s), {} omitido(s)", out.done, out.skipped);
            for e in &out.errors {
                eprintln!("{e}");
            }
            return Ok(out.errors.is_empty());
        }
        "papelera" => {
            need(1)?;
            for p in args {
                trash::send(&roots, &absolute(p)?).map_err(|e| format!("{p}: {e}"))?;
            }
        }
        "comprimir" => {
            need(2)?;
            let paths = args[1..]
                .iter()
                .map(|p| absolute(p))
                .collect::<R<Vec<_>>>()?;
            let out = archive::create(&roots, &paths, &absolute(".")?, &args[0], &cancel)?;
            println!("{out}");
        }
        "extraer" => {
            need(1)?;
            let dest = absolute(args.get(1).map_or(".", String::as_str))?;
            println!(
                "{}",
                archive::extract(&roots, &absolute(&args[0])?, &dest, &cancel)?
            );
        }
        "comparar" => {
            need(2)?;
            for d in query::compare(
                &roots,
                &absolute(&args[0])?,
                &absolute(&args[1])?,
                true,
                &cancel,
            )? {
                let label = match d.status {
                    "left" => "solo en la primera",
                    "right" => "solo en la segunda",
                    "identical" => "idénticos",
                    "content" => "distinto contenido",
                    "size" => "distinto tamaño",
                    "type" => "distinto tipo",
                    _ => "en ambas",
                };
                println!("{label:<20} {}", d.name);
            }
        }
        "actualizar" => update::run(args)?,
        "estado" => {
            // Disco de la carpeta actual si está autorizada; si no, el de HOME.
            let here = absolute(".")
                .ok()
                .filter(|p| roots.dir(p).is_ok())
                .map_or_else(|| fsops::home().map(|h| h.display().to_string()), Ok)?;
            let m = query::meters(&roots, &here)?;
            println!(
                "RAM    {:.1} de {:.1} GB\nDisco  {:.1} de {:.1} GB",
                gib(m.mem_used),
                gib(m.mem_total),
                gib(m.disk_used),
                gib(m.disk_total)
            );
        }
        _ => {
            return Err(format!(
                "Comando desconocido: {command}. Escribe: chromeos-file-explorer ayuda"
            ))
        }
    }
    Ok(true)
}

/// `None` cuando no hay argumentos y debe abrirse la ventana.
pub fn main() -> Option<ExitCode> {
    let args: Vec<String> = env::args().skip(1).collect();
    let (command, rest) = args.split_first()?;
    Some(match run(command, rest) {
        Ok(true) => ExitCode::SUCCESS,
        Ok(false) => ExitCode::FAILURE,
        Err(e) => {
            eprintln!("Error: {e}");
            ExitCode::FAILURE
        }
    })
}
