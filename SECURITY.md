# Política de seguridad

## Versiones con soporte

| Versión | Soporte |
| --- | --- |
| 0.1.x | ✅ |
| < 0.1 | ❌ |

Mientras el proyecto esté en 0.x, solo la última versión publicada recibe correcciones.

## Reportar una vulnerabilidad

**No abras una incidencia pública.** Usa el aviso privado de GitHub:

1. Pestaña **Security** del repositorio → **Report a vulnerability**.
2. Describe el problema, los pasos para reproducirlo y el impacto.
3. Indica versión, arquitectura y versión de ChromeOS/Debian.

Respuesta estimada: 7 días naturales para acusar recibo. El proyecto lo mantiene una persona en su tiempo libre; no hay compromiso de plazo de corrección ni programa de recompensas.

Si prefieres hacerlo público porque el riesgo es bajo y ya está mitigado, indícalo en la incidencia.

## Modelo de amenazas

**Dentro del alcance**

- Escapar del espacio de rutas autorizado (`$HOME`, `/mnt/chromeos`, `/mnt/shared`): `..`, enlaces simbólicos, nombres manipulados, rutas relativas.
- Sobrescribir o destruir datos del usuario en una operación que debería fallar.
- Ejecución de código a partir de nombres de archivo (inyección en el DOM, argumentos de comandos externos).
- Permisos de Tauri más amplios de lo necesario, o una CSP que permita cargar contenido remoto.

**Fuera del alcance**

- Carreras TOCTOU provocadas por otro proceso local que sustituye un archivo o un enlace entre la validación y la operación. La aplicación valida con `canonicalize` y `symlink_metadata`, pero no es un entorno aislado.
- Lo que ChromeOS comparte con el contenedor Linux: eso lo decide ChromeOS.
- Vulnerabilidades de WebKitGTK, GTK, `gio` o `xdg-open`; repórtalas a sus proyectos.
- Daño causado por ejecutar la aplicación como `root` (no está previsto ni soportado).

## Defensas implementadas

| Defensa | Dónde |
| --- | --- |
| Canonización y comprobación de raíz de cada ruta | `checked()` en `src-tauri/src/main.rs` |
| Rechazo de enlaces simbólicos y de las raíces en operaciones de escritura | `mutable()` |
| Rechazo de nombres `.`, `..`, con `/` o `\0`, y vacíos | `valid_name()` |
| El destino debe no existir (`create_new`, `mv -nT`, `vacant()`) | `copy_tree()`, `no_clobber_move()` |
| Sin eliminación permanente (solo `gio trash`) | `trash_item()` |
| `open_item` solo sobre archivos regulares | `open_item()` |
| CSP `default-src 'self'`, sin orígenes remotos | `src-tauri/tauri.conf.json` |
| Permisos mínimos de Tauri (`core:default`) | `src-tauri/capabilities/default.json` |
| Construcción del DOM con `textContent`, nunca `innerHTML` | `src/main.ts` |
| Límites de listado (10.000) y de búsqueda (1.000 / 50.000) | `list_dir()`, `search()` |

Pruebas automatizadas de estas garantías: `cargo test --manifest-path src-tauri/Cargo.toml`.

## Verificar lo que instalas

Cada *release* publica el `.deb` junto a `SHA256SUMS`:

```bash
sha256sum --check --ignore-missing SHA256SUMS
```

Los artefactos se compilan en GitHub Actions a partir del código de este repositorio; el registro de la ejecución es público. No se distribuye la aplicación por otros canales: desconfía de cualquier binario que no provenga de la página de *releases* de este repositorio.
