# Cómo contribuir

Gracias por tu interés. Este proyecto es pequeño y tiene reglas explícitas: léelas antes de abrir un *pull request*.

## Antes de empezar

- Busca si ya existe una incidencia sobre el tema.
- Para cambios grandes (una función nueva, un cambio de arquitectura), abre primero una incidencia y acordemos el alcance.
- Lee [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md): explica por qué la aplicación está hecha así.

## Entorno

```bash
pnpm install
pnpm dev:web      # interfaz en el navegador con datos simulados (cualquier sistema operativo)
pnpm tauri dev    # aplicación completa; requiere Linux con Rust y WebKitGTK 4.1
```

El modo demostración se activa con `VITE_DEMO=1` al compilar, nunca en tiempo de ejecución: `pnpm build` (el build que empaqueta el `.deb`) deja fuera `src/demo.ts`. No introduzcas rutas que puedan servir datos simulados en la aplicación instalada.

## Antes de enviar

Todo *pull request* debe pasar, en local:

```bash
pnpm check                                      # typecheck + pruebas + build
cargo test --manifest-path src-tauri/Cargo.toml # si tocaste Rust
```

La CI ejecuta lo mismo más la compilación del `.deb` sobre `debian:bookworm`.

## Reglas del código

**Rust (`src-tauri/src/main.rs`)**

- Toda ruta que llegue de la interfaz pasa por `checked()` o `mutable()`. Sin excepciones.
- Ninguna operación puede sobrescribir: usa `vacant()`, `create_new` y `mv -nT`.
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
pnpm build && pnpm preview &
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
