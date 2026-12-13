<div align="center">

# ChromeOS File Explorer

**Explorador de archivos con la forma de trabajar del Explorador de Windows 11, para Chromebook — sin Linux, sin instaladores y sin cuentas.**

[![CI](https://github.com/vladimiracunadev-create/chromeos-file-explorer/actions/workflows/ci.yml/badge.svg)](https://github.com/vladimiracunadev-create/chromeos-file-explorer/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/vladimiracunadev-create/chromeos-file-explorer?include_prereleases&label=release)](https://github.com/vladimiracunadev-create/chromeos-file-explorer/releases)
[![Licencia](https://img.shields.io/badge/licencia-MIT-blue.svg)](LICENSE)
[![Instalable](https://img.shields.io/badge/ChromeOS-instalable%20desde%20Chrome-4285F4?logo=googlechrome&logoColor=white)](https://vladimiracunadev-create.github.io/chromeos-file-explorer/)
[![Tauri](https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white)](https://v2.tauri.app/)
[![Rust](https://img.shields.io/badge/Rust-stable-000000?logo=rust&logoColor=white)](https://www.rust-lang.org/)

[**Abrir e instalar la aplicación**](https://vladimiracunadev-create.github.io/chromeos-file-explorer/) · [Instalación](#instalación) · [Uso](#uso) · [Atajos](#atajos-de-teclado) · [Comparativa](docs/COMPARATIVA.md) · [Arquitectura](docs/ARQUITECTURA.md) · [Estado del proyecto](#estado-del-proyecto)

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
- Enviar a la papelera **sin eliminación permanente**: en ChromeOS el elemento se mueve a la carpeta `.Papelera` de la carpeta concedida, desde donde se puede recuperar con Archivos de ChromeOS; en Linux se usa `gio trash`.
- Abrir archivos con la aplicación asociada de ChromeOS.
- Búsqueda recursiva por nombre, con límites explícitos (máximo 1.000 coincidencias sobre 50.000 entradas examinadas).
- Listado acotado a 10.000 elementos por carpeta, con aviso visible cuando se trunca.

### Seguridad por diseño
- **Solo lo que concedes.** En ChromeOS el acceso lo otorga el propio sistema mediante el selector de Archivos; la aplicación no puede salir de esas carpetas y toda ruta se valida contra ellas antes de cada operación.
- Los permisos se recuerdan entre sesiones (los *handles* se guardan en IndexedDB) y se pueden retirar en cualquier momento con clic derecho sobre la carpeta en el panel lateral.
- Se rechazan los nombres inválidos (`.`, `..`, con `/`, `\` o `\0`) y copiar o mover una carpeta dentro de sí misma.
- Toda escritura comprueba antes que el destino no existe: si existe, la operación falla en lugar de sobrescribir.
- En la versión Linux (Tauri): rutas canonizadas contra `$HOME`, `/mnt/chromeos` y `/mnt/shared`, sin seguir enlaces simbólicos, copia con `create_new`, movimiento con `mv -nT`, CSP restrictiva y permisos mínimos (`core:default`).
- No hay servidor, telemetría ni red: la aplicación no envía nada a ninguna parte.

Detalle completo en [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md) y [SECURITY.md](SECURITY.md).

## Instalación

Un Chromebook admite tres familias de aplicaciones —web, Android y Linux— y el proyecto publica un instalador para cada una. Elige una fila; no hace falta más de una.

| Vía | Qué instalas | Esfuerzo | Necesita Linux | Necesita Terminal |
| --- | --- | --- | --- | --- |
| **A. Desde Chrome** (recomendada) | La aplicación web instalable | Dos clics | No | No |
| **B. APK** (Android) | `chromeos-file-explorer_0.2.0.apk` | Activar ADB una vez | Sí | Sí |
| **C. Google Play** | `chromeos-file-explorer_0.2.0.aab` publicado por ti | Cuenta de desarrollador | No | No |
| **D. AppImage** (Linux) | `chromeos-file-explorer_0.2.0_amd64.AppImage` | Dar permiso de ejecución | Sí | Sí |
| **E. Paquete `.deb`** (Linux) | `chromeos-file-explorer_0.2.0_amd64.deb` | `sudo apt install` | Sí | Sí |
| **F. Servirla tú** | `chromeos-file-explorer_0.2.0_web.zip` | Un servidor HTTPS | No | No |

Las tres primeras son **la misma aplicación**: A se instala desde el navegador, B y C la empaquetan en un contenedor Android. D y E son la versión nativa de Linux, con backend en Rust. Todas respetan las mismas garantías: nunca sobrescriben y no borran en permanente.

### A — desde Chrome, sin Linux (recomendada)

1. Abre <https://vladimiracunadev-create.github.io/chromeos-file-explorer/> en **Chrome**.
2. En la barra de direcciones pulsa el icono **Instalar** (o menú **⋮ → Transmitir, guardar y compartir → Instalar página como aplicación**).
3. La aplicación queda en el **lanzador de ChromeOS** y se abre en su propia ventana, sin barra de navegador.
4. Dentro, pulsa **Agregar carpeta…**: se abre el selector de Archivos de ChromeOS. Elige *Mis archivos*, *Descargas*, una carpeta de Drive o una unidad USB y acepta el permiso de edición.

Requisitos: **Chrome 86 o superior** —la versión que estrenó la File System Access API—, es decir cualquier ChromeOS actualizado. Firefox y Safari no admiten esta API.

### B — APK en el lanzador de Android

Descarga el `.apk` del [release](https://github.com/vladimiracunadev-create/chromeos-file-explorer/releases/latest) y, en la Terminal de Linux del Chromebook:

```bash
adb connect arc
adb install chromeos-file-explorer_0.2.0.apk
```

Antes hay que activar **Configuración → Desarrolladores → Desarrollar aplicaciones Android → Depuración por ADB**, lo que reinicia el equipo. Es un trámite de una sola vez; después la aplicación aparece como cualquier app Android.

### C — Google Play

El release incluye el `.aab` listo para subir a Play Console. Publicarlo requiere **tu** cuenta de desarrollador de Google Play (25 USD, pago único) y la revisión de Google. Una vez publicado se instala desde la Play Store del Chromebook, sin ADB y sin Linux.

### D — AppImage en Crostini, sin instalar

```bash
chmod +x chromeos-file-explorer_0.2.0_amd64.AppImage
./chromeos-file-explorer_0.2.0_amd64.AppImage
```

No instala nada en el sistema: es un único archivo ejecutable. Útil para probar sin tocar el contenedor.

### E — paquete `.deb` en Crostini

**ChromeOS no instala `.deb` con doble clic** desde la versión 145: hay que usar la Terminal de Linux (x86_64, Debian 12 o superior).

```bash
cd ~/Downloads
curl -LO https://github.com/vladimiracunadev-create/chromeos-file-explorer/releases/latest/download/chromeos-file-explorer_0.2.0_amd64.deb
curl -LO https://github.com/vladimiracunadev-create/chromeos-file-explorer/releases/latest/download/SHA256SUMS
sha256sum --check --ignore-missing SHA256SUMS
sudo apt install ./chromeos-file-explorer_0.2.0_amd64.deb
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
| Conceder una carpeta | Botón **Agregar carpeta…** en el panel lateral |
| Retirar una carpeta | Clic derecho sobre ella en el panel lateral |
| Abrir una carpeta o un archivo | Doble clic, o `Enter` con el elemento seleccionado |
| Escribir una ruta | Clic en el espacio libre de la barra de ruta, o `Ctrl+L` |
| Buscar en la carpeta actual | Cuadro **Buscar** o `Ctrl+F`, y `Enter` |
| Cambiar el diseño de la vista | Menú **Ver**, botones de la barra de estado o `Ctrl+1/2/3` |
| Ordenar | Clic en la cabecera de columna o menú **Ordenar** |
| Anclar una carpeta a Favoritos | Botón **Anclar**; para quitarla, clic derecho sobre el favorito |
| Recuperar algo de la papelera | Carpeta `.Papelera` dentro de la carpeta concedida (`Ctrl+H` para verla) |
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
| Funciona sin activar Linux | **Sí** | Sí | No | No |
| Interfaz estilo Windows 11 | **Sí** | No | No | No |
| Pestañas | **Sí** | Sí | Sí | Sí |
| Ruta por segmentos | **Sí** | Sí | Sí | Sí |
| Panel de detalles | **Sí** | Sí | Sí | No |
| Eliminación permanente | **No (por diseño)** | Sí | Sí | Sí |
| Sobrescribe archivos al copiar | **Nunca** | Pregunta | Pregunta | Pregunta |
| Alcance del acceso | Solo las carpetas concedidas | Todo el perfil | Todo `$HOME` | Todo `$HOME` |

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

El backend de ChromeOS se prueba contra el sistema de archivos del navegador —la misma API, sin diálogos del sistema— abriendo `/pruebas/fsa.html` con `pnpm dev:web`: 42 comprobaciones de listado, creación, renombrado, copia, movimiento, papelera, búsqueda y rechazo de operaciones peligrosas.

Estructura del proyecto, decisiones y flujo de datos: **[docs/ARQUITECTURA.md](docs/ARQUITECTURA.md)**.

## Estado del proyecto

Versión **0.2.0**, publicada el 8 de diciembre de 2026. Se declara solo lo verificado:

| Comprobación | Estado |
| --- | --- |
| Backend de ChromeOS (`src/fsa.ts`) contra un sistema de archivos real del navegador | ✅ 42/42 en `pruebas/fsa.html` |
| Pruebas unitarias de la lógica de presentación (`node --test`) | ✅ en CI y en local |
| Comprobación de tipos (`tsc --noEmit`) y builds `web`, `demo` y Tauri | ✅ en CI y en local |
| Pruebas Rust (`cargo test`: nombres inválidos, no sobrescritura) | ✅ en CI |
| Compilación del `.deb` sobre `debian:bookworm` | ✅ en CI |
| Instalación y funcionamiento del paquete `.deb` en Debian/Crostini de un Chromebook real | ✅ funcional y operativa, sin problemas |
| Manifiesto e iconos de la aplicación instalable | ✅ validados (192, 512 y *maskable* 512) |
| Interfaz sobre archivos reales a 1366 × 768, 820 × 620 y 640 × 560: teclado completo, menú contextual, selección múltiple, crear, renombrar, copiar, papelera y reapertura de la sesión | ✅ en un navegador de escritorio |
| Rendimiento con 3.000 archivos en una carpeta | ✅ medido: 2,3 s hasta ver la carpeta y 4,9 s hasta completar tamaños y fechas, en un equipo de escritorio |
| Registro del service worker (uso sin conexión) | ⚠️ no verificable en el navegador embebido de pruebas; se comprueba en el Chromebook |
| Vía web en un Chromebook real: permisos del selector, Drive, USB, rendimiento y consumo | ⏳ **pendiente** |

No uses la aplicación sobre archivos críticos antes de validarla con archivos de prueba. Las transferencias de varios elementos pueden quedar parcialmente completadas ante un error: la aplicación lo avisa, pero conviene revisar origen y destino. El plan de aceptación está en [docs/VALIDACION.md](docs/VALIDACION.md) y la evolución prevista en [docs/ROADMAP.md](docs/ROADMAP.md).

## Contribuir

Las incidencias y los *pull requests* son bienvenidos: lee [CONTRIBUTING.md](CONTRIBUTING.md) y el [código de conducta](CODE_OF_CONDUCT.md). Para reportar un problema de seguridad, sigue [SECURITY.md](SECURITY.md).

## Referencias

- [File System Access API](https://developer.mozilla.org/es/docs/Web/API/File_System_API) · [Aplicaciones web instalables en ChromeOS](https://support.google.com/chromebook/answer/9658361)
- [Tauri 2 — Prerrequisitos](https://v2.tauri.app/start/prerequisites/) · [Distribución Debian](https://v2.tauri.app/distribute/debian/)
- [Configurar Linux en ChromeOS](https://support.google.com/chromebook/answer/9145439)

## Licencia

[MIT](LICENSE).
