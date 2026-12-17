# Arquitectura

## Visión general

```
                       Interfaz (TypeScript, sin framework)
  index.html · src/style.css · src/main.ts · src/extras.ts · src/ui.ts · src/model.js
                                      │
                       src/api.ts     │  call(comando, argumentos) · caps
         ┌────────────────────────────┼────────────────────────────┐
         │ VITE_TARGET=web            │ VITE_TARGET=tauri          │ VITE_TARGET=demo
         ▼                            ▼                            ▼
  src/fsa.ts                   invoke() de Tauri              src/demo.ts
  File System Access API              │ IPC                   árbol en memoria
  + IndexedDB (permisos)              ▼                       (solo capturas)
         │                    src-tauri/src/main.rs ◄── cli.rs (Terminal, sin WebKit)
         │                 fsops · query · trash · archive
         ▼                            │ std::fs · renameat2 · gio trash · xdg-open
  Carpetas concedidas por             ▼
  el usuario en ChromeOS       Sistema de archivos del contenedor Linux
  (Mis archivos, Descargas,
   Drive, USB)
```

Los backends comparten los comandos básicos —`locations`, `list_dir`, `search`, `new_folder`, `new_file`, `rename_item`, `conflicts`, `transfer`, `cancel`, `trash_item`, `open_item`, `properties`, `read_head`— y dos garantías: nunca sobrescribir y no eliminar de forma permanente. Lo que solo existe en Linux (papelera con restauración, comprimidos, comparación, tamaño de carpetas, medidores, ventanas) se declara en `caps` (`src/api.ts`) y la interfaz lo oculta en los demás destinos.

El objetivo de despliegue se elige **al compilar** con `VITE_TARGET`, y cada backend se importa de forma dinámica, así que el paquete que instalas solo contiene el suyo.

## Decisiones

| Decisión | Motivo |
| --- | --- |
| **Aplicación web instalable como vía principal en ChromeOS** | ChromeOS dejó de instalar `.deb` gráficamente a partir de la versión 145, y exigir Crostini y Terminal deja fuera a la mayoría de los Chromebook. La File System Access API da acceso real al sistema de archivos con el permiso explícito del usuario y sin instalar nada más. |
| **Permisos por carpeta concedida, guardados en IndexedDB** | Es el modelo que ofrece Chrome: el usuario elige con el selector de Archivos de ChromeOS y puede retirar el acceso. Los *handles* se guardan para no volver a preguntar en cada sesión. |
| **Tauri 2 + WebKitGTK** para la vía Linux | El binario no empaqueta un navegador; usa el WebKitGTK del contenedor. Menos memoria en un Chromebook modesto. |
| **Sin framework de interfaz** | La aplicación es un árbol DOM pequeño y de redibujado explícito; evitar React/Vue reduce dependencias y tamaño. La CI limita el JS + CSS compilado a 120 KB. |
| **La validación de rutas vive en el backend, no en la interfaz** | La interfaz nunca decide qué es accesible: en Linux lo canoniza y valida Rust contra las raíces permitidas; en ChromeOS el propio navegador impide salir de las carpetas concedidas y `src/fsa.ts` resuelve cada ruta desde la raíz concedida. |
| **Lógica pura en `src/model.js`** | Ordenación, formato de tamaños, migas de pan y resumen de estado se prueban con `node --test` sin DOM ni Tauri. |
| **Iconos SVG propios** | Sin fuentes ni bibliotecas de iconos externas: menos dependencias y licencia limpia. |
| **`localStorage` para preferencias y sesión** | Suficiente para tema, densidad, perfil, vista, orden, ocultos, favoritos, panel de navegación y las carpetas que quedaron abiertas. |
| **Lista virtualizada** | Desde la 0.3.0 solo se dibujan las filas visibles más un margen (`visibleRange` en `src/model.js`, `paint` en `src/main.ts`). Ver [RENDIMIENTO.md](RENDIMIENTO.md). |
| **Metadatos en segundo plano (web)** | En la File System Access API, pedir tamaño y fecha uno por uno es lo caro: el listado entrega primero los nombres y completa tamaños y fechas en lotes. |
| **Un solo `Intl.DateTimeFormat`** | Formatear la fecha de 3.000 filas creando un formateador por fila costaba 443 ms; reutilizando uno, 10 ms. |
| **Cursor y ancla separados de la selección** | Es lo que hace que `Mayús` extienda desde el último elemento marcado y que las flechas sigan desde la fila activa, como en el Explorador de Windows. `nextIndex` y `pathRange` viven en `src/model.js` y se prueban con `node --test`. |

