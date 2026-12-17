//! Aviso de falta de memoria. La ventana necesita unos 350 MB; si Linux no los
//! tiene libres, WebKit puede quedarse en blanco o cerrarse sin explicar nada.

use crate::query::parse_available;
use std::{env, fs};

const DEFAULT_MIN_MB: u64 = 350;

fn available_mb() -> Option<u64> {
    parse_available(&fs::read_to_string("/proc/meminfo").ok()?).map(|b| b / 1024 / 1024)
}

fn minimum_mb() -> u64 {
    env::var("CHROMEOS_FILE_EXPLORER_MIN_MB")
        .ok()
        .and_then(|v| v.parse().ok())
        .unwrap_or(DEFAULT_MIN_MB)
}

/// Mensaje para el usuario si no hay memoria para abrir una ventana.
pub fn shortage() -> Option<String> {
    let free = available_mb()?;
    (free < minimum_mb()).then(|| {
        format!(
            "No se puede abrir con normalidad por falta de memoria: Linux tiene {free} MB libres y la ventana necesita unos {} MB.\n\nCierra pestañas de Chrome u otras aplicaciones e inténtalo de nuevo. Sin ventana, la línea de comandos sí funciona: chromeos-file-explorer ayuda",
            minimum_mb()
        )
    })
}

/// Muestra el aviso antes de cargar WebKit. Devuelve `true` si hay que seguir.
pub fn confirm(message: &str) -> bool {
    use gtk::prelude::*;
    eprintln!("{message}");
    if gtk::init().is_err() {
        return true;
    }
    let dialog = gtk::MessageDialog::new(
        None::<&gtk::Window>,
        gtk::DialogFlags::MODAL,
        gtk::MessageType::Warning,
        gtk::ButtonsType::None,
        "Falta memoria para abrir el Explorador de archivos",
    );
    dialog.set_secondary_text(Some(message));
    dialog.add_button("Cerrar", gtk::ResponseType::Cancel);
    dialog.add_button("Abrir de todas formas", gtk::ResponseType::Accept);
    let answer = dialog.run();
    dialog.close();
    while gtk::events_pending() {
        gtk::main_iteration();
    }
    answer == gtk::ResponseType::Accept
}
