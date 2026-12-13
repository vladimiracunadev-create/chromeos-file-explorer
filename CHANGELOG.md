# Registro de cambios

Todos los cambios relevantes de este proyecto se documentan aquí.
El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el versionado es [SemVer](https://semver.org/lang/es/).

## [No publicado]

Mejoras de la aplicación en el Chromebook, sin cambiar la arquitectura ni las protecciones sobre los archivos. Nada de esto está publicado todavía como versión; lo previsto más adelante está en [docs/ROADMAP.md](docs/ROADMAP.md).

### Añadido

- Recorrido completo de la lista con el teclado: `Inicio`, `Fin`, `Re Pag`, `Av Pag`, flechas izquierda y derecha en las vistas de iconos y de lista, `Mayús` con cualquiera de ellas para extender la selección, y la tecla de menú (o `Mayús+F10`) para abrir el menú contextual. El propio menú se recorre con las flechas.
- Cursor de teclado visible: el elemento activo se distingue del seleccionado, igual que en el Explorador de Windows.
- Panel de navegación con `Ctrl+B` y desde **Ver → Panel de navegación**, con su botón en la barra de direcciones.
- La aplicación reabre las pestañas y las carpetas que tenías abiertas; descarta las que ya no pertenecen a una ubicación concedida.
- Al reanudar el Chromebook tras una suspensión larga, la carpeta abierta se actualiza sola.
- `src/model.js` incorpora `nextIndex` y `pathRange`, la lógica de cursor y de rango, probadas con `node --test` (13 pruebas en total).
- Nueve comprobaciones más en `pruebas/fsa.html` (42 en total): entrega en dos fases de una carpeta grande, tamaños y fechas completados sobre las mismas entradas, tamaño de los resultados de búsqueda y aviso de cuántos elementos quedaron hechos cuando una operación múltiple falla a la mitad.
- [docs/INSTALACION.md](docs/INSTALACION.md) documenta cómo actualizar y desinstalar por cada una de las seis vías, y qué queda en el equipo después.

### Cambiado

- Las carpetas con muchos archivos se abren mucho antes: el listado entrega los nombres y completa tamaños y fechas en lotes y en segundo plano. Medido sobre 3.000 archivos: **2,3 s** hasta ver la carpeta frente a 6,6 s antes, y 4,9 s hasta tener todos los datos. Mientras falta el dato, el tamaño se muestra como «—», nunca como 0 B.
- Dibujar 3.000 filas baja de 0,70 s a 0,28 s reutilizando un único formateador de fechas.
- `Mayús` y clic extienden desde el último elemento marcado, y no desde el primero de la lista.
- En una ventana estrecha el panel de navegación se superpone al contenido en lugar de desaparecer, y la columna «Tipo» cede antes que el nombre: ya no se pierde el acceso a las carpetas concedidas ni a **Agregar carpeta…**.
- Una copia o un movimiento de varios elementos que falla a la mitad dice cuántos se completaron.

### Corregido

- El aviso vacío ocupaba una franja permanente bajo la barra de direcciones, y al editar la ruta con `Ctrl+L` la ruta por segmentos seguía visible encima del campo: `hidden` no llegaba a aplicarse sobre los elementos con `display` propio.

### Verificado

- 42/42 en `pruebas/fsa.html` y 13/13 en `pnpm test`; `pnpm check` en verde.
- Interfaz y operaciones ejercitadas sobre archivos reales a 1366 × 768, 820 × 620 y 640 × 560: crear, renombrar, copiar, pegar, papelera, selección con `Ctrl` y `Mayús`, recorrido con el teclado, menú contextual y reapertura de la sesión.
- El paquete `.deb` se instaló y funcionó sin problemas en el entorno Debian/Crostini de un Chromebook real; la aplicación quedó funcional y operativa.

### Pendiente

- La vía web sigue probada en un navegador de escritorio, no directamente en ChromeOS. Quedan pendientes en esa vía el uso sin conexión y la integración con el selector de archivos, Drive y USB. La vía nativa `.deb` sí fue instalada y probada en Debian/Crostini de un Chromebook real. El plan sigue en [docs/VALIDACION.md](docs/VALIDACION.md).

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

[No publicado]: https://github.com/vladimiracunadev-create/chromeos-file-explorer/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/vladimiracunadev-create/chromeos-file-explorer/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/vladimiracunadev-create/chromeos-file-explorer/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/vladimiracunadev-create/chromeos-file-explorer/releases/tag/v0.1.0