## Estructura del repositorio

```
.
├── index.html                 Esqueleto de la ventana (barras, paneles, diálogo)
├── src/
│   ├── main.ts                Estado, lista virtualizada, pestañas, paneles, atajos y menús
│   ├── extras.ts              Se carga bajo demanda: papelera, comprimidos, comparación,
│   │                          vista previa, preferencias, ayuda y Ctrl+K
│   ├── ui.ts                  Diálogos y utilidades de DOM
│   ├── model.js               Lógica pura y probable
│   ├── icons.ts               Iconos SVG de línea
│   ├── api.ts                 Selector de backend según VITE_TARGET y `caps`
│   ├── fsa.ts                 Backend de ChromeOS (File System Access API)
│   ├── env.d.ts               Tipos de VITE_TARGET y de los permisos de handle
│   ├── demo.ts                Sistema de archivos simulado (solo capturas)
│   └── style.css              Lenguaje visual Fluent (claro y oscuro)
├── src-tauri/
│   ├── src/main.rs            Comandos Tauri y arranque
│   ├── src/fsops.rs           Rutas autorizadas, copia, movimiento, renombrado
│   ├── src/query.rs           Búsqueda, propiedades, tamaños, comparación, medidores
│   ├── src/trash.rs           Enviar, listar y restaurar la papelera
│   ├── src/archive.rs         ZIP, TAR, TAR.GZ, TGZ y GZ
│   ├── src/cli.rs             Comandos de Terminal
│   ├── src/update.rs          Comando `actualizar`
│   ├── src/memory.rs          Aviso de falta de memoria
│   ├── tauri.conf.json        Ventana, CSP y empaquetado .deb
│   ├── capabilities/          Permisos mínimos (core:default)
│   └── icons/                 Iconos de la aplicación
├── android/                   Contenedor Android (TWA) para el APK y el AAB
├── scripts/                   Compilación en Crostini y capturas
├── public/                    Manifiesto, service worker e iconos de la app web
├── pruebas/fsa.html           Banco manual del backend de ChromeOS
├── tests/model.test.js        Pruebas unitarias de la interfaz
├── docs/                      Documentación y capturas
└── .github/workflows/         CI, GitHub Pages y publicación de releases
```

## Comandos del backend nativo

| Comando | Argumentos → resultado | Validaciones y notas |
| --- | --- | --- |
| `locations` | `() -> Vec<Location>` | Solo las raíces que existen y son carpetas |
| `list_dir` | `(path, hidden) -> Listing` | Corta en 10.000 entradas y lo señala con `truncated` |
| `search` | `(id, path, filters, hidden, max_results, max_scanned) -> Found` | Cancelable; topes duros de 10.000 resultados y 500.000 entradas |
| `new_folder` / `new_file` | `(path, name) -> ()` | `valid_name()`; nunca pisa un elemento existente |
| `rename_item` | `(path, name) -> ()` | `mutable()` + `rename_noreplace()` |
| `conflicts` | `(paths, destination) -> Vec<String>` | Solo lectura |
| `transfer` | `(id, paths, destination, cut, conflict) -> Outcome` | `conflict`: `rename`, `skip` o error; progreso por canal; cancelable |
| `cancel` | `(id) -> ()` | Marca la tarea para detenerse |
| `trash_item` | `(path) -> ()` | `mutable()` + `gio trash` |
| `trash_list` / `trash_restore` | `() -> Vec<Trashed>` / `(id, destination?) -> String` | Papelera personal; restaura sin sobrescribir |
| `open_item` | `(path) -> ()` | Solo archivos regulares; `xdg-open` |
| `properties` | `(path) -> Properties` | Solo lectura |
| `folder_size` | `(id, path) -> FolderSize` | Cancelable; tope de 500.000 entradas |
| `compare` | `(id, left, right, contents) -> Vec<Difference>` | Primer nivel; solo lectura |
| `read_head` | `(path, max) -> bytes` | Solo archivos normales, con tope |
| `meters` | `(path) -> Meters` | RAM de `/proc/meminfo` y disco con `statvfs` |
| `archive_list` / `archive_extract` / `archive_create` | ver `archive.rs` | Extracción y creación en temporal |
| `new_window` | `(path) -> ()` | `dir()`; se niega si falta memoria |

