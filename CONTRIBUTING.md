# Cómo contribuir

Gracias por tu interés. Este proyecto es pequeño y tiene reglas explícitas: léelas antes de abrir un *pull request*.

## Antes de empezar

- Busca si ya existe una incidencia sobre el tema.
- Para cambios grandes (una función nueva, un cambio de arquitectura), abre primero una incidencia y acordemos el alcance.
- Lee [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md): explica por qué la aplicación está hecha así.

## Entorno

```bash
pnpm install
pnpm dev:web      # aplicación real en el navegador: carpetas concedidas (cualquier sistema operativo)
pnpm dev:demo     # interfaz con datos simulados, para capturas
pnpm tauri dev    # versión Linux completa; requiere Rust y WebKitGTK 4.1
```

Hay tres backends con la misma superficie de comandos, elegidos **al compilar** con `VITE_TARGET` (`web` → `src/fsa.ts`, `tauri` → Rust, `demo` → `src/demo.ts`) y cargados con importación dinámica, de modo que cada paquete contiene solo el suyo. Nunca en tiempo de ejecución: **no introduzcas rutas que puedan servir datos simulados en la aplicación instalada.**

Si tocas `src/fsa.ts`, ejecuta su banco de pruebas y añade un caso para lo que cambies:

```bash
pnpm dev:web      # y abre http://127.0.0.1:5173/pruebas/fsa.html
```

Ejecuta `src/fsa.ts` contra el sistema de archivos privado del navegador —la misma API que las carpetas concedidas, sin diálogos del sistema— y no toca ningún archivo del equipo. No corre en CI y sus casos de búsqueda y de transferencia están escritos para la interfaz anterior a la 0.3.0: actualizarlos está pendiente. El selector de carpetas de ChromeOS no se puede automatizar: eso se comprueba a mano con [docs/VALIDACION.md](docs/VALIDACION.md).

## Antes de enviar

Todo *pull request* debe pasar, en local:

```bash
pnpm check                                      # typecheck + pruebas + los tres builds
cargo test --manifest-path src-tauri/Cargo.toml # si tocaste Rust
```

La CI ejecuta además `cargo fmt --check`, `cargo clippy`, la compilación del `.deb` sobre `debian:bookworm` y una prueba de instalación y actualización en Bookworm y Trixie. También limita el JS + CSS compilado a 120 KB.

## Reglas del código

**Rust (`src-tauri/src/`)**

- Toda ruta que llegue de la interfaz o de la línea de comandos pasa por `Roots::checked()`, `Roots::dir()` o `Roots::mutable()`. Sin excepciones.
- Ninguna operación puede sobrescribir: usa `child()`, `create_new`, `copy_item()` y `rename_noreplace()`.
- Nada de eliminación permanente.
- Los mensajes de error son para la persona que usa la aplicación: en español, concretos y sin jerga interna.
- Un comando nuevo se registra en `generate_handler!` y se documenta en `docs/ARQUITECTURA.md`.

**TypeScript (`src/`)**

- Sin dependencias nuevas salvo acuerdo previo en una incidencia.
- La lógica pura (ordenar, formatear, derivar) va en `src/model.js` **con pruebas** en `tests/model.test.js`.
- El DOM se construye con `document.createElement` y `textContent`. No se usa `innerHTML` con datos de archivos.
- Los iconos se añaden a `src/icons.ts` como trazos SVG propios, no se importan bibliotecas de iconos.
- Modo estricto de TypeScript: `pnpm typecheck` debe pasar sin avisos.

**Interfaz**

- La referencia es el Explorador de archivos de Windows 11 (ver [docs/COMPARATIVA.md](docs/COMPARATIVA.md)). Un control nuevo debe encajar en esa disposición.
- Colores, radios y espaciados salen de las variables CSS de `:root` y `body.dark`. Nada de valores sueltos.
- Todo control necesita `title` y, si solo lleva icono, `aria-label`.
- Comprueba el resultado en tema claro **y** oscuro.

**Documentación**

- Si cambias el comportamiento, actualiza el `README.md` y el documento de `docs/` correspondiente en el mismo *pull request*.
- No afirmes que algo está probado si no lo has ejecutado. El `README.md` distingue lo verificado de lo pendiente: mantén esa distinción.

## Capturas

Se generan de forma reproducible desde el modo demostración:

```bash
pnpm build:demo && pnpm preview &
bash scripts/capturas.sh
```

El mismo script genera `docs/img/social-preview.png` (1280×640) a partir de `docs/social-preview.html`. GitHub no permite subir esa imagen por API: se carga a mano en *Settings → General → Social preview*.

No subas capturas con datos personales ni con rutas reales.

## Mensajes de *commit*

Formato [Conventional Commits](https://www.conventionalcommits.org/es/):

```
feat(ui): árbol de carpetas expandible en el panel lateral
fix(rust): rechazar rutas con enlaces simbólicos intermedios
docs(readme): aclarar los límites de la búsqueda
```

## Proceso del *pull request*

1. Rama desde `main`: `feat/...`, `fix/...`, `docs/...`.
2. Un cambio por *pull request*.
3. Rellena la plantilla, indicando qué probaste y en qué equipo.
4. La CI debe quedar en verde.

## Validación en un Chromebook

Si tienes un Chromebook con Linux, lo más valioso que puedes aportar es ejecutar el plan de [docs/VALIDACION.md](docs/VALIDACION.md) y registrar los resultados reales (incluidos los fallos) en una incidencia. Las cifras de rendimiento solo se publican si alguien las midió.

## Licencia

Al contribuir aceptas que tu aportación se publique bajo la [licencia MIT](LICENSE).
