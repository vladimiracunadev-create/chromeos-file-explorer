# Guía de uso

La disposición sigue la del Explorador de archivos de Windows 11, de arriba abajo:

```
┌───────────────────────────────────────────────────────────────────────┐
│ Pestañas                                              ＋   ◐ tema     │
├───────────────────────────────────────────────────────────────────────┤
│ ＋Nuevo │ ✂ ⧉ 📋 ✎ 🗑 │ Ordenar  Ver │ Anclar        ⓘ Detalles      │  barra de comandos
├───────────────────────────────────────────────────────────────────────┤
│ ← → ↑ ↻ │ Sistema › home › usuario › Documents │  🔍 Buscar          │  barra de direcciones
├──────────────┬──────────────────────────────────────┬─────────────────┤
│ Acceso rápido│ Nombre   Fecha   Tipo   Tamaño       │ Detalles        │
│ Favoritos    │ ▸ contenido de la carpeta            │ (panel lateral) │
│ Carpetas     │                                      │                 │
├──────────────┴──────────────────────────────────────┴─────────────────┤
│ 12 elementos · 2 seleccionados · 4,3 MB              ▦ ☰ ▤            │  barra de estado
└───────────────────────────────────────────────────────────────────────┘
```

## Conceder carpetas (ChromeOS sin Linux)

La aplicación arranca sin acceso a nada y solo ve lo que tú le des:

1. **Agregar carpeta…** en el panel lateral —o el botón del centro la primera vez— abre el selector de **Archivos de ChromeOS**.
2. Elige *Mis archivos*, *Descargas*, una carpeta de Google Drive, un USB o una tarjeta SD, y acepta el permiso de edición que pide Chrome.
3. La carpeta aparece en **Acceso rápido** y ya se puede trabajar en ella.

Puedes agregar tantas como quieras. Para **retirar** una, clic derecho sobre ella en el panel lateral: no se borra nada, solo se quita el acceso. Si Chrome vuelve a preguntar tras mucho tiempo, acepta de nuevo.

En la versión `.deb` para Linux este paso no existe: el panel muestra `$HOME` y lo que ChromeOS haya compartido con Linux.

## Navegar

- **Doble clic** sobre una carpeta entra; sobre un archivo lo abre con la aplicación asociada (la de ChromeOS en la vía web, `xdg-open` en la vía Linux).
- **Atrás / Adelante** recorren el historial de *esa* pestaña; **Subir** va a la carpeta contenedora.
- La **ruta de navegación** es clicable segmento a segmento. Para escribir una ruta, haz clic en el espacio libre a su derecha o pulsa `Ctrl+L`; `Esc` cancela.
- **Pestañas**: `Ctrl+T` abre una, `Ctrl+W` cierra la activa, cada una conserva su historial.

## Seleccionar

| Acción | Resultado |
| --- | --- |
| Clic | Selecciona un elemento |
| `Ctrl` + clic | Añade o quita de la selección |
| `Mayús` + clic | Selecciona el rango desde el último elemento marcado |
| `Ctrl+A` | Selecciona todo lo visible |
| `↑` / `↓` | Mueve el cursor y desplaza la lista |
| `←` / `→` | Mueve el cursor en las vistas de iconos y de lista |
| `Inicio` / `Fin` | Primer o último elemento de la carpeta |
| `Re Pag` / `Av Pag` | Avanza o retrocede una pantalla |
| `Mayús` + cualquiera de las anteriores | Extiende la selección desde el ancla |
| Tecla de menú o `Mayús+F10` | Menú contextual del elemento activo |
| `Esc` | Limpia la selección |

El elemento activo lleva un recuadro azul aunque no esté seleccionado: es el punto desde el que se mueven las flechas y desde el que `Mayús` extiende.

La barra de estado muestra el total de elementos, cuántos hay seleccionados y la suma de tamaños de los archivos seleccionados.

## Ver y ordenar

- **Vistas**: iconos (`Ctrl+1`), lista (`Ctrl+2`) y detalles (`Ctrl+3`). También desde el menú **Ver** o los tres botones de la esquina inferior derecha.
- **Ordenar**: clic en la cabecera de columna alterna ascendente/descendente; el menú **Ordenar** permite elegir criterio y dirección. Las carpetas siempre van primero y los nombres se comparan de forma natural (`2.txt` antes que `10.txt`).
- **Elementos ocultos**: `Ctrl+H` o menú **Ver → Elementos ocultos**.
- **Panel de detalles**: `Alt+Mayús+P` o el botón **Detalles**; muestra nombre, tipo, ruta, tamaño y fecha del elemento seleccionado.
- **Panel de navegación**: `Ctrl+B` o menú **Ver → Panel de navegación**. En una ventana estrecha el panel se superpone al contenido en vez de desaparecer, y se cierra solo al elegir una carpeta; su botón aparece a la izquierda de la barra de direcciones.