### Capas de seguridad

1. **`Roots::checked(path)`** — `fs::canonicalize` y comprobación de que la ruta resultante está bajo `$HOME`, `/mnt/chromeos` o `/mnt/shared`.
2. **`Roots::mutable(path)`** — resuelve la carpeta contenedora y examina el último componente sin seguirlo: rechaza enlaces simbólicos (también `enlace/`) y las propias raíces.
3. **`valid_name(name)`** — rechaza vacío, `.`, `..`, `/` y `\0`.
4. **`rename_noreplace` y `copy_item`** — el nombre definitivo se asigna sin reemplazo; las copias pasan por un temporal.
5. **CSP** — `default-src 'self'`, sin orígenes remotos.
6. **Capacidades Tauri** — solo `core:default`; sin complementos de sistema de archivos ni de shell.

### Límites deliberados

- No hay eliminación permanente de archivos del usuario. Lo único que se borra son temporales propios y el original de un movimiento entre discos ya verificado byte a byte.
- No se sobrescribe nunca: ante un conflicto se omite, se usa otro nombre o se informa el error.
- No se copian enlaces simbólicos: evita duplicar objetivos fuera del espacio autorizado.
- No se garantiza protección completa frente a procesos locales que cambien enlaces de forma concurrente (TOCTOU): es un explorador de usuario, no un sandbox.

## Backend de ChromeOS (`src/fsa.ts`)

El usuario concede carpetas con `showDirectoryPicker({ mode: 'readwrite' })`, que en ChromeOS abre el selector de la aplicación Archivos. Cada `FileSystemDirectoryHandle` se guarda en IndexedDB (base `chromeos-file-explorer`, almacén `roots`) con el nombre de la carpeta como clave, de modo que el acceso sobrevive al cierre de la aplicación.

Las rutas de la interfaz son virtuales: `/<carpeta concedida>/sub/archivo`. El primer segmento identifica la raíz y el resto se resuelve con `getDirectoryHandle` desde ella, así que **no hay forma de nombrar algo fuera de lo concedido**.

