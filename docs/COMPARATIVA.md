# Comparativa con herramientas similares

Este documento explica qué se revisó de otros exploradores de archivos y qué se tomó de cada uno para que la interfaz resulte familiar.

## Referencias de interfaz

| Herramienta | Plataforma | Qué se tomó |
| --- | --- | --- |
| **Explorador de archivos de Windows 11** | Windows | Disposición general: franja de pestañas, barra de comandos con *Nuevo · Cortar · Copiar · Pegar · Cambiar nombre · Eliminar · Ordenar · Ver*, ruta por segmentos, panel de navegación, panel de detalles, barra de estado con recuento a la izquierda y selector de vista a la derecha. |
| **Files** (files.community) | Windows | La idea de un explorador alternativo centrado en pestañas y en el lenguaje visual Fluent; confirma que el patrón «pestañas + barra de comandos» es lo esperado hoy en una interfaz estilo Windows 11. |
| **Archivos de ChromeOS** | ChromeOS | Nomenclatura de ubicaciones (*Mis archivos*, *Descargas*, *Google Drive*, unidades extraíbles) y el modelo de carpetas compartidas con Linux. |
| **GNOME Files (Nautilus)** | Linux | Integración con el escritorio: `gio trash` para la papelera y `xdg-open` para abrir con la aplicación asociada. |
| **Thunar / Nemo** | Linux | Vistas de iconos, lista y detalles, y el comportamiento de las columnas ordenables. |

## Qué se replicó de Windows 11

- Franja de pestañas con la pestaña activa en la capa de la ventana y botón de cierre al pasar el cursor.
- Barra de comandos de una sola fila, con etiquetas en las acciones principales e iconos solos en las secundarias, separadores verticales y desplegables *Ordenar* y *Ver* con marca de verificación.
- Ruta de navegación clicable que se convierte en campo de texto con `Ctrl+L`.
- Panel de navegación agrupado (*Acceso rápido*, *Favoritos*).
- Panel de detalles lateral a la derecha.
- Barra de estado: «N elementos · M seleccionados · tamaño» a la izquierda, selector de vista a la derecha.
- Paleta y geometría Fluent: superficies por capas, radios de 8 px, acento `#005FB8` en claro y `#60CDFF` en oscuro, filas de 32 px.
- Atajos equivalentes: `Alt+←/→/↑`, `Ctrl+T/W/L/F/A/C/X/V`, `F2`, `F5`, `Supr`, `Ctrl+Mayús+N`.

## Qué se hizo distinto, y por qué

| Decisión | Diferencia con los demás | Motivo |
| --- | --- | --- |
| **Sin eliminación permanente** | Windows, Nautilus y Thunar ofrecen `Mayús+Supr` | Reduce el peor caso de un fallo a un archivo recuperable desde la papelera |
| **Nunca sobrescribe** | El resto pregunta «¿reemplazar?» | Evita la pérdida silenciosa de datos; ante un conflicto, la operación falla con un mensaje |
| **No copia enlaces simbólicos** (vía Linux) | El resto los copia o los sigue | Un enlace puede apuntar fuera del espacio autorizado |
| **Solo las carpetas que el usuario concede** | Los exploradores de escritorio ven todo `$HOME`, o todo el sistema | Respeta el modelo de permisos de ChromeOS: el acceso lo otorga el sistema, carpeta por carpeta, y se puede retirar |
| **Se instala desde el navegador, sin paquete ni Terminal** | El resto son aplicaciones del sistema | ChromeOS dejó de instalar `.deb` gráficamente en la versión 145; esta vía funciona en cualquier Chromebook |
| **Sin árbol expandible todavía** | Windows y Nautilus lo tienen | Está previsto para 0.3; hoy se muestran las subcarpetas de la vista actual |
| **Sin previsualización ni miniaturas** | Presentes en casi todos | Coste de memoria en un Chromebook modesto; acotado y previsto para 0.3 |

## Tabla de funciones

| Función | ChromeOS File Explorer 0.2 | Archivos de ChromeOS | GNOME Files | Thunar | Files (Windows) |
| --- | --- | --- | --- | --- | --- |
| Interfaz estilo Windows 11 | ✅ | ❌ | ❌ | ❌ | ✅ |
| Pestañas | ✅ | ✅ | ✅ | ✅ | ✅ |
| Ruta por segmentos | ✅ | ✅ | ✅ | ✅ | ✅ |
| Vistas iconos / lista / detalles | ✅ | ✅ | ✅ | ✅ | ✅ |
| Panel de detalles | ✅ | ✅ | ✅ | ❌ | ✅ |
| Favoritos anclados | ✅ | ✅ | ✅ | ✅ | ✅ |
| Búsqueda recursiva por nombre | ✅ (acotada) | ✅ | ✅ | ✅ | ✅ |
| Papelera | ✅ (`.Papelera` o `gio trash`) | ✅ | ✅ | ✅ | ✅ |
| Eliminación permanente | ❌ por diseño | ✅ | ✅ | ✅ | ✅ |
| Árbol expandible | ⏳ 0.3 | ❌ | ✅ | ✅ | ✅ |
| Doble panel | ⏳ 0.3 | ❌ | ❌ | ❌ | ✅ |
| Miniaturas / vista previa | ⏳ 0.3 | ✅ | ✅ | ✅ | ✅ |
| ZIP integrado | ⏳ 0.4 | ✅ | ✅ | ✅ | ✅ |
| SMB / SFTP | ⏳ 0.5 | ✅ | ✅ | ✅ | ❌ |
| Funciona sin activar Linux | ✅ | ✅ | ❌ | ❌ | ❌ |
| Se instala sin Terminal en ChromeOS | ✅ | ✅ (de serie) | ❌ | ❌ | ❌ |
| Corre también dentro del contenedor Linux | ✅ (`.deb`) | parcial | ✅ | ✅ | ❌ |

✅ disponible · ❌ no disponible · ⏳ previsto (ver [ROADMAP.md](ROADMAP.md))

## Cuándo usar otra herramienta

- **Archivos de ChromeOS**: para gestionar Play Store, Android, o para conceder y compartir carpetas. Esta aplicación no la sustituye y depende de su selector para obtener acceso.
- **GNOME Files o Thunar**: si necesitas montajes de red, ZIP integrado o vista previa hoy mismo, y no te importa instalar el escritorio correspondiente en el contenedor.
- **Línea de comandos**: para transferencias masivas con progreso y reanudación (`rsync`), que esta versión aún no ofrece.

## Fuentes

- Files (files.community) — <https://files.community/>
- Cómo usar pestañas en el Explorador de Windows 11 — <https://www.windowscentral.com/how-get-file-explorer-tabs-windows-11>
- Documentación de Linux en ChromeOS — <https://support.google.com/chromebook/answer/9145439>
- Distribución Debian con Tauri 2 — <https://v2.tauri.app/distribute/debian/>
- File System Access API — <https://developer.mozilla.org/es/docs/Web/API/File_System_API>
