# Registro de cambios

Todos los cambios relevantes de este proyecto se documentan aquí.
El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el versionado es [SemVer](https://semver.org/lang/es/).

## [No publicado]

## [0.3.0] - 2026-12-17

Trabajo diario con archivos y menos peso en el Chromebook. Cómo se usa cada cosa: [docs/USO.md](docs/USO.md). Mediciones: [docs/RENDIMIENTO.md](docs/RENDIMIENTO.md).

### Seguridad

- **Grave, presente en la 0.2.0 para Linux.** Enviar a la papelera la ruta de un enlace simbólico terminada en `/` movía a la papelera la carpeta real a la que apuntaba el enlace. Reproducido y corregido: el último componente de la ruta se examina sin seguirlo (`enlace`, `enlace/`, `enlace/.` y `enlace//` se rechazan), con prueba de regresión. Se recomienda actualizar.
- Cambiar de nombre y mover usan `renameat2` con `RENAME_NOREPLACE` (con reserva exclusiva del nombre como alternativa en sistemas de archivos que no lo admiten) en lugar de invocar `mv`: un destino que aparece en el último instante no se reemplaza.
- Las copias se escriben en un temporal y reciben su nombre definitivo solo al terminar: si fallan o se cancelan, ese elemento no queda a medias en el destino.
- Los movimientos entre discos comparan la copia con el original byte a byte antes de retirar el original.
- La extracción de comprimidos rechaza enlaces y rutas que salen del destino, y tiene límites de entradas y de tamaño.

### Añadido

- Lista virtualizada: solo se dibujan las filas visibles.
- Doble panel (`F3`, `F6`), con copiar y mover al otro panel.
- Árbol de carpetas expandible, leído bajo demanda.
- Pestañas: cambiar nombre, duplicar, reordenar y reabrir con `Ctrl+Mayús+T`.
- Búsqueda cancelable, con filtros por extensión, tipo, tamaño y fecha.
- Transferencias con cancelación, resolución de conflictos (conservar ambos u omitir), resultado por elemento y reintento; en Linux, con progreso.
- Arrastrar y soltar dentro de la aplicación.
- Duplicar y renombrado por lotes con vista previa.
- Vista previa de texto e imágenes en el panel de detalles.
- Favoritos con nombre propio y orden; invertir selección (`Ctrl+Mayús+A`); copiar ruta y copiar nombre.
- Preferencias: tema (incluido el del sistema), densidad y perfil de recursos (ligero, equilibrado, rendimiento).
- Línea de comandos interna (`Ctrl+K`) y ayuda (`F1`).
- Solo en Linux: panel de papelera con restaurar; crear ZIP y ver o extraer ZIP, TAR, TAR.GZ, TGZ y GZ; comparar dos carpetas; propiedades ampliadas y tamaño de carpeta bajo demanda; medidores informativos de RAM y disco; ventanas nuevas (`Ctrl+N`).
- Solo en Linux: comandos de Terminal (`chromeos-file-explorer ayuda`), incluido `chromeos-file-explorer actualizar [archivo.deb]`, que cierra la aplicación, instala el paquete y la vuelve a abrir.
- Solo en Linux: aviso al abrir cuando hay menos de 350 MB de memoria disponible, con **Cerrar** y **Abrir de todas formas** (umbral en `CHROMEOS_FILE_EXPLORER_MIN_MB`).
- Icono nuevo.
- [docs/SOLUCION-DE-PROBLEMAS.md](docs/SOLUCION-DE-PROBLEMAS.md) y [docs/RENDIMIENTO.md](docs/RENDIMIENTO.md).

### Cambiado

- El binario de Linux pasa de 12,0 MB a 8,3 MB; el `.deb`, de unos 3,2 MB a unos 3,1 MB.
- Los paneles poco usados se cargan la primera vez que se abren y las pestañas inactivas sueltan su listado.
- Recorrido completo de la lista con el teclado y cursor visible, separado de la selección.
- Panel de navegación con `Ctrl+B`; en ventanas estrechas se superpone al contenido.
- La aplicación reabre las carpetas que tenías abiertas y actualiza la carpeta visible tras una ausencia larga.
- En la versión web, las carpetas grandes muestran primero los nombres y completan tamaños y fechas en segundo plano.
- `Cargo.lock` pasa a estar versionado.

### Corregido

- Faltaban barras de desplazamiento vertical y horizontal visibles en carpetas con muchos archivos o nombres largos.
- El aviso vacío ocupaba una franja bajo la barra de direcciones, y con `Ctrl+L` la ruta por segmentos seguía visible encima del campo.

### Verificado

- CI en verde: 19 pruebas JavaScript, pruebas Rust, `clippy`, `rustfmt`, compilación del `.deb` en Debian Bookworm, e instalación de 0.2.0 → actualización a 0.3.0 → reinstalación → desinstalación en Bookworm y Trixie.
- Aplicación real en un Chromebook (Crostini, Debian 13), de extremo a extremo con WebKitWebDriver: 3.001 archivos, scroll, papelera y restaurar, ZIP, vista previa, búsqueda, doble panel, `Ctrl+K`, `F1` y pestañas.

### Pendiente

- Sin probar: actualización sobre una instalación personal ya en uso, `arm64`, APK 0.3.0, unidades USB físicas y ubicaciones de red.
- El banco manual `pruebas/fsa.html` está escrito para la interfaz de comandos anterior y debe actualizarse.

## [0.2.0] — 2026-12-08

**La aplicación ya funciona en un Chromebook sin activar Linux.** ChromeOS dejó de instalar paquetes `.deb` con doble clic a partir de la versión 145, así que la vía principal pasa a ser una aplicación instalable desde Chrome que trabaja sobre las carpetas que el usuario concede. El `.deb` sigue publicado para quien use Crostini desde la Terminal.

### Añadido

- Backend de archivos para ChromeOS sin Linux (`src/fsa.ts`) sobre la File System Access API: el usuario concede carpetas con el selector de Archivos de ChromeOS (Mis archivos, Descargas, Google Drive, unidades USB) y la aplicación lee y escribe de verdad sobre ellas. Expone la misma superficie de comandos que el backend Rust y mantiene las dos garantías del proyecto: nunca sobrescribe y no elimina de forma permanente.
- Los permisos de carpeta se recuerdan entre sesiones (los *handles* se guardan en IndexedDB) y se pueden retirar con clic derecho sobre la carpeta en el panel lateral.
- Papelera propia en esta vía: «Enviar a la papelera» mueve el elemento a `.Papelera`, dentro de la carpeta concedida, con sufijo numerado si el nombre ya está ocupado.
- Botón **Agregar carpeta…** en el panel lateral y estado inicial explicativo cuando todavía no se ha concedido ninguna carpeta.
- Aplicación instalable: manifiesto (`public/manifest.webmanifest`), iconos de 192, 512 y 512 *maskable*, y service worker (`public/sw.js`) para el uso sin conexión —red primero para el documento, caché primero para los recursos con huella—.
- Banco de pruebas del nuevo backend (`pruebas/fsa.html`): 33 comprobaciones que lo ejecutan contra el sistema de archivos del navegador, la misma API, sin tocar archivos del equipo.

### Cambiado

- El objetivo de compilación se elige con `VITE_TARGET` (`web`, `tauri` o `demo`) en lugar de la antigua bandera `VITE_DEMO`. Cada backend se importa de forma dinámica, así que el paquete que se instala solo contiene el suyo.
- GitHub Pages publica ahora la **aplicación real** (`pnpm build:web`), no la demostración con datos simulados. La demostración sigue disponible en local con `pnpm dev:demo` y se usa para las capturas.
- Documentación reescrita con ChromeOS sin Linux como vía de instalación principal; el `.deb` pasa a ser la vía secundaria, con el aviso de que hay que instalarlo desde la Terminal.
- `pnpm check` compila también el objetivo de demostración.

### Corregido

- Copiar o mover una carpeta **sobre sí misma** entraba en recursión infinita en el nuevo backend y llenaba el almacenamiento: ahora se rechaza, igual que copiarla dentro de sí misma. Lo detectó el banco de pruebas antes de publicar.
- La copia recursiva toma la lista de hijos antes de crear el destino, para que una copia no pueda alimentarse de los archivos que ella misma está escribiendo.
- Los errores del navegador (carpeta desaparecida, permiso retirado, cuota, archivo en uso) se traducen a mensajes en español que explican qué hacer, en lugar del texto crudo de la excepción.
- `.env.web` se versiona de forma explícita en `.gitignore`: sin él, la compilación de Pages no sabría qué backend usar.

### Artefactos publicados

Un Chromebook admite tres familias de aplicaciones —web, Android y Linux— y este release publica un instalador para cada una:

| Archivo | Vía |
| --- | --- |
| *(ninguno: se instala desde Chrome)* | Aplicación web instalable, la vía recomendada |
| `chromeos-file-explorer_0.2.0.apk` | Android, por ADB desde la Terminal |
| `chromeos-file-explorer_0.2.0.aab` | Android, para publicar en Google Play |
| `chromeos-file-explorer_0.2.0_amd64.AppImage` | Linux (Crostini), sin instalar nada |
| `chromeos-file-explorer_0.2.0_amd64.deb` | Linux (Crostini), con `apt` |
| `chromeos-file-explorer_0.2.0_web.zip` | Servir la aplicación web por tu cuenta |
| `SHA256SUMS` | Checksums de todos los anteriores |

El APK y el AAB empaquetan la misma aplicación web en un contenedor Android (TWA, proyecto en `android/`), así que no duplican código: una corrección publicada llega a las tres vías a la vez.

### Verificado

- 33/33 comprobaciones del backend de ChromeOS contra un sistema de archivos real del navegador.
- APK firmado y verificado con `apksigner verify`; paquete `io.github.vladimiracunadev_create.chromeosfileexplorer`, versión 0.2.0, minSdk 24. AAB verificado con `jarsigner -verify`.
- Artefactos descargados de la release y comprobados contra `SHA256SUMS`; el `.deb` publicado declara `Version: 0.2.0`.
- Pruebas unitarias de la lógica de presentación, comprobación de tipos y los tres builds, en local y en CI.
- Pruebas de Rust y compilación del paquete `.deb` en CI.
- Manifiesto e iconos de la aplicación instalable: JSON válido y dimensiones reales de los PNG.

### Pendiente

- Instalación y uso reales en un Chromebook: permisos del selector, Google Drive, unidades USB, papelera, uso sin conexión y rendimiento. Plan en [docs/VALIDACION.md](docs/VALIDACION.md).
- Instalación del APK en un Chromebook real por ADB.
- `assetlinks.json` está generado con la huella del certificado, pero debe publicarse en la raíz del dominio (`https://vladimiracunadev-create.github.io/.well-known/assetlinks.json`) para que el APK abra sin barra de navegador. Mientras tanto la aplicación funciona igual.
- El registro del service worker no se ha podido comprobar: el navegador embebido usado para las pruebas no permite registrar service workers (falla también con uno vacío). Sin él la aplicación funciona igual, solo pierde el uso sin conexión.

## [0.1.1] — 2026-12-07

Sin cambios en el comportamiento de la aplicación: dependencias al día, demostración publicada y correcciones en la cadena de publicación.

### Añadido

- Demostración de la interfaz publicada en GitHub Pages (<https://vladimiracunadev-create.github.io/chromeos-file-explorer/>), con datos simulados y sin acceso a archivos reales.
- Imagen de vista previa social reproducible (`docs/social-preview.html` y el paso correspondiente en `scripts/capturas.sh`).

### Cambiado

- La interfaz se compila con rutas relativas (`base: './'`), de modo que el mismo artefacto sirve dentro de la ventana Tauri y bajo el subdirectorio de GitHub Pages.
- Dependencias de desarrollo: Vite 6 → 8 y TypeScript 5 → 7.
- Acciones de GitHub: `checkout` y `setup-node` v4 → v7, `cache` v4 → v6, `upload-artifact` v4 → v7, `download-artifact` v4 → v8.

### Seguridad

- El modo demostración pasa a decidirse al compilar (`VITE_DEMO`) en lugar de detectarse en tiempo de ejecución. La aplicación instalada no puede mostrar un sistema de archivos simulado por un fallo de detección, y `src/demo.ts` ya no se incluye en el paquete.

### Corregido

- Al lanzar la publicación a mano, el paquete se nombraba `chromeos-file-explorer_main_amd64.deb`: el workflow reutilizaba `GITHUB_REF_NAME`, que es una variable reservada y GitHub ignora el valor asignado. Ahora usa `RELEASE_TAG`.
- Nombre del paquete Debian en el plan de validación: es `chrome-os-file-explorer`.

### Verificado

- Comprobación de tipos, pruebas de JavaScript y de Rust, y compilación del `.deb` sobre `debian:bookworm`, en CI.
- Demostración publicada abierta en un navegador: navegación, orden, búsqueda y cambio de vista, sin errores de consola.
- Artefactos de la publicación descargados y comprobados contra `SHA256SUMS`.

### Pendiente

- Sigue sin ejecutarse la validación en un Chromebook real ([docs/VALIDACION.md](docs/VALIDACION.md)).

## [0.1.0] — 2026-12-07

Primera versión pública. Explorador de archivos de escritorio para el contenedor Linux (Crostini) de ChromeOS, con interfaz al estilo del Explorador de archivos de Windows 11.

### Añadido

**Interfaz**
- Franja de pestañas con historial independiente por pestaña.
- Barra de comandos: Nuevo (carpeta, documento de texto, pestaña), Cortar, Copiar, Pegar, Cambiar nombre, Papelera, Ordenar, Ver y Anclar.
- Barra de direcciones con ruta por segmentos navegable y edición de ruta con `Ctrl+L`.
- Tres diseños de vista —iconos, lista y detalles— con columnas ordenables por nombre, fecha, tipo y tamaño.
- Panel de navegación con Acceso rápido, Favoritos anclados y subcarpetas de la vista actual.
- Panel de detalles lateral con las propiedades del elemento seleccionado.
- Menú contextual sobre elementos y sobre el fondo de la carpeta.
- Barra de estado con recuento de elementos, selección y tamaño total seleccionado.
- Tema claro y oscuro con paleta Fluent; iconos SVG propios.
- Selección múltiple con `Ctrl`, por rango con `Mayús` y con flechas del teclado.
- Preferencias persistentes: tema, vista, criterio y dirección de orden, elementos ocultos y favoritos.
- Atajos: `Ctrl+T/W/L/F/A/C/X/V/H`, `Ctrl+Mayús+N`, `Ctrl+1/2/3`, `Alt+←/→/↑`, `Alt+Mayús+P`, `F2`, `F4`, `F5`, `Supr`, `Retroceso`, `Enter`, `Esc`.

**Operaciones**
- Detección de ubicaciones de ChromeOS compartidas con Linux (`$HOME`, `/mnt/chromeos`, `/mnt/shared`, Descargas, Drive, unidades extraíbles).
- Listado de carpetas con límite de 10.000 elementos y aviso de truncado.
- Búsqueda recursiva por nombre, acotada a 1.000 coincidencias sobre 50.000 entradas examinadas.
- Crear carpetas y documentos de texto; cambiar nombre; copiar; mover; enviar a la papelera con `gio trash`; abrir con `xdg-open`; consultar propiedades.

**Seguridad**
- Canonización y validación de cada ruta contra las raíces permitidas.
- Rechazo de enlaces simbólicos, de las propias raíces y de nombres inválidos en las operaciones de escritura.
- Copia con `create_new` y movimiento con `mv -nT`: nunca se sobrescribe.
- Sin eliminación permanente.
- CSP `default-src 'self'` y permisos mínimos de Tauri (`core:default`).

**Proyecto**
- Modo demostración en el navegador (`pnpm dev:web`) con un sistema de archivos simulado, usado también para generar las capturas de la documentación.
- Documentación: instalación, uso, arquitectura, comparativa con herramientas similares, preguntas frecuentes, plan de validación y hoja de ruta.
- CI en GitHub Actions: comprobación de tipos, pruebas de JavaScript y de Rust, *build* de la interfaz y compilación del `.deb` sobre `debian:bookworm`.
- Flujo de publicación que adjunta el `.deb` y `SHA256SUMS` a cada *release*.

### Verificado

- Pruebas unitarias de la lógica de presentación y comprobación de tipos en local y en CI.
- Pruebas de Rust y compilación del paquete `.deb` en CI.
- Revisión visual de la interfaz en modo demostración (capturas del README).

### Pendiente

- Validación en un Chromebook real: operaciones sobre archivos, papelera en unidades externas, USB, permisos, rendimiento y consumo. Plan en [docs/VALIDACION.md](docs/VALIDACION.md). No se publican cifras de rendimiento porque aún no se han medido.

[No publicado]: https://github.com/vladimiracunadev-create/chromeos-file-explorer/compare/v0.3.0...HEAD
[0.3.0]: https://github.com/vladimiracunadev-create/chromeos-file-explorer/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/vladimiracunadev-create/chromeos-file-explorer/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/vladimiracunadev-create/chromeos-file-explorer/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/vladimiracunadev-create/chromeos-file-explorer/releases/tag/v0.1.0
