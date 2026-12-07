# Registro de cambios

Todos los cambios relevantes de este proyecto se documentan aquí.
El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el versionado es [SemVer](https://semver.org/lang/es/).

## [No publicado]

Nada por ahora. Lo previsto está en [docs/ROADMAP.md](docs/ROADMAP.md).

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

[No publicado]: https://github.com/vladimiracunadev-create/chromeos-file-explorer/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/vladimiracunadev-create/chromeos-file-explorer/releases/tag/v0.1.0
