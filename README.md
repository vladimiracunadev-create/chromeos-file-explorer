<div align="center">

# ChromeOS File Explorer

**Explorador de archivos con la forma de trabajar del Explorador de Windows 11, para Chromebook — sin Linux, sin instaladores y sin cuentas.**

[![CI](https://github.com/vladimiracunadev-create/chromeos-file-explorer/actions/workflows/ci.yml/badge.svg)](https://github.com/vladimiracunadev-create/chromeos-file-explorer/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/vladimiracunadev-create/chromeos-file-explorer?include_prereleases&label=release)](https://github.com/vladimiracunadev-create/chromeos-file-explorer/releases)
[![Licencia](https://img.shields.io/badge/licencia-MIT-blue.svg)](LICENSE)
[![Instalable](https://img.shields.io/badge/ChromeOS-instalable%20desde%20Chrome-4285F4?logo=googlechrome&logoColor=white)](https://vladimiracunadev-create.github.io/chromeos-file-explorer/)
[![Tauri](https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white)](https://v2.tauri.app/)
[![Rust](https://img.shields.io/badge/Rust-stable-000000?logo=rust&logoColor=white)](https://www.rust-lang.org/)

[**Abrir e instalar la aplicación**](https://vladimiracunadev-create.github.io/chromeos-file-explorer/) · [Qué mejora la 0.3.0](#qué-mejora-la-030) · [Instalación](#instalación) · [Uso](#uso) · [Atajos](#atajos-de-teclado) · [Comparativa](docs/COMPARATIVA.md) · [Arquitectura](docs/ARQUITECTURA.md) · [Estado del proyecto](#estado-del-proyecto)

<img src="docs/img/explorador-claro.png" alt="Ventana del explorador en tema claro, con pestañas, barra de comandos, ruta de navegación y vista de detalles" width="900">

</div>

---

## Qué es

Un explorador de archivos que se **instala en el Chromebook desde Chrome**, en un clic, y gestiona archivos de verdad: copiar, mover, cambiar de nombre, crear, buscar y enviar a la papelera, con la interfaz del Explorador de archivos de Windows 11 —pestañas, barra de comandos, ruta por segmentos, panel de detalles y tres diseños de vista—.

No necesita el contenedor Linux de ChromeOS, ni Terminal, ni paquetes `.deb`. Tú decides qué carpetas ve: la aplicación abre el selector de **Archivos de ChromeOS** y solo accede a lo que concedas.

El proyecto ofrece además una versión nativa `.deb` como vía alternativa. **Solo esa versión necesita Linux (Crostini)**; su instalación y funcionamiento ya fueron verificados sin problemas en el entorno Debian de un Chromebook real.

| | |
| --- | --- |
| **Para quién** | Cualquier Chromebook, con o sin Linux activado. |
| **Cómo se instala** | Desde Chrome: *Instalar* en la barra de direcciones. Queda en el lanzador como una aplicación más. |
| **Qué ve** | Las carpetas que concedes con el selector de ChromeOS: Mis archivos, Descargas, carpetas de Google Drive, unidades USB y tarjetas SD. Nada más. |
| **Qué no hace** | No borra de forma permanente, no sobrescribe archivos, no sube nada a ningún servidor, no pide cuenta. |
| **Sin conexión** | Una vez instalada funciona sin red: los archivos son locales. |

> **Por qué esta vía y no un `.deb`.** Desde ChromeOS 145 el sistema ya no instala paquetes Debian con doble clic, y Google ha ido retirando esa ruta gráfica. El `.deb` sigue publicado para quien use Crostini desde la Terminal ([Opción B](#opción-b--paquete-deb-para-crostini-avanzado)), pero **la vía recomendada y soportada es la aplicación instalable desde Chrome**.

## Qué mejora la 0.3.0

| | 0.2.0 | 0.3.0 |
| --- | --- | --- |
| Memoria con 100 archivos en la carpeta | 317 MB | 320 MB (sin cambio) |
| Memoria con 3.000 archivos en la carpeta | 414 MB | 309 MB (−25 %) |
| Memoria con 10.000 archivos en la carpeta | 745 MB | 335 MB (−55 %) |
| CPU con 10.000 archivos, ventana quieta | ≈ 24 % | ≈ 0,4 % |
| Tamaño del binario | 12,0 MB | 8,3 MB |
| Tamaño del `.deb` | ≈ 3,2 MB | ≈ 3,1 MB |
| Filas que dibuja la lista | Todas | Solo las visibles (unas 20 con 3.001 archivos) |
| Trabajar con dos carpetas a la vez | No | Doble panel (`F3`) |
| Copiar algo que ya existe | Falla | Pregunta: conservar ambos u omitir |
| Transferencias largas | Sin progreso ni cancelación | Cancelables; en Linux, con progreso |
| Recuperar de la papelera (Linux) | Fuera de la aplicación | **Más → Papelera y restaurar** |
| ZIP, TAR, TAR.GZ, TGZ, GZ (Linux) | No | Ver y extraer; crear ZIP |
| Usarla desde la Terminal | No | `chromeos-file-explorer ayuda` |
| Actualizar el `.deb` | A mano | `chromeos-file-explorer actualizar` (desde la 0.3.0 en adelante) |

Método: versión nativa de Linux, las dos versiones en el mismo Chromebook (Crostini con Debian 13, 2 núcleos visibles, 6,4 GB de RAM en Linux, WebKitGTK 2.52.6), con un `HOME` de prueba aislado. No son cifras de otros equipos ni mediciones de CPU o batería. Detalle en **[docs/RENDIMIENTO.md](docs/RENDIMIENTO.md)**.

La 0.3.0 corrige además un fallo grave de la 0.2.0 para Linux: enviar a la papelera la ruta de un enlace simbólico terminada en `/` movía a la papelera la carpeta real a la que apuntaba. **Si usas el `.deb` 0.2.0, actualiza.** Ver [CHANGELOG.md](CHANGELOG.md#030---2026-12-17).

## Características

### Interfaz
- **Pestañas** con historial propio: renombrar, duplicar, reordenar y reabrir (`Ctrl+Mayús+T`).
- **Doble panel** (`F3`, `F6` para cambiar de panel).
- **Árbol de carpetas** que se lee bajo demanda, **Acceso rápido** y **Favoritos**.
- **Tres vistas** (iconos, lista, detalles) sobre una lista virtualizada, con barras de desplazamiento visibles.
- **Panel de detalles** con propiedades y vista previa de texto e imágenes.
- **Preferencias**: tema, densidad y perfil de recursos.
- **Línea de comandos** interna (`Ctrl+K`) y **ayuda** (`F1`).

<div align="center">
<img src="docs/img/explorador-oscuro.png" alt="Tema oscuro de la 0.3.0" width="430">
<img src="docs/img/explorador-iconos.png" alt="Vista de iconos" width="430">
<img src="docs/img/doble-panel.png" alt="Doble panel (F3)" width="430">
<img src="docs/img/linea-de-comandos.png" alt="Línea de comandos interna (Ctrl+K)" width="430">
</div>

### Operaciones de archivos
- Crear, copiar, mover, duplicar, cambiar de nombre y **renombrar por lotes** con vista previa.
- **Arrastrar y soltar** dentro de la aplicación.
- Ante un nombre ocupado: conservar ambos u omitir. **Nunca se sobrescribe.**
- **Búsqueda** recursiva por nombre, cancelable, con filtros de extensión, tipo, tamaño y fecha.
- **Papelera, sin eliminación permanente.**
- Listado acotado a 10.000 elementos por carpeta, con aviso cuando se trunca.

### Solo en la versión de Linux (`.deb` y AppImage)
Restaurar desde la papelera, comprimir y extraer (sin RAR ni 7z), comparar dos carpetas, tamaño de carpetas, medidores de RAM y disco, ventanas nuevas (`Ctrl+N`), aviso de falta de memoria al abrir y [comandos de Terminal](docs/USO.md#línea-de-comandos-en-la-terminal-solo-linux). La versión web, la PWA y el APK no los tienen.

### Seguridad por diseño
- **Solo lo que concedes.** En ChromeOS el acceso lo otorga el propio sistema mediante el selector de Archivos; toda ruta se resuelve desde las carpetas concedidas.
- Los permisos se recuerdan entre sesiones (IndexedDB) y se retiran con clic derecho sobre la carpeta en el panel lateral.
- Se rechazan los nombres inválidos y copiar o mover una carpeta dentro de sí misma.
- En la versión Linux: rutas validadas contra `$HOME`, `/mnt/chromeos` y `/mnt/shared`; no se modifica nada a través de enlaces simbólicos; renombrado atómico sin reemplazo; copias a un temporal; movimientos entre discos verificados byte a byte antes de retirar el original; CSP restrictiva.
- No hay servidor ni telemetría: la aplicación no envía tus archivos a ninguna parte.

Detalle completo en [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md) y [SECURITY.md](SECURITY.md).

## Instalación

Un Chromebook admite tres familias de aplicaciones —web, Android y Linux— y el proyecto publica un instalador para cada una. Elige una fila; no hace falta más de una.

| Vía | Qué instalas | Esfuerzo | Necesita Linux | Necesita Terminal |
| --- | --- | --- | --- | --- |
| **A. Desde Chrome** (recomendada) | La aplicación web instalable | Dos clics | No | No |
| **B. APK** (Android) | `chromeos-file-explorer_0.3.0.apk` | Activar ADB una vez | Sí | Sí |
| **C. Google Play** | `chromeos-file-explorer_0.3.0.aab` publicado por ti | Cuenta de desarrollador | No | No |
| **D. AppImage** (Linux) | `chromeos-file-explorer_0.3.0_amd64.AppImage` | Dar permiso de ejecución | Sí | Sí |
| **E. Paquete `.deb`** (Linux) | `chromeos-file-explorer_0.3.0_amd64.deb` | `sudo apt install` | Sí | Sí |
| **F. Servirla tú** | `chromeos-file-explorer_0.3.0_web.zip` | Un servidor HTTPS | No | No |

Las tres primeras son **la misma aplicación**: A se instala desde el navegador, B y C la empaquetan en un contenedor Android. D y E son la versión nativa de Linux, con backend en Rust. Todas respetan las mismas garantías: nunca sobrescriben y no borran en permanente.

### A — desde Chrome, sin Linux (recomendada)

1. Abre <https://vladimiracunadev-create.github.io/chromeos-file-explorer/> en **Chrome**.
2. En la barra de direcciones pulsa el icono **Instalar** (o menú **⋮ → Transmitir, guardar y compartir → Instalar página como aplicación**).
3. La aplicación queda en el **lanzador de ChromeOS** y se abre en su propia ventana, sin barra de navegador.
4. Dentro, pulsa **Agregar carpeta…**: se abre el selector de Archivos de ChromeOS. Elige *Mis archivos*, *Descargas*, una carpeta de Drive o una unidad USB y acepta el permiso de edición.

Requisitos: **Chrome 86 o superior** —la versión que estrenó la File System Access API—, es decir cualquier ChromeOS actualizado. Firefox y Safari no admiten esta API.

### B — APK en el lanzador de Android

Solo si el release trae el `.apk` (no todos lo traen). Descárgalo del [release](https://github.com/vladimiracunadev-create/chromeos-file-explorer/releases/latest) y, en la Terminal de Linux del Chromebook:

```bash
adb connect arc
adb install chromeos-file-explorer_0.3.0.apk
```

Antes hay que activar **Configuración → Desarrolladores → Desarrollar aplicaciones Android → Depuración por ADB**, lo que reinicia el equipo. Es un trámite de una sola vez; después la aplicación aparece como cualquier app Android.

### C — Google Play

Si el release incluye el `.aab`, está listo para subir a Play Console. Publicarlo requiere **tu** cuenta de desarrollador de Google Play (25 USD, pago único) y la revisión de Google. Una vez publicado se instala desde la Play Store del Chromebook, sin ADB y sin Linux.

### D — AppImage en Crostini, sin instalar

```bash
chmod +x chromeos-file-explorer_0.3.0_amd64.AppImage
./chromeos-file-explorer_0.3.0_amd64.AppImage
```

No instala nada en el sistema: es un único archivo ejecutable. Útil para probar sin tocar el contenedor.

### E — paquete `.deb` en Crostini

**ChromeOS no instala `.deb` con doble clic** desde la versión 145: hay que usar la Terminal de Linux (x86_64, Debian 12 o superior).

```bash
cd ~/Downloads
curl -LO https://github.com/vladimiracunadev-create/chromeos-file-explorer/releases/download/v0.3.0/chromeos-file-explorer_0.3.0_amd64.deb
curl -LO https://github.com/vladimiracunadev-create/chromeos-file-explorer/releases/download/v0.3.0/SHA256SUMS
sha256sum --check --ignore-missing SHA256SUMS
sudo apt install ./chromeos-file-explorer_0.3.0_amd64.deb
```

Aparece en el lanzador dentro de **Aplicaciones de Linux**. Desinstalar: `sudo apt remove chrome-os-file-explorer`.

Esta versión ve `$HOME` del contenedor y lo que ChromeOS comparta en `/mnt/chromeos` o `/mnt/shared` (**Archivos → clic derecho en la carpeta → Compartir con Linux**). No la ejecutes como `root`.

### F — servirla tú mismo

El zip contiene la aplicación web completa. Sírvelo por **HTTPS** o desde `localhost`: la File System Access API no funciona en orígenes no seguros.

### Compilar desde el código fuente

```bash
git clone https://github.com/vladimiracunadev-create/chromeos-file-explorer.git
cd chromeos-file-explorer
pnpm install
pnpm build:web                                  # aplicación web: queda en dist/
pnpm tauri build --bundles deb appimage         # .deb y AppImage (requiere Rust y WebKitGTK)
cd android && ./gradlew assembleRelease bundleRelease   # APK y AAB (requiere JDK 17 y Android SDK)
```

Verifica siempre los checksums antes de instalar nada: `sha256sum --check --ignore-missing SHA256SUMS`. Pasos con detalle y solución de problemas en **[docs/INSTALACION.md](docs/INSTALACION.md)**.

## Uso

| Tarea | Cómo |
| --- | --- |
| Conceder una carpeta (web/PWA) | Botón **Agregar carpeta…** en el panel lateral |
| Abrir una carpeta o un archivo | Doble clic, o `Enter` |
| Trabajar con dos carpetas | `F3` |
| Copiar o mover | `Ctrl+C` / `Ctrl+X` y `Ctrl+V`, o arrastrar (con `Ctrl`, copia) |
| Renombrar muchos archivos | Selecciónalos y `F2` |
| Buscar con filtros | `Ctrl+F` y el botón de filtros junto al cuadro |
| Comprimir o extraer (Linux) | Clic derecho → **Comprimir en ZIP** o **Extraer aquí** |
| Recuperar de la papelera | Linux: **Más → Papelera y restaurar**. Web: carpeta `.Papelera` (`Ctrl+H`) |
| Escribir un comando | `Ctrl+K` |
| Ver la ayuda | `F1` |
| Usarla desde la Terminal (Linux) | `chromeos-file-explorer ayuda` |

Guía completa, función por función, en **[docs/USO.md](docs/USO.md)**. Si algo falla: **[docs/SOLUCION-DE-PROBLEMAS.md](docs/SOLUCION-DE-PROBLEMAS.md)**.

## Atajos de teclado

| Atajo | Acción | | Atajo | Acción |
| --- | --- | --- | --- | --- |
| `Ctrl+T` / `Ctrl+W` | Nueva / cerrar pestaña | | `Ctrl+C` / `Ctrl+X` / `Ctrl+V` | Copiar / Cortar / Pegar |
| `Ctrl+Mayús+T` | Reabrir pestaña | | `Ctrl+A` / `Ctrl+Mayús+A` | Seleccionar todo / invertir |
| `F3` / `F6` | Doble panel / cambiar de panel | | `F2` | Cambiar nombre (o en lote) |
| `Ctrl+N` | Nueva ventana (Linux) | | `Supr` | Enviar a la papelera |
| `Ctrl+K` | Línea de comandos | | `Ctrl+Mayús+N` | Nueva carpeta |
| `F1` | Ayuda | | `Ctrl+H` | Elementos ocultos |
| `Ctrl+L` / `F4` | Editar la ruta | | `Alt+Mayús+P` | Detalles y vista previa |
| `Ctrl+F` | Buscar | | `Ctrl+1/2/3` | Iconos / Lista / Detalles |
| `Alt+←` `Alt+→` `Alt+↑` | Atrás / Adelante / Subir | | `F5` / `Ctrl+R` | Actualizar |

## Comparativa

| | ChromeOS File Explorer | Archivos de ChromeOS | GNOME Files (Nautilus) | Thunar |
| --- | --- | --- | --- | --- |
| Funciona sin activar Linux | **Sí** | Sí | No | No |
| Interfaz estilo Windows 11 | **Sí** | No | No | No |
| Pestañas | **Sí** | Sí | Sí | Sí |
| Ruta por segmentos | **Sí** | Sí | Sí | Sí |
| Panel de detalles | **Sí** | Sí | Sí | No |
| Eliminación permanente | **No (por diseño)** | Sí | Sí | Sí |
| Sobrescribe archivos al copiar | **Nunca** | Pregunta | Pregunta | Pregunta |
| Alcance del acceso | Solo las carpetas concedidas o compartidas con Linux (y `$HOME`) | Todo el perfil | Todo `$HOME` | Todo `$HOME` |

Análisis detallado y qué se tomó de cada herramienta en **[docs/COMPARATIVA.md](docs/COMPARATIVA.md)**.

## Desarrollo

```bash
pnpm install
pnpm dev:web      # aplicación real en el navegador (carpetas concedidas)
pnpm dev:demo     # interfaz con datos simulados, para capturas
pnpm tauri dev    # versión Linux completa (requiere Rust y WebKitGTK)
pnpm check        # typecheck + pruebas unitarias + los tres builds
cargo test --manifest-path src-tauri/Cargo.toml
```

Tres backends con la misma superficie de comandos, elegidos **al compilar** con `VITE_TARGET`:

| `VITE_TARGET` | Backend | Dónde se usa |
| --- | --- | --- |
| `web` | `src/fsa.ts` — File System Access API | Aplicación instalable en ChromeOS, y GitHub Pages |
| `tauri` | `src-tauri/src/main.rs` — Rust | Paquete `.deb` para Crostini |
| `demo` | `src/demo.ts` — en memoria | Solo capturas y revisión de interfaz |

> La aplicación que instalas **nunca** usa datos simulados: `src/demo.ts` solo entra en el build `demo` y no existe en los otros bundles.

El backend de ChromeOS tiene un banco manual contra el sistema de archivos del navegador (`/pruebas/fsa.html` con `pnpm dev:web`). No corre en CI y está escrito para la interfaz de comandos anterior a la 0.3.0 (búsqueda y transferencias cambiaron): hay que actualizarlo antes de volver a tomarlo como referencia.

Estructura del proyecto, decisiones y flujo de datos: **[docs/ARQUITECTURA.md](docs/ARQUITECTURA.md)**.

## Estado del proyecto

Versión **0.3.0** (17 de diciembre de 2026). Se declara solo lo verificado:

| Comprobación | Estado |
| --- | --- |
| Tipos, 19 pruebas JavaScript y builds de la interfaz | ✅ en CI |
| Pruebas Rust, `clippy` y `rustfmt` | ✅ en CI |
| Compilación del `.deb` sobre `debian:bookworm` | ✅ en CI |
| Instalar 0.2.0 → actualizar a 0.3.0 → reinstalar → desinstalar, en Debian Bookworm y Trixie | ✅ en CI |
| Aplicación real en un Chromebook, de extremo a extremo con WebKitWebDriver: 3.001 archivos, scroll, papelera y restaurar, ZIP, vista previa, búsqueda, doble panel, `Ctrl+K`, `F1` y pestañas | ✅ |
| Actualización a 0.3.0 sobre una instalación personal ya en uso | ⏳ sin probar |
| APK 0.3.0 | ⏳ sin probar |
| Unidades USB físicas, ubicaciones de red | ⏳ sin probar |
| Chromebook ARM (`arm64`) | ⏳ sin probar; no se publica paquete |
| Vía web en un Chromebook real: permisos del selector, Drive, uso sin conexión | ⏳ **pendiente** |

No uses la aplicación sobre archivos críticos antes de probarla con archivos de prueba. Una operación sobre varios elementos puede quedar completada en parte si algo falla o se cancela: la aplicación dice cuántos se hicieron. El plan de aceptación está en [docs/VALIDACION.md](docs/VALIDACION.md) y la evolución prevista en [docs/ROADMAP.md](docs/ROADMAP.md).

## Contribuir

Las incidencias y los *pull requests* son bienvenidos: lee [CONTRIBUTING.md](CONTRIBUTING.md) y el [código de conducta](CODE_OF_CONDUCT.md). Para reportar un problema de seguridad, sigue [SECURITY.md](SECURITY.md).

## Referencias

- [File System Access API](https://developer.mozilla.org/es/docs/Web/API/File_System_API) · [Aplicaciones web instalables en ChromeOS](https://support.google.com/chromebook/answer/9658361)
- [Tauri 2 — Prerrequisitos](https://v2.tauri.app/start/prerequisites/) · [Distribución Debian](https://v2.tauri.app/distribute/debian/)
- [Configurar Linux en ChromeOS](https://support.google.com/chromebook/answer/9145439)

## Licencia

[MIT](LICENSE).