| Capa | Qué hace |
| --- | --- |
| `rootOf` / `directoryAt` | Resuelven la ruta virtual desde la raíz concedida; una raíz desconocida se rechaza |
| `ensurePermission` | `queryPermission` y, si hace falta, `requestPermission` dentro del gesto del usuario |
| `validName` | Rechaza vacío, `.`, `..`, `/`, `\` y `\0` |
| `vacant` | El destino debe no existir: ninguna escritura sobrescribe |
| `copyTree` | Copia recursiva; toma la lista de hijos **antes** de crear el destino, para que una copia no se alimente de lo que ella misma escribe |
| `moveEntry` | Copia y después `removeEntry`, nunca al revés |
| `transfer` | Rechaza copiar o mover una carpeta sobre sí misma o dentro de sí misma |
| `trash_item` | Mueve a `.Papelera` en la raíz concedida, con sufijo `(2)`, `(3)`… si el nombre ya está; no elimina nada |
| `fillMetadata` | Completa tamaño y fecha en lotes de 64 sobre las mismas entradas ya entregadas; hasta 200 archivos se resuelve antes de responder y, por encima, se avisa con el evento `explorer:listing-updated` cuando termina. Mientras tanto el tamaño es `-1`, que la interfaz muestra como «—», nunca como 0 B |
| `readable` | Traduce los errores del navegador (`NotFoundError`, `NotAllowedError`, cuota…) a mensajes en español que dicen qué hacer |

Límites: 10.000 entradas por carpeta y 1.000 coincidencias sobre 50.000 entradas examinadas en la búsqueda (fijos; los perfiles de recursos solo cambian los de la versión nativa).

`open_item` no puede delegar en el sistema como `xdg-open`: crea una URL de objeto con el contenido del archivo y la abre en una pestaña nueva, revocándola al minuto.

Este backend tiene un banco manual contra el sistema de archivos privado del navegador (OPFS), que implementa la misma interfaz: `pruebas/fsa.html` (pendiente de adaptar a la interfaz de comandos de la 0.3.0). Fue ahí donde se detectó, antes de publicar, que copiar una carpeta sobre sí misma entraba en recursión infinita.

## Flujo de una acción

`Ctrl+V` en la carpeta destino →
`action('paste')` pide confirmación →
`conflicts` y, si hay nombres ocupados, se pregunta *conservar ambos / omitir* →
`call('transfer', { id, paths, destination, cut, conflict, onProgress })` →
IPC → Rust: por cada ruta `mutable()` → `copy_item()` o `move_item()` →
`Outcome { done, skipped, errors, cancelled }` → la interfaz muestra el resultado y recarga los paneles visibles.

## Objetivos de compilación

El backend se decide **al compilar**, no en tiempo de ejecución (`src/api.ts`):

| Compilación | `VITE_TARGET` | Resultado |
| --- | --- | --- |
| `pnpm build:web` — la que se publica en GitHub Pages y se instala en ChromeOS | `web` (ver `.env.web`) | Las llamadas van a `src/fsa.ts`, sobre las carpetas que el usuario concede. Archivos reales. |
| `pnpm build` — la que empaqueta el `.deb` | sin definir (`tauri`) | Todas las llamadas van a `invoke()` de Tauri. |
| `pnpm build:demo` y `pnpm dev:demo` | `demo` (ver `.env.demo`) | Las llamadas van a `src/demo.ts`, un árbol en memoria de solo lectura, con un aviso permanente en la interfaz. |

Cada backend se importa de forma dinámica, así que Rollup deja fuera los otros dos: el paquete que instalas no contiene el código de demostración ni el del objetivo que no usa.

Se hizo así a propósito: con una detección en tiempo de ejecución, un fallo del puente habría hecho que la aplicación instalada mostrara un sistema de archivos falso. Ahora, si el backend no estuviera disponible, el error es visible.

El modo demostración sirve para revisar la interfaz en cualquier sistema operativo y para generar capturas reproducibles. Los parámetros de URL `?theme=`, `?view=`, `?path=` y `?details=1` fijan el estado inicial **solo** en ese modo; ver `scripts/capturas.sh`.

### Aplicación instalable

`public/manifest.webmanifest` declara `display: standalone`, `start_url` y `scope` relativos (para servirse bajo el subdirectorio de GitHub Pages) e iconos de 192, 512 y 512 *maskable*. `public/sw.js` es un service worker mínimo: red primero para el documento, para no servir una versión vieja, y caché primero para los recursos con huella en el nombre. Si el registro falla, la aplicación sigue funcionando con conexión.

## Pruebas

| Capa | Herramienta | Qué cubre |
| --- | --- | --- |
| Lógica de presentación | `node --test tests/*.test.js` (19 pruebas, en CI) | Orden, tamaños, migas, cursor y selección, ventana virtual de la lista, comandos, renombrado por lotes |
| Tipos | `tsc --noEmit` (CI) | Todo `src/` en modo estricto |
| Backend Rust | `cargo test` (CI, con `clippy` y `rustfmt`) | Rutas y enlaces, no sobrescritura, copias fallidas o canceladas, movimientos, papelera, comprimidos, búsqueda, comparación |
| Empaquetado | GitHub Actions | Compilación del `.deb` en Bookworm; instalación, actualización desde 0.2.0, reinstalación y desinstalación en Bookworm y Trixie |
| Backend de ChromeOS | `pruebas/fsa.html` (manual, fuera de CI) | Pendiente de adaptar a la 0.3.0 |

Lo que la CI **no** cubre: la interfaz sobre hardware real, el selector de carpetas de ChromeOS, Google Drive, unidades USB y el registro del service worker. Ese plan está en [VALIDACION.md](VALIDACION.md).
