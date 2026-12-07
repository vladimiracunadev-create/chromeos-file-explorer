<div align="center">

# ChromeOS File Explorer

**Explorador de archivos de escritorio con interfaz al estilo Windows 11 para Chromebook con Linux (Crostini).**

[![CI](https://github.com/vladimiracunadev-create/chromeos-file-explorer/actions/workflows/ci.yml/badge.svg)](https://github.com/vladimiracunadev-create/chromeos-file-explorer/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/vladimiracunadev-create/chromeos-file-explorer?include_prereleases&label=release)](https://github.com/vladimiracunadev-create/chromeos-file-explorer/releases)
[![Licencia](https://img.shields.io/badge/licencia-MIT-blue.svg)](LICENSE)
[![Tauri](https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white)](https://v2.tauri.app/)
[![Rust](https://img.shields.io/badge/Rust-stable-000000?logo=rust&logoColor=white)](https://www.rust-lang.org/)
[![Plataforma](https://img.shields.io/badge/plataforma-ChromeOS%20%2F%20Debian%20x86__64-4285F4?logo=googlechrome&logoColor=white)](https://support.google.com/chromebook/answer/9145439)

[**Probar la interfaz en el navegador**](https://vladimiracunadev-create.github.io/chromeos-file-explorer/) · [Instalación](#instalación) · [Uso](#uso) · [Atajos](#atajos-de-teclado) · [Comparativa](docs/COMPARATIVA.md) · [Arquitectura](docs/ARQUITECTURA.md) · [Estado del proyecto](#estado-del-proyecto)

<img src="docs/img/explorador-claro.png" alt="Ventana del explorador en tema claro, con pestañas, barra de comandos, ruta de navegación y vista de detalles" width="900">

</div>

---

## Qué es

Una aplicación de escritorio nativa (Tauri 2 + Rust) que corre **dentro del contenedor Linux de ChromeOS** y ofrece la forma de trabajar del Explorador de archivos de Windows 11: pestañas, barra de comandos, ruta de navegación con segmentos, panel de detalles, tres diseños de vista y menú contextual.

**No reemplaza la aplicación Archivos de ChromeOS** ni accede a lo que ChromeOS no haya compartido con Linux. Funciona sin servidor, sin Docker, sin Electron y sin cuentas: todo ocurre en el equipo.

| | |
| --- | --- |
| **Para quién** | Personas que usan un Chromebook con Linux activado y echan de menos un explorador de escritorio completo. |
| **Qué ve** | `$HOME` del contenedor Linux y las carpetas que ChromeOS comparte en `/mnt/chromeos` o `/mnt/shared` (Descargas, Drive, unidades USB, según lo compartido). |
| **Qué no hace** | No borra de forma permanente, no sobrescribe archivos, no copia enlaces simbólicos, no toca rutas fuera del espacio autorizado. |
| **Tamaño** | Binario Tauri + `.deb`; sin runtime de Node ni Chromium empaquetado (usa WebKitGTK del sistema). |

## Características

### Interfaz
- **Pestañas** con historial independiente por pestaña (atrás, adelante, subir, actualizar).
- **Barra de comandos** al estilo Windows 11: Nuevo, Cortar, Copiar, Pegar, Cambiar nombre, Papelera, Ordenar, Ver, Anclar.
- **Ruta de navegación** por segmentos (*breadcrumbs*) y modo de edición de ruta con `Ctrl+L`.
- **Tres diseños de vista**: iconos, lista y detalles con columnas ordenables (Nombre, Fecha de modificación, Tipo, Tamaño).
- **Panel de navegación** con Acceso rápido, Favoritos anclados y las subcarpetas de la vista actual.
- **Panel de detalles** lateral con las propiedades del elemento seleccionado.
- **Menú contextual** sobre archivos y sobre el fondo de la carpeta.
- **Tema claro y oscuro** siguiendo la paleta Fluent, con preferencias persistentes (vista, orden, tema, ocultos, favoritos).
- Selección múltiple con `Ctrl` y por rango con `Mayús`, navegación con flechas y barra de estado con recuento y tamaño de la selección.

<div align="center">
<img src="docs/img/explorador-oscuro.png" alt="Tema oscuro con el panel de detalles abierto" width="430">
<img src="docs/img/explorador-iconos.png" alt="Vista de iconos" width="430">
</div>

### Operaciones de archivos
- Crear carpetas y documentos de texto.
- Copiar, mover y cambiar de nombre **sin sobrescribir nunca** un elemento existente.
- Enviar a la papelera mediante `gio trash` (sin eliminación permanente desde la aplicación).
- Abrir archivos con la aplicación Linux asociada (`xdg-open`).
- Búsqueda recursiva por nombre, con límites explícitos (máximo 1.000 coincidencias sobre 50.000 entradas examinadas).
- Listado acotado a 10.000 elementos por carpeta, con aviso visible cuando se trunca.

### Seguridad por diseño
- Todas las rutas se canonizan y se validan contra las raíces permitidas (`$HOME`, `/mnt/chromeos`, `/mnt/shared`).
- Se rechaza operar sobre enlaces simbólicos, sobre las propias raíces y sobre nombres inválidos (`.`, `..`, con `/` o `\0`).
- Copia con `create_new`: si el destino existe, la operación falla en lugar de sobrescribir.
- Mover con `mv -nT`, verificando que el origen desapareció.
- CSP restrictiva y superficie de permisos mínima en Tauri (`core:default`).

Detalle completo en [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md) y [SECURITY.md](SECURITY.md).

## Instalación

### Opción A — paquete `.deb` publicado (recomendada)

En la **Terminal de Linux** del Chromebook (x86_64, Debian 12 o superior):

```bash
cd ~/Downloads
curl -LO https://github.com/vladimiracunadev-create/chromeos-file-explorer/releases/latest/download/chromeos-file-explorer_0.1.1_amd64.deb
curl -LO https://github.com/vladimiracunadev-create/chromeos-file-explorer/releases/latest/download/SHA256SUMS
sha256sum --check --ignore-missing SHA256SUMS
sudo apt install ./chromeos-file-explorer_0.1.1_amd64.deb
```

La aplicación aparece en el lanzador de ChromeOS, dentro de la carpeta **Aplicaciones de Linux**, como *ChromeOS File Explorer*.

Desinstalar: `sudo apt remove chrome-os-file-explorer` (ese es el nombre del paquete Debian; el archivo descargado se llama `chromeos-file-explorer_0.1.1_amd64.deb`).

> El `.deb` se compila en GitHub Actions sobre `debian:bookworm` con WebKitGTK 4.1, la misma base que usa Crostini. Verifica siempre el checksum antes de instalar.

### Opción B — compilar desde el código fuente

Requisitos y pasos completos en **[docs/INSTALACION.md](docs/INSTALACION.md)**. En resumen:

```bash
sudo apt update
sudo apt install -y build-essential curl file git pkg-config libwebkit2gtk-4.1-dev \
  libgtk-3-dev libayatana-appindicator3-dev librsvg2-dev libssl-dev libxdo-dev \
  xdg-utils libglib2.0-bin
# Rust desde https://rustup.rs/ · Node.js 22 LTS · pnpm 10
git clone https://github.com/vladimiracunadev-create/chromeos-file-explorer.git
cd chromeos-file-explorer
bash scripts/build-chromeos.sh
sudo apt install ./src-tauri/target/release/bundle/deb/*.deb
```

### Compartir carpetas con Linux

ChromeOS decide qué ve el contenedor. En **Archivos → clic derecho sobre la carpeta → Compartir con Linux**. Si una ubicación no aparece en el panel lateral, es porque ChromeOS no la ha compartido. No ejecutes la aplicación como `root`.

## Uso

| Tarea | Cómo |
| --- | --- |
| Abrir una carpeta o un archivo | Doble clic, o `Enter` con el elemento seleccionado |
| Escribir una ruta | Clic en el espacio libre de la barra de ruta, o `Ctrl+L` |
| Buscar en la carpeta actual | Cuadro **Buscar** o `Ctrl+F`, y `Enter` |
| Cambiar el diseño de la vista | Menú **Ver**, botones de la barra de estado o `Ctrl+1/2/3` |
| Ordenar | Clic en la cabecera de columna o menú **Ordenar** |
| Anclar una carpeta a Favoritos | Botón **Anclar**; para quitarla, clic derecho sobre el favorito |
| Ver propiedades | Botón **Detalles** o `Alt+Mayús+P` |

Guía completa en **[docs/USO.md](docs/USO.md)**.

## Atajos de teclado

| Atajo | Acción | | Atajo | Acción |
| --- | --- | --- | --- | --- |
| `Ctrl+T` | Nueva pestaña | | `Ctrl+C` / `Ctrl+X` | Copiar / Cortar |
| `Ctrl+W` | Cerrar pestaña | | `Ctrl+V` | Pegar en la carpeta actual |
| `Alt+←` / `Alt+→` | Atrás / Adelante | | `Ctrl+A` | Seleccionar todo |
| `Alt+↑` / `Retroceso` | Subir de carpeta | | `F2` | Cambiar nombre |
| `F5` / `Ctrl+R` | Actualizar | | `Supr` | Enviar a la papelera |
| `Ctrl+L` / `F4` | Editar la ruta | | `Ctrl+Mayús+N` | Nueva carpeta |
| `Ctrl+F` | Buscar | | `Ctrl+H` | Mostrar elementos ocultos |
| `Ctrl+1/2/3` | Iconos / Lista / Detalles | | `Alt+Mayús+P` | Panel de detalles |
| `Esc` | Cerrar menú y limpiar selección | | `↑` / `↓` | Mover la selección |

## Comparativa

| | ChromeOS File Explorer | Archivos de ChromeOS | GNOME Files (Nautilus) | Thunar |
| --- | --- | --- | --- | --- |
| Interfaz estilo Windows 11 | **Sí** | No | No | No |
| Pestañas | **Sí** | Sí | Sí | Sí |
| Ruta por segmentos | **Sí** | Sí | Sí | Sí |
| Panel de detalles | **Sí** | Sí | Sí | No |
| Ve las carpetas del contenedor Linux | **Sí** | Parcial | Sí | Sí |
| Eliminación permanente | **No (por diseño)** | Sí | Sí | Sí |
| Sobrescribe archivos al copiar | **Nunca** | Pregunta | Pregunta | Pregunta |
| Dependencias de escritorio | WebKitGTK | — | GNOME | XFCE |

Análisis detallado y qué se tomó de cada herramienta en **[docs/COMPARATIVA.md](docs/COMPARATIVA.md)**.

## Desarrollo

```bash
pnpm install
pnpm dev:web      # interfaz en el navegador con datos simulados (modo demostración)
pnpm tauri dev    # aplicación completa (requiere Rust y WebKitGTK; solo Linux)
pnpm check        # typecheck + pruebas unitarias + build
cargo test --manifest-path src-tauri/Cargo.toml
```

> La aplicación instalada **nunca** usa datos simulados: el modo demostración se activa al compilar (`VITE_DEMO=1`) y el código de `src/demo.ts` no entra en el `.deb`.

El **modo demostración** usa un sistema de archivos en memoria (`src/demo.ts`) y nunca toca archivos reales; sirve para revisar la interfaz en cualquier sistema operativo y para generar las capturas de la documentación con `scripts/capturas.sh`. Está publicado en <https://vladimiracunadev-create.github.io/chromeos-file-explorer/>: se puede navegar, ordenar, buscar y cambiar de vista, pero los datos son simulados y las operaciones de escritura devuelven un aviso. Para gestionar archivos de verdad hay que instalar el `.deb` en el Chromebook.

Estructura del proyecto, decisiones y flujo de datos: **[docs/ARQUITECTURA.md](docs/ARQUITECTURA.md)**.

## Estado del proyecto

Versión **0.1.1**, publicada el 7 de diciembre de 2026. Se declara solo lo verificado:

| Comprobación | Estado |
| --- | --- |
| Pruebas unitarias de la lógica de presentación (`node --test`) | ✅ en CI y en local |
| Comprobación de tipos (`tsc --noEmit`) y build de la interfaz | ✅ en CI y en local |
| Pruebas Rust (`cargo test`: nombres inválidos, no sobrescritura) | ✅ en CI |
| Compilación del `.deb` sobre `debian:bookworm` | ✅ en CI |
| Revisión visual de la interfaz | ✅ en modo demostración (capturas de este README) |
| Uso real en un Chromebook: operaciones sobre archivos, papelera, USB, rendimiento | ⏳ **pendiente** |

No uses la aplicación sobre archivos críticos antes de validarla con archivos de prueba. Las transferencias de varios elementos pueden quedar parcialmente completadas ante un error: la aplicación lo avisa, pero conviene revisar origen y destino. El plan de aceptación está en [docs/VALIDACION.md](docs/VALIDACION.md) y la evolución prevista en [docs/ROADMAP.md](docs/ROADMAP.md).

## Contribuir

Las incidencias y los *pull requests* son bienvenidos: lee [CONTRIBUTING.md](CONTRIBUTING.md) y el [código de conducta](CODE_OF_CONDUCT.md). Para reportar un problema de seguridad, sigue [SECURITY.md](SECURITY.md).

## Referencias

- [Tauri 2 — Prerrequisitos](https://v2.tauri.app/start/prerequisites/) · [Distribución Debian](https://v2.tauri.app/distribute/debian/)
- [Configurar Linux en ChromeOS](https://support.google.com/chromebook/answer/9145439) · [Desarrollo en ChromeOS](https://developers.google.com/chromeos/app-development/develop/setup)

## Licencia

[MIT](LICENSE).