La vista, el orden, el tema, los ocultos, los favoritos y el panel de navegación se recuerdan entre sesiones. Al volver a abrir la aplicación reaparecen también las pestañas y las carpetas que tenías abiertas; las que ya no pertenezcan a una ubicación concedida se descartan.

En una carpeta con muchos archivos los nombres aparecen de inmediato y el tamaño y la fecha se completan enseguida: mientras tanto se muestran como «—».

## Operaciones sobre archivos

| Operación | Cómo | Garantías |
| --- | --- | --- |
| Nueva carpeta | **Nuevo → Carpeta** o `Ctrl+Mayús+N` | Falla si el nombre ya existe |
| Nuevo documento de texto | **Nuevo → Documento de texto** | Se crea vacío; falla si ya existe |
| Copiar | `Ctrl+C` y luego `Ctrl+V` en el destino | Nunca sobrescribe; no copia enlaces simbólicos |
| Mover | `Ctrl+X` y luego `Ctrl+V` en el destino | `mv -nT`: nunca sobrescribe |
| Cambiar nombre | `F2` | Rechaza `.`, `..`, nombres con `/` y vacíos |
| Enviar a la papelera | `Supr` | Usa `gio trash`; la aplicación no borra de forma permanente |
| Propiedades | Menú contextual → **Propiedades** | Solo lectura |

> El portapapeles de archivos es **interno a la aplicación**: no se integra todavía con el portapapeles de ChromeOS ni con otras aplicaciones Linux.

### Ante un error a mitad de una transferencia

Las copias y los movimientos de varios elementos se realizan en secuencia. Si uno falla (permisos, espacio, unidad retirada), la aplicación muestra el aviso *«Operación posiblemente parcial»*: parte de los elementos pueden haberse transferido. Actualiza con `F5` y revisa el origen y el destino antes de repetir.

## Buscar

1. Sitúate en la carpeta donde quieres buscar.
2. `Ctrl+F` o el cuadro **Buscar**, escribe el texto y pulsa `Enter`.

La búsqueda es recursiva y por nombre (sin distinguir mayúsculas), no sigue enlaces simbólicos y se detiene en **1.000 coincidencias** o **50.000 entradas examinadas**, lo que ocurra primero; el aviso superior lo recuerda. Borra el cuadro y pulsa `Enter` para volver al listado normal.

## Favoritos

- **Anclar** añade la carpeta actual a Favoritos.
- **Clic derecho** sobre un favorito lo quita (pide confirmación).

Los favoritos se guardan en el almacenamiento local de la ventana, no en una base de datos.

## Atajos de teclado

| Atajo | Acción |
| --- | --- |
| `Ctrl+T` / `Ctrl+W` | Nueva pestaña / Cerrar pestaña |
| `Alt+←` / `Alt+→` | Atrás / Adelante |
| `Alt+↑` / `Retroceso` | Subir de carpeta |
| `F5` / `Ctrl+R` | Actualizar |
| `Ctrl+L` / `F4` | Editar la ruta |
| `Ctrl+F` | Buscar |
| `Ctrl+1` / `Ctrl+2` / `Ctrl+3` | Vista de iconos / lista / detalles |
| `Ctrl+H` | Elementos ocultos |
| `Alt+Mayús+P` | Panel de detalles |
| `Ctrl+B` | Panel de navegación |
| `Inicio` / `Fin` / `Re Pag` / `Av Pag` | Recorrer la lista |
| `Mayús` + flechas | Extender la selección |
| Tecla de menú / `Mayús+F10` | Menú contextual |
| `Ctrl+Mayús+N` | Nueva carpeta |
| `Ctrl+C` / `Ctrl+X` / `Ctrl+V` | Copiar / Cortar / Pegar |
| `Ctrl+A` | Seleccionar todo |
| `F2` | Cambiar nombre |
| `Supr` | Enviar a la papelera |
| `Enter` | Abrir |
| `Esc` | Cerrar menú, salir de la edición de ruta y limpiar la selección |

## Límites conocidos

- Listado máximo de 10.000 elementos por carpeta (se avisa al truncar).
- El panel lateral muestra las subcarpetas inmediatas, no un árbol expandible.
- Sin cola de progreso ni cancelación para transferencias largas.
- Sin previsualización ni miniaturas.
- Sin eliminación permanente (decisión de diseño).
- Sin acceso a rutas que ChromeOS no comparta con Linux, ni a archivos protegidos de Android.

Lo previsto para versiones siguientes está en [ROADMAP.md](ROADMAP.md).
