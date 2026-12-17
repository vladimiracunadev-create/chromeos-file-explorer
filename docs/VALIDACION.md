# Plan de validación

Este documento separa lo que **ya está verificado** de lo que **falta por probar en hardware real**. No se declara nada superado sin ejecutarlo.

## 0. Verificado para la 0.3.0

| Comprobación | Cómo | Estado |
| --- | --- | --- |
| Lógica de presentación (rutas, tamaños, orden, ventana virtual de la lista, comandos, renombrado por lotes…) | `pnpm test`, en CI | ✅ 19 pruebas |
| Tipos y build de la interfaz | CI | ✅ |
| Backend Rust: rutas y enlaces, no sobrescritura, copias fallidas o canceladas, papelera y restauración, comprimidos, búsqueda, comparación | `cargo test`, en CI; además `clippy` y `rustfmt` | ✅ |
| Paquete `.deb` sobre `debian:bookworm` | CI | ✅ |
| Instalar 0.2.0 → actualizar a 0.3.0 → reinstalar → desinstalar, conservando datos y un documento de prueba | CI, en `debian:bookworm` y `debian:trixie` | ✅ |
| Aplicación real: 3.001 archivos, scroll, papelera y restaurar, ZIP, vista previa, búsqueda, doble panel, `Ctrl+K`, `F1`, pestañas | Chromebook (Crostini, Debian 13), de extremo a extremo con WebKitWebDriver | ✅ |
| Memoria, tamaño del binario y del `.deb` | Ver [RENDIMIENTO.md](RENDIMIENTO.md) | Ver el documento |
| Backend de ChromeOS (`src/fsa.ts`) | `pruebas/fsa.html` | ⏳ El banco dio 42/42 antes de la 0.3.0; está escrito para la interfaz de comandos anterior y debe actualizarse y volver a ejecutarse |
| Actualización a 0.3.0 sobre una instalación personal ya en uso | — | ⏳ sin probar |
| APK 0.3.0, `arm64`, USB físico, ubicaciones de red | — | ⏳ sin probar |
| Registro del service worker (uso sin conexión) | — | ⚠️ pendiente de comprobar en el Chromebook |

## 0.1 Validación manual en Debian/Crostini de un Chromebook

La 0.2.0 se instaló con su `.deb` y funcionó en Debian/Crostini de un Chromebook real. Para la 0.3.0 se ejecutó ahí la prueba de extremo a extremo de la tabla anterior. Nada de esto valida la vía web, que conserva sus propias pruebas pendientes.

Lo de abajo registra tanto lo ya comprobado como lo que todavía falta para poder declarar la versión estable. Usa siempre una carpeta desechable. Anota el resultado real de cada punto, también cuando falle.

Entorno a registrar: modelo del Chromebook, versión de ChromeOS, versión de Chrome y, si usas el `.deb`, la salida de `cat /etc/os-release` y `uname -m`, más RAM y espacio libre.

## 1. Instalación sin Linux (vía principal)

- [ ] La página abre en Chrome del Chromebook y muestra el estado inicial «Todavía no has concedido ninguna carpeta».
- [ ] Aparece el icono **Instalar** en la barra de direcciones y la instalación termina.
- [ ] La aplicación queda en el lanzador con su icono y abre una ventana propia, sin barra de navegador.
- [ ] **Agregar carpeta…** abre el selector de Archivos de ChromeOS.
- [ ] Conceder *Mis archivos*, *Descargas*, una carpeta de Google Drive y un USB: cada una aparece en el panel lateral.
- [ ] Cerrar y volver a abrir: las carpetas concedidas siguen disponibles sin volver a elegirlas.
- [ ] Clic derecho sobre una carpeta concedida la retira, y sus archivos siguen intactos en Archivos de ChromeOS.
- [ ] Con la red desconectada la aplicación instalada abre y trabaja (service worker).
- [ ] Desinstalar desde el lanzador no borra ningún documento.

## 2. Instalación del `.deb` en Crostini (vía secundaria)

- [ ] `sha256sum --check --ignore-missing SHA256SUMS` responde `OK`.
- [x] `sudo apt install ./chromeos-file-explorer_0.2.0_amd64.deb` termina sin errores de dependencias (registrado con la 0.2.0).
- [x] La aplicación abre y funciona correctamente en el entorno Debian/Crostini del Chromebook.
- [ ] `sudo apt remove chrome-os-file-explorer` desinstala sin borrar documentos personales.

## 3. Interfaz

