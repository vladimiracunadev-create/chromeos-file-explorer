# Política de seguridad

## Versiones con soporte

| Versión | Soporte |
| --- | --- |
| 0.3.x | ✅ |
| < 0.3 | ❌ |

Mientras el proyecto esté en 0.x, solo la última versión publicada recibe correcciones.

> **Si usas el `.deb` 0.2.0, actualiza a la 0.3.0.** En la 0.2.0, enviar a la papelera la ruta de un enlace simbólico terminada en `/` movía a la papelera la carpeta real a la que apuntaba. Está corregido en la 0.3.0; detalle en [CHANGELOG.md](CHANGELOG.md#030---2026-12-17).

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

Versión web, PWA y APK (`src/fsa.ts`):

| Defensa | Dónde |
| --- | --- |
| Acceso limitado a las carpetas concedidas; toda ruta se resuelve desde esa raíz | `rootOf()`, `directoryAt()` |
| Permiso comprobado antes de cada operación, y retirable desde el panel lateral | `ensurePermission()`, `removeLocation()` |
| Rechazo de copiar o mover una carpeta sobre sí misma o dentro de sí misma | `transfer` |
| La copia recursiva fija la lista de hijos antes de crear el destino | `copyTree()` |
| Se comprueba que el destino no exista antes de escribir | `vacant()` |
| Sin eliminación permanente: la papelera es una carpeta dentro de la raíz concedida | `trash_item` |
| Errores del navegador traducidos a mensajes propios | `readable()` |

Versión de Linux (`src-tauri/src/`):

| Defensa | Dónde |
| --- | --- |
| Canonización y comprobación de raíz de cada ruta | `Roots::checked()` en `fsops.rs` |
| Rechazo de enlaces simbólicos (también `enlace/` y `enlace/.`) y de las raíces en operaciones de escritura | `Roots::mutable()` |
| Rechazo de nombres `.`, `..`, con `/` o `\0`, y vacíos | `valid_name()` |
| Renombrado sin reemplazo: `renameat2` con `RENAME_NOREPLACE`, o reserva exclusiva del nombre | `rename_noreplace()` |
| Copia a un temporal; el nombre definitivo se da solo al terminar | `copy_item()` |
| Al mover entre discos, verificación byte a byte antes de retirar el original | `move_item()`, `same_tree()` |
| Sin eliminación permanente de archivos del usuario: `gio trash` y restauración | `trash.rs` |
| Extracción en temporal, sin enlaces ni rutas que salgan del destino, con límites de entradas y de tamaño | `archive.rs` |
| `open_item` solo sobre archivos regulares | `main.rs` |
| `actualizar` comprueba que el `.deb` sea de este paquete antes de cerrar la app o instalar | `update.rs` |
| CSP `default-src 'self'`, sin orígenes remotos | `src-tauri/tauri.conf.json` |
| Permisos mínimos de Tauri (`core:default`) | `src-tauri/capabilities/default.json` |

Los nombres de archivo se insertan en el DOM como texto (`textContent`), y la vista previa de texto nunca interpreta HTML.

Pruebas automatizadas del backend de Linux, que corren en CI: `cargo test --manifest-path src-tauri/Cargo.toml`. El backend de ChromeOS tiene un banco manual (`pruebas/fsa.html`) que no corre en CI y está pendiente de actualizar a la 0.3.0.

## Verificar lo que instalas

La aplicación instalable se sirve desde GitHub Pages, compilada por GitHub Actions a partir del código de este repositorio; el registro de cada despliegue es público. Instálala solo desde <https://vladimiracunadev-create.github.io/chromeos-file-explorer/>.

Cada *release* publica además el `.deb` y el zip de la aplicación web junto a `SHA256SUMS`:

```bash
sha256sum --check --ignore-missing SHA256SUMS
```

Los artefactos se compilan en GitHub Actions a partir del código de este repositorio; el registro de la ejecución es público. No se distribuye la aplicación por otros canales: desconfía de cualquier binario, o de cualquier copia de la aplicación web, que no provenga de este repositorio o de su GitHub Pages.
