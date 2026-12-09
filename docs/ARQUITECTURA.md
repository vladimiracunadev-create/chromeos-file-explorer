# Arquitectura

## Visión general

```
                       Interfaz (TypeScript, sin framework)
      index.html · src/style.css · src/main.ts · src/model.js · src/icons.ts
                                      │
                       src/api.ts     │  call(comando, argumentos)
         ┌────────────────────────────┼────────────────────────────┐
         │ VITE_TARGET=web            │ VITE_TARGET=tauri          │ VITE_TARGET=demo
         ▼                            ▼                            ▼
  src/fsa.ts                   invoke() de Tauri              src/demo.ts
  File System Access API              │ IPC                   árbol en memoria
  + IndexedDB (permisos)              ▼                       (solo capturas)
         │                 src-tauri/src/main.rs
         │                 checked() · mutable() · valid_name() · vacant()
         ▼                            │ std::fs · mv -nT · gio trash · xdg-open
  Carpetas concedidas por             ▼
  el usuario en ChromeOS       Sistema de archivos del contenedor Linux
  (Mis archivos, Descargas,
   Drive, USB)
```

Los tres backends exponen **la misma superficie de comandos** —`locations`, `list_dir`, `search`, `new_folder`, `new_file`, `rename_item`, `transfer`, `trash_item`, `open_item`, `properties`— y las mismas dos garantías: nunca sobrescribir y no eliminar de forma permanente. La interfaz no sabe cuál está debajo.

El objetivo de despliegue se elige **al compilar** con `VITE_TARGET`, y cada backend se importa de forma dinámica, así que el paquete que instalas solo contiene el suyo.

## Decisiones

| Decisión | Motivo |
| --- | --- |
| **Aplicación web instalable como vía principal en ChromeOS** | ChromeOS dejó de instalar `.deb` gráficamente a partir de la versión 145, y exigir Crostini y Terminal deja fuera a la mayoría de los Chromebook. La File System Access API da acceso real al sistema de archivos con el permiso explícito del usuario y sin instalar nada más. |
| **Permisos por carpeta concedida, guardados en IndexedDB** | Es el modelo que ofrece Chrome: el usuario elige con el selector de Archivos de ChromeOS y puede retirar el acceso. Los *handles* se guardan para no volver a preguntar en cada sesión. |
| **Tauri 2 + WebKitGTK** para la vía Linux | El binario no empaqueta un navegador; usa el WebKitGTK del contenedor. Menos memoria en un Chromebook modesto. |
| **Sin framework de interfaz** | La aplicación es un árbol DOM pequeño y de redibujado explícito; evitar React/Vue reduce dependencias y tamaño del *bundle* (~25 kB de JS). |
| **La validación de rutas vive en el backend, no en la interfaz** | La interfaz nunca decide qué es accesible: en Linux lo canoniza y valida Rust contra las raíces permitidas; en ChromeOS el propio navegador impide salir de las carpetas concedidas y `src/fsa.ts` resuelve cada ruta desde la raíz concedida. |
| **Lógica pura en `src/model.js`** | Ordenación, formato de tamaños, migas de pan y resumen de estado se prueban con `node --test` sin DOM ni Tauri. |
| **Iconos SVG propios** | Sin fuentes ni bibliotecas de iconos externas: menos dependencias y licencia limpia. |
| **`localStorage` para preferencias y sesión** | Suficiente para tema, vista, orden, ocultos, favoritos, panel de navegación y las carpetas que quedaron abiertas. SQLite está previsto para 0.3 (ver [ROADMAP.md](ROADMAP.md)). |
| **Metadatos en segundo plano, sin renderizado virtual** | En una carpeta de 3.000 archivos, pedir tamaño y fecha uno por uno costaba 4,8 s y dibujar las filas solo 0,7 s: el cuello de botella era la API, no el DOM. Por eso el listado entrega primero los nombres y completa tamaños y fechas en lotes, y por eso **no** se ha añadido renderizado virtual: no lo justifica ninguna medición. |
| **Un solo `Intl.DateTimeFormat`** | Formatear la fecha de 3.000 filas creando un formateador por fila costaba 443 ms; reutilizando uno, 10 ms. |
| **Cursor y ancla separados de la selección** | Es lo que hace que `Mayús` extienda desde el último elemento marcado y que las flechas sigan desde la fila activa, como en el Explorador de Windows. `nextIndex` y `pathRange` viven en `src/model.js` y se prueban con `node --test`. |

## Estructura del repositorio

```
.
├── index.html                 Esqueleto de la ventana (barras, paneles, diálogo)
├── src/
│   ├── main.ts                Estado, dibujado, acciones, atajos y menús
│   ├── model.js               Lógica pura y probable (orden, tamaños, migas)
│   ├── icons.ts               Iconos SVG de línea
│   ├── api.ts                 Selector de backend según VITE_TARGET
│   ├── fsa.ts                 Backend de ChromeOS (File System Access API)
│   ├── env.d.ts               Tipos de VITE_TARGET y de los permisos de handle
│   ├── demo.ts                Sistema de archivos simulado (solo capturas)
│   └── style.css              Lenguaje visual Fluent (claro y oscuro)
├── src-tauri/
│   ├── src/main.rs            Comandos y validaciones + pruebas Rust
│   ├── tauri.conf.json        Ventana, CSP y empaquetado .deb
│   ├── capabilities/          Permisos mínimos (core:default)
│   └── icons/                 Iconos de la aplicación
├── scripts/
│   ├── build-chromeos.sh      Compilación guiada en Crostini
│   └── capturas.sh            Capturas reproducibles de la documentación
├── public/                    Manifiesto, service worker e iconos de la app web
├── pruebas/fsa.html           Banco de pruebas del backend de ChromeOS
├── tests/model.test.js        Pruebas unitarias de la interfaz
├── docs/                      Documentación y capturas
└── .github/workflows/         CI (build + pruebas) y publicación de releases
```