- [ ] Las ubicaciones del panel lateral corresponden a lo concedido (vía web) o a lo compartido con Linux (vía `.deb`).
- [ ] Pestañas: abrir, cerrar, cambiar; cada una conserva su historial.
- [ ] Atrás, adelante, subir y actualizar se habilitan y deshabilitan cuando corresponde.
- [ ] Ruta por segmentos y edición con `Ctrl+L`, incluida una ruta inexistente (debe avisar, no romperse).
- [ ] Las tres vistas, el orden por las cuatro columnas y ambas direcciones.
- [ ] Tema claro y oscuro: contraste legible en la pantalla real del Chromebook.
- [ ] Tras cerrar y volver a abrir se conservan tema, vista, orden, ocultos y favoritos.
- [ ] Todos los atajos de [USO.md](USO.md) responden.
- [ ] Recorrido completo con el teclado: flechas, `Inicio`, `Fin`, `Re Pag`, `Av Pag`, `Mayús` para extender, `Ctrl+A`, `Enter` para abrir y la tecla de menú (o `Mayús+F10`) para el menú contextual, también dentro del propio menú.
- [ ] `Mayús` y clic extienden desde el último elemento marcado, igual que en el Explorador de Windows.
- [ ] Mouse físico: doble clic abre; clic derecho abre el menú sobre el elemento correcto.
- [ ] Ventana reducida a la mitad de la pantalla y a un tercio: no desaparece ningún control; el panel de navegación se abre con su botón o con `Ctrl+B` y se cierra al elegir una carpeta.
- [ ] Escalado del sistema al 125 % y al 150 %: textos legibles y botones completos.
- [ ] Maximizar, restaurar, minimizar y volver: la aplicación conserva carpeta, selección y vista.
- [ ] Cerrar la aplicación y volver a abrirla: reaparecen las mismas pestañas y carpetas.
- [ ] Suspender el Chromebook con la aplicación abierta y reanudar: la carpeta se actualiza sola y no aparece ningún error en inglés.
- [ ] Nombres con espacios, tildes, emoji y nombres muy largos se muestran sin romper la disposición.

## 4. Operaciones

- [ ] Crear carpeta y documento de texto; repetir el mismo nombre debe fallar con aviso.
- [ ] Cambiar nombre; intentar `.`, `..`, un nombre con `/` y uno vacío: deben rechazarse.
- [ ] Copiar archivo y carpeta; comparar `sha256sum` de origen y destino.
- [ ] Copiar sobre un nombre existente: debe preguntar (conservar ambos u omitir) y no tocar el destino.
- [ ] Mover dentro de la misma unidad y entre `$HOME` y una carpeta compartida.
- [ ] Mover una carpeta dentro de sí misma: debe rechazarse.
- [ ] Enviar a la papelera y recuperar el archivo: en la vía web desde `.Papelera` con `Ctrl+H`; en la vía `.deb` desde **Más → Papelera y restaurar**.
- [ ] Vía `.deb`: papelera en una unidad que no admite `gio trash`; debe avisar y **no** borrar.
- [ ] Abrir un archivo de texto: en la vía web debe abrirse con la aplicación asociada de ChromeOS; en la vía `.deb`, con la aplicación Linux instalada.
- [ ] Propiedades de archivo y de carpeta (y de un enlace simbólico en la vía `.deb`).

## 5. Seguridad

- [ ] Escribir una ruta fuera de lo concedido en la barra de ruta: debe rechazarse con un mensaje en español.
- [ ] Rutas con `../..` hasta salir del espacio autorizado: deben rechazarse.
- [ ] Vía web: copiar o mover una carpeta sobre sí misma debe rechazarse, sin dejar basura en el destino.
- [ ] Vía `.deb`: enlace simbólico a `/etc` dentro de la carpeta de pruebas; no debe copiarse ni moverse.
- [ ] Búsqueda en una carpeta con un enlace a un árbol grande: no debe seguir el enlace ni colgarse.
- [ ] Carpeta sin permiso de lectura: aviso claro, sin cierre de la aplicación.

## 6. Casos límite

- [ ] Carpeta con 10.000 entradas o más: aparece el aviso de truncado; medir tiempo de listado, RAM y CPU.
- [ ] Búsqueda que alcanza los límites (1.000 coincidencias / 50.000 entradas examinadas).
- [ ] Retirar un USB en mitad de una copia: la aplicación avisa de operación parcial y no se cierra.
- [ ] Disco lleno durante una copia: mensaje comprensible; revisar el estado del destino.
- [ ] Mover muchos archivos a la vez y comprobar el estado de origen y destino tras un fallo intencionado.

## 7. Resultado

Registrar en una incidencia:

| Dato | Valor |
| --- | --- |
| Modelo exacto del equipo | |
| Versión de ChromeOS y de Chrome | |
| Resolución y escala de pantalla | |
| Medio de instalación (Chrome, APK, Play, AppImage, `.deb`, propio servidor) | |
| Distribución del contenedor y arquitectura | |
| Versión de la aplicación o *commit* | |
| Pruebas superadas / ejecutadas | |
| Fallos encontrados | |
| Tiempos y consumo medidos (listado, copia, RAM y CPU) | |

Para cada punto que falle, anota la operación exacta, lo que se esperaba, lo que ocurrió y el texto literal del error. Un punto no ejecutado se deja **PENDIENTE**: no se marca como superado.

**No se declara estable** mientras queden puntos sin ejecutar, y **no se publican cifras de rendimiento** que nadie haya medido.
