# Arquitectura

## Visión general

```
┌──────────────────────── Ventana Tauri (WebKitGTK) ────────────────────────┐
│  Interfaz (TypeScript, sin framework)                                     │
│  index.html · src/style.css · src/main.ts · src/model.js · src/icons.ts   │
│                                   │                                       │
│                      src/api.ts   │  call(comando, argumentos)            │
│                       ┌───────────┴───────────┐                           │
│                       │                       │                           │
│            invoke() de Tauri          src/demo.ts (navegador)             │
└───────────────────────┼───────────────────────────────────────────────────┘
                        │ IPC
┌───────────────────────▼───────────────────────────────────────────────────┐
│  Backend (Rust, src-tauri/src/main.rs)                                    │
│  checked() → canoniza y valida contra las raíces permitidas               │
│  locations · list_dir · search · new_folder · new_file · rename_item      │
│  transfer · trash_item · open_item · properties                           │
└───────────────────────┬───────────────────────────────────────────────────┘
                        │ std::fs · mv · gio trash · xdg-open
                   Sistema de archivos del contenedor Linux (Crostini)
```

## Decisiones

| Decisión | Motivo |
| --- | --- |
| **Tauri 2 + WebKitGTK** en vez de Electron | El binario no empaqueta un navegador; usa el WebKitGTK del contenedor. Menos memoria en un Chromebook modesto. |
| **Sin framework de interfaz** | La aplicación es un árbol DOM pequeño y de redibujado explícito; evitar React/Vue reduce dependencias y tamaño del *bundle* (~25 kB de JS). |
| **Toda la validación de rutas en Rust** | La interfaz nunca decide qué es accesible; el backend canoniza cada ruta y la compara con las raíces permitidas. |
| **Lógica pura en `src/model.js`** | Ordenación, formato de tamaños, migas de pan y resumen de estado se prueban con `node --test` sin DOM ni Tauri. |
| **Iconos SVG propios** | Sin fuentes ni bibliotecas de iconos externas: menos dependencias y licencia limpia. |
| **`localStorage` para preferencias** | Suficiente para tema, vista, orden, ocultos y favoritos. SQLite está previsto para 0.3 (ver [ROADMAP.md](ROADMAP.md)). |

## Estructura del repositorio

```
.
├── index.html                 Esqueleto de la ventana (barras, paneles, diálogo)
├── src/
│   ├── main.ts                Estado, dibujado, acciones, atajos y menús
│   ├── model.js               Lógica pura y probable (orden, tamaños, migas)
│   ├── icons.ts               Iconos SVG de línea
│   ├── api.ts                 Puente: invoke() de Tauri o modo demostración
│   ├── demo.ts                Sistema de archivos simulado (solo navegador)
│   └── style.css              Lenguaje visual Fluent (claro y oscuro)
├── src-tauri/
│   ├── src/main.rs            Comandos y validaciones + pruebas Rust
│   ├── tauri.conf.json        Ventana, CSP y empaquetado .deb
│   ├── capabilities/          Permisos mínimos (core:default)
│   └── icons/                 Iconos de la aplicación
├── scripts/
│   ├── build-chromeos.sh      Compilación guiada en Crostini
│   └── capturas.sh            Capturas reproducibles de la documentación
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

## Flujo de una acción

`Ctrl+V` en la carpeta destino →
`action('paste')` pide confirmación →
`call('transfer', { paths, destination, cut })` →
IPC → Rust `transfer` → por cada ruta: `mutable()` → `vacant()` → `copy_tree()` o `mv -nT` →
`Ok(())` o `Err(mensaje)` → la interfaz muestra el aviso y recarga el listado con `navigate(path, 'refresh')`.

## Modo demostración

El modo se decide **al compilar**, no en tiempo de ejecución (`src/api.ts`):

| Compilación | `VITE_DEMO` | Resultado |
| --- | --- | --- |
| `pnpm build` — la que empaqueta el `.deb` | sin definir | Todas las llamadas van a `invoke()`. `src/demo.ts` **no entra en el paquete**: Rollup lo descarta porque solo se importa de forma dinámica dentro de la rama de demostración. |
| `pnpm build:demo` y `pnpm dev:web` | `1` (ver `.env.demo`) | Las llamadas van a `src/demo.ts`, un árbol en memoria de solo lectura. La interfaz muestra un aviso permanente y las operaciones de escritura devuelven un error explicativo. |

Se hizo así a propósito: con una detección en tiempo de ejecución, un fallo del puente IPC habría hecho que la aplicación instalada mostrara un sistema de archivos falso. Ahora, si el puente no estuviera disponible, `invoke()` lanza un error visible.

Sirve para revisar la interfaz en cualquier sistema operativo y para generar capturas reproducibles. Los parámetros de URL `?theme=`, `?view=`, `?path=` y `?details=1` fijan el estado inicial **solo** en este modo; ver `scripts/capturas.sh`.

## Pruebas

| Capa | Herramienta | Qué cubre |
| --- | --- | --- |
| Lógica de presentación | `node --test tests/model.test.js` | Orden natural con carpetas primero, formato de tamaños, migas de pan, etiquetas de tipo, resumen de estado |
| Tipos | `tsc --noEmit` | Todo `src/` en modo estricto |
| Backend | `cargo test` | Nombres inválidos, destino ocupado, no sobrescritura al copiar |
| Empaquetado | GitHub Actions sobre `debian:bookworm` | Que el `.deb` se genera |

Lo que **no** cubren: operaciones reales sobre un Chromebook, papelera en unidades externas, rendimiento con muchos archivos. Ese plan está en [VALIDACION.md](VALIDACION.md).