## Comandos del backend

| Comando | Firma | Validaciones |
| --- | --- | --- |
| `locations` | `() -> Vec<Location>` | Devuelve solo las raíces que existen y son carpetas |
| `list_dir` | `(path, hidden) -> Listing` | `dir()`; corta en 10.000 entradas y lo señala con `truncated` |
| `search` | `(path, query, hidden) -> Vec<Entry>` | Recorrido iterativo; corta en 1.000 coincidencias o 50.000 entradas |
| `new_folder` / `new_file` | `(path, name) -> ()` | `valid_name()` + `vacant()`: nunca pisa un elemento existente |
| `rename_item` | `(path, name) -> ()` | `mutable()` + `mv -nT`, comprobando que el origen desapareció |
| `transfer` | `(paths, destination, cut) -> ()` | Rechaza copiar una carpeta dentro de sí misma; copia con `create_new` |
| `trash_item` | `(path) -> ()` | `gio trash`; error explícito si la unidad no la admite |
| `open_item` | `(path) -> ()` | Solo archivos regulares; `xdg-open` |
| `properties` | `(path) -> Entry` | Solo lectura, con `symlink_metadata` |

### Capas de seguridad

1. **`checked(path)`** — `fs::canonicalize` y comprobación de que la ruta resultante está bajo `$HOME`, `/mnt/chromeos` o `/mnt/shared`. Resuelve `..`, enlaces y rutas relativas antes de comparar.
2. **`mutable(path)`** — además rechaza enlaces simbólicos (`symlink_metadata`) y las propias raíces.
3. **`valid_name(name)`** — rechaza vacío, `.`, `..`, `/` y `\0`.
4. **`vacant(path)`** — el destino debe no existir; copias con `OpenOptions::create_new`.
5. **CSP** — `default-src 'self'`, sin orígenes remotos; la ventana no carga contenido de red.
6. **Capacidades Tauri** — solo `core:default`; sin complementos de sistema de archivos ni de shell con permisos amplios.

### Límites deliberados

- No hay eliminación permanente: el peor caso de un fallo es un archivo en la papelera.
- No se sobrescribe nunca: ante un conflicto, la operación falla y lo informa.
- No se copian enlaces simbólicos: evita duplicar objetivos fuera del espacio autorizado.
- No se garantiza protección frente a procesos locales que cambien enlaces de forma concurrente (TOCTOU): es un explorador de usuario, no un sandbox.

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

Mismos límites que la versión Rust: 10.000 entradas por carpeta, 1.000 coincidencias sobre 50.000 entradas examinadas en la búsqueda.

`open_item` no puede delegar en el sistema como `xdg-open`: crea una URL de objeto con el contenido del archivo y la abre en una pestaña nueva, revocándola al minuto.

Este backend se prueba contra el sistema de archivos privado del navegador (OPFS), que implementa la misma interfaz: `pruebas/fsa.html`, 42 comprobaciones. Fue ahí donde se detectó, antes de publicar, que copiar una carpeta sobre sí misma entraba en recursión infinita.

## Flujo de una acción

`Ctrl+V` en la carpeta destino →
`action('paste')` pide confirmación →
`call('transfer', { paths, destination, cut })` →
IPC → Rust `transfer` → por cada ruta: `mutable()` → `vacant()` → `copy_tree()` o `mv -nT` →
`Ok(())` o `Err(mensaje)` → la interfaz muestra el aviso y recarga el listado con `navigate(path, 'refresh')`.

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
| Backend de ChromeOS | `pruebas/fsa.html` sobre OPFS | Las diez operaciones de extremo a extremo, los rechazos (nombre ocupado, nombre inválido, carpeta dentro de sí misma, ruta fuera de lo concedido, carpeta desaparecida), la entrega en dos fases de una carpeta grande y el aviso de cuántos elementos quedaron hechos si una operación múltiple falla a la mitad |
| Lógica de presentación | `node --test tests/model.test.js` | Orden natural con carpetas primero, formato de tamaños, migas de pan, etiquetas de tipo, resumen de estado, y el movimiento del cursor y la extensión de la selección con el teclado |
| Tipos | `tsc --noEmit` | Todo `src/` en modo estricto |
| Backend Rust | `cargo test` | Nombres inválidos, destino ocupado, no sobrescritura al copiar |
| Empaquetado | GitHub Actions sobre `debian:bookworm` | Que el `.deb` se genera |

Lo que **no** cubren: la instalación y el uso reales en un Chromebook, el selector de carpetas de ChromeOS (no se puede automatizar), Google Drive y las unidades USB, el registro del service worker y el rendimiento con muchos archivos. Ese plan está en [VALIDACION.md](VALIDACION.md).
