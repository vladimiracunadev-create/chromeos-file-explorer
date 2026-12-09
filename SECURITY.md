# Política de seguridad

## Versiones con soporte

| Versión | Soporte |
| --- | --- |
| 0.2.x | ✅ |
| < 0.2 | ❌ |

Mientras el proyecto esté en 0.x, solo la última versión publicada recibe correcciones.

## Reportar una vulnerabilidad

**No abras una incidencia pública.** Usa el aviso privado de GitHub:

1. Pestaña **Security** del repositorio → **Report a vulnerability**.
2. Describe el problema, los pasos para reproducirlo y el impacto.
3. Indica la versión, la vía que usas (aplicación instalable en Chrome o paquete `.deb`) y la versión de Chrome/ChromeOS o de Debian.

Respuesta estimada: 7 días naturales para acusar recibo. El proyecto lo mantiene una persona en su tiempo libre; no hay compromiso de plazo de corrección ni programa de recompensas.

Si prefieres hacerlo público porque el riesgo es bajo y ya está mitigado, indícalo en la incidencia.

## Modelo de amenazas

La aplicación tiene dos backends con el mismo contrato: el de ChromeOS (`src/fsa.ts`, File System Access API) y el de Linux (`src-tauri/src/main.rs`, Rust). El modelo de amenazas se aplica a los dos.

**Dentro del alcance**

- Escapar del espacio autorizado: en ChromeOS, operar fuera de las carpetas que el usuario concedió; en Linux, salir de `$HOME`, `/mnt/chromeos` o `/mnt/shared` mediante `..`, enlaces simbólicos, nombres manipulados o rutas relativas.
- Que una carpeta concedida siga siendo accesible después de que el usuario la retire del panel lateral.
- Sobrescribir o destruir datos del usuario en una operación que debería fallar.
- Ejecución de código a partir de nombres de archivo (inyección en el DOM, argumentos de comandos externos).
- Permisos de Tauri más amplios de lo necesario, o una CSP que permita cargar contenido remoto.

**Fuera del alcance**

- Carreras TOCTOU provocadas por otro proceso local que sustituye un archivo o un enlace entre la validación y la operación. La aplicación valida con `canonicalize` y `symlink_metadata`, pero no es un entorno aislado.
- Lo que ChromeOS concede o comparte: el alcance del acceso lo decide el propio sistema, mediante su selector de archivos o el uso compartido con Linux.
- La política de permisos de Chrome sobre los *handles* guardados: cuándo los recuerda, cuándo vuelve a preguntar y cuándo los descarta.
- Vulnerabilidades de WebKitGTK, GTK, `gio` o `xdg-open`; repórtalas a sus proyectos.
- Daño causado por ejecutar la aplicación como `root` (no está previsto ni soportado).

## Defensas implementadas

| Defensa | Dónde |
| --- | --- |
| Acceso limitado a las carpetas concedidas por el usuario; toda ruta se resuelve desde esa raíz, nunca por el sistema de archivos | `rootOf()`, `directoryAt()` en `src/fsa.ts` |
| Permiso comprobado antes de cada operación, y retirable desde el panel lateral | `ensurePermission()`, `removeLocation()` |
| Rechazo de copiar o mover una carpeta sobre sí misma o dentro de sí misma | `transfer` en `src/fsa.ts` y `src-tauri/src/main.rs` |
| La copia recursiva fija la lista de hijos antes de crear el destino, para no alimentarse de lo que escribe | `copyTree()` |
| Sin eliminación permanente: la papelera es una carpeta dentro de la raíz concedida | `trash_item` en `src/fsa.ts` |
| Errores del navegador traducidos sin exponer rutas ni detalles internos | `readable()` |
| Canonización y comprobación de raíz de cada ruta | `checked()` en `src-tauri/src/main.rs` |
| Rechazo de enlaces simbólicos y de las raíces en operaciones de escritura | `mutable()` |
| Rechazo de nombres `.`, `..`, con `/` o `\0`, y vacíos | `valid_name()` |
| El destino debe no existir (`create_new`, `mv -nT`, `vacant()`) | `copy_tree()`, `no_clobber_move()` |
| Sin eliminación permanente (solo `gio trash`) | `trash_item()` |
| `open_item` solo sobre archivos regulares | `open_item()` |
| CSP `default-src 'self'`, sin orígenes remotos | `src-tauri/tauri.conf.json` |
| Permisos mínimos de Tauri (`core:default`) | `src-tauri/capabilities/default.json` |
| Construcción del DOM con `textContent`, nunca `innerHTML` | `src/main.ts` |
| Límites de listado (10.000) y de búsqueda (1.000 / 50.000) | `list_dir()`, `search()`, en ambos backends |

Pruebas automatizadas de estas garantías:

- Backend de ChromeOS: `pnpm dev:web` y abrir `/pruebas/fsa.html` — 42 comprobaciones contra un sistema de archivos real del navegador, incluidas las de rechazo.
- Backend de Linux: `cargo test --manifest-path src-tauri/Cargo.toml`.

## Verificar lo que instalas

La aplicación instalable se sirve desde GitHub Pages, compilada por GitHub Actions a partir del código de este repositorio; el registro de cada despliegue es público. Instálala solo desde <https://vladimiracunadev-create.github.io/chromeos-file-explorer/>.

Cada *release* publica además el `.deb` y el zip de la aplicación web junto a `SHA256SUMS`:

```bash
sha256sum --check --ignore-missing SHA256SUMS
```

Los artefactos se compilan en GitHub Actions a partir del código de este repositorio; el registro de la ejecución es público. No se distribuye la aplicación por otros canales: desconfía de cualquier binario, o de cualquier copia de la aplicación web, que no provenga de este repositorio o de su GitHub Pages.
