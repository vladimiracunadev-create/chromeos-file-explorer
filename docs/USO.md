# Guía de uso (0.3.0)

Cómo hacer funcionar cada cosa. Dentro de la aplicación, `F1` abre un resumen de esta guía.

```
┌───────────────────────────────────────────────────────────────────────┐
│ Pestañas                                         ＋   ⓘ   ◐ tema      │
├───────────────────────────────────────────────────────────────────────┤
│ ＋Nuevo │ ✂ ⧉ 📋 ✎ 🗑 │ Ordenar  Ver  Más │ Anclar     ⓘ Detalles     │  barra de comandos
├───────────────────────────────────────────────────────────────────────┤
│ ← → ↑ ↻ │ Sistema › home › usuario › Documents │  🔍 Buscar  filtros  │  barra de direcciones
├──────────────┬──────────────────┬──────────────────┬──────────────────┤
│ Acceso rápido│ Panel 1          │ Panel 2 (F3)     │ Detalles         │
│ Favoritos    │ contenido        │ contenido        │ y vista previa   │
│ Carpetas     │                  │                  │                  │
├──────────────┴──────────────────┴──────────────────┴──────────────────┤
│ 12 elementos · 2 seleccionados · 4,3 MB    RAM ▮▯  Disco ▮▯   ▦ ☰ ▤   │  barra de estado
└───────────────────────────────────────────────────────────────────────┘
```

## Qué hay en cada versión

| Función | `.deb` y AppImage (Linux) | Web, PWA y APK |
| --- | --- | --- |
| Pestañas, doble panel, árbol, favoritos, preferencias | Sí | Sí |
| Búsqueda con filtros, vista previa, renombrado por lotes, duplicar, arrastrar y soltar | Sí | Sí |
| Línea de comandos dentro de la app (`Ctrl+K`) y ayuda (`F1`) | Sí | Sí, sin los comandos nativos |
| Enviar a la papelera | Sí, a la papelera de Linux | Sí, a la carpeta `.Papelera` de la carpeta concedida |
| Panel **Papelera y restaurar** | Sí | No (se recupera entrando en `.Papelera`) |
| Comprimir y extraer | Sí | No |
| Comparar dos carpetas | Sí | No |
| Tamaño de una carpeta | Sí | No |
| Medidores de RAM y disco | Sí | No |
| Ventanas nuevas (`Ctrl+N`) | Sí | No |
| Comandos de Terminal | Sí | No |

## Conceder carpetas (web, PWA y APK)

1. Pulsa **Agregar carpeta…** en el panel lateral.
2. Elige *Mis archivos*, *Descargas*, una carpeta de Google Drive, un USB o una tarjeta SD, y acepta el permiso de edición que pide Chrome.
3. La carpeta aparece en **Acceso rápido**.

Para retirar una, clic derecho sobre ella en **Acceso rápido**: no se borra nada, solo se quita el acceso.

En la versión de Linux este paso no existe: se ve `$HOME` y lo que hayas compartido con Linux desde **Archivos → clic derecho → Compartir con Linux**.

## Navegar

- **Doble clic** o `Enter` entra en una carpeta o abre un archivo.
- **Atrás / Adelante** recorren el historial de esa pestaña; **Subir** va a la carpeta contenedora.
- Cada tramo de la ruta es clicable. Para escribir una ruta, `Ctrl+L` o `F4`.
- La lista tiene barra de desplazamiento vertical siempre visible, y horizontal cuando los nombres o las columnas no caben.

### Árbol de carpetas

En el panel lateral, sección **Carpetas**: pulsa la flecha junto a una carpeta para expandirla (o `→` / `←` con la carpeta enfocada). Se lee solo al expandirla y muestra hasta 300 subcarpetas por nivel. Clic derecho → **Abrir**, **Abrir en pestaña nueva** o, en Linux, **Abrir en ventana nueva**.

## Pestañas

| Quiero | Cómo |
| --- | --- |
| Abrir una | `Ctrl+T` o el botón `＋` |
| Cerrar la activa | `Ctrl+W` o la `×` |
| Pasar a la siguiente / anterior | `Ctrl+Tab` / `Ctrl+Mayús+Tab` |
| Cambiarle el nombre | Doble clic en su título, o clic derecho → **Cambiar nombre de la pestaña** (solo cambia la etiqueta) |
| Duplicarla | Clic derecho → **Duplicar pestaña** |
| Reordenarlas | Arrástralas |
| Recuperar una que cerré | `Ctrl+Mayús+T` (se recuerdan las 10 últimas de la sesión) |

Al volver a abrir la aplicación reaparecen las carpetas que estaban abiertas en el primer panel.

## Doble panel

1. `F3` (o **Ver → Doble panel**) abre un segundo panel. `F3` otra vez lo cierra.
2. `F6` o un clic cambia de panel. La barra de comandos, la ruta y las pestañas actúan sobre el panel activo; cada panel tiene sus propias pestañas.
3. Para pasar archivos de uno a otro: selecciona, clic derecho → **Copiar al otro panel** o **Mover al otro panel**. También puedes arrastrarlos.

## Ventanas (solo Linux)

`Ctrl+N`, **Nuevo → Nueva ventana**, o clic derecho sobre una carpeta → **Abrir en ventana nueva**. Si queda poca memoria, la aplicación no abre la ventana y explica por qué.

## Seleccionar

| Acción | Resultado |
| --- | --- |
| Clic | Selecciona un elemento |
| `Ctrl` + clic | Añade o quita de la selección |
| `Mayús` + clic | Selecciona el rango desde el último elemento marcado |
| `Ctrl+A` | Selecciona todo |
| `Ctrl+Mayús+A` | Invierte la selección |
| `↑` `↓` (y `←` `→` en iconos y lista) | Mueve el cursor |
| `Inicio` `Fin` `Re Pag` `Av Pag` | Recorre la lista |
| `Mayús` + cualquiera de las anteriores | Extiende la selección |
| Tecla de menú o `Mayús+F10` | Menú contextual |
| `Esc` | Limpia la selección |

## Copiar y mover

- **Con el teclado:** `Ctrl+C` o `Ctrl+X`, entra en la carpeta de destino, `Ctrl+V` y confirma.
- **Arrastrando:** suelta sobre una carpeta, una pestaña, un lugar del panel lateral o el otro panel. Arrastrar **mueve**; arrastrar con `Ctrl` **copia**. Siempre pide confirmación. Solo dentro de la aplicación.
- **Duplicar:** clic derecho → **Duplicar** crea la copia en la misma carpeta, con otro nombre: `informe (2).txt`.

**Si el nombre ya existe en el destino**, la aplicación pregunta:

- **Conservar ambos** — lo nuevo llega con otro nombre (`informe (2).txt`).
- **Omitir** — esos elementos no se tocan y el resto sigue.
- **Cancelar** — no se hace nada.

Nunca se sobrescribe.

**Mientras dura la operación** aparece una tarjeta con un botón **Cancelar**. En Linux muestra además el elemento en curso, los bytes copiados, la velocidad y el tiempo aproximado que falta. Solo se ejecuta una copia o movimiento pesado a la vez; los demás esperan. Si algún elemento falla, la tarjeta dice cuál y ofrece **Reintentar**.

En Linux, un archivo o carpeta se copia primero a un temporal: si falla o cancelas, ese elemento no queda a medias en el destino. Los elementos que ya habían terminado se quedan donde están. Al mover entre discos distintos, el original se retira solo después de comparar la copia byte a byte.

> El portapapeles de archivos es interno a la aplicación: no sirve para pegar en otras aplicaciones.

## Crear y cambiar nombres

| Quiero | Cómo |
| --- | --- |
| Nueva carpeta | **Nuevo → Carpeta** o `Ctrl+Mayús+N` |
| Nuevo documento de texto | **Nuevo → Documento de texto** |
| Cambiar un nombre | Selecciona uno y `F2` |
| Cambiar muchos nombres a la vez | Selecciona varios y `F2` (o clic derecho → **Cambiar nombres en lote**) |
| Copiar la ruta o el nombre como texto | Clic derecho → **Copiar ruta** / **Copiar nombre** |

### Renombrado por lotes, paso a paso

1. Selecciona dos o más elementos y pulsa `F2`.
2. Escribe en **Buscar en los nombres** el texto a cambiar, por ejemplo `IMG_`.
3. Escribe en **Reemplazar por** el texto nuevo, por ejemplo `vacaciones-`.
4. Revisa la vista previa. Lo que diga *ya existe*, *nombre repetido*, *nombre inválido* o *sin cambios* no se tocará.
5. **Aceptar**.

## Papelera

- **Enviar:** selecciona y `Supr`, o clic derecho → **Enviar a la papelera**. La aplicación no borra de forma permanente.
- **Restaurar (Linux):** **Más → Papelera y restaurar**, marca lo que quieras y pulsa **Restaurar**. Vuelve a su carpeta original, o a otra si escribes la ruta en *Restaurar en otra carpeta*. Si el nombre está ocupado, se restaura con otro.
- **Restaurar (web, PWA, APK):** `Ctrl+H`, entra en `.Papelera` y mueve el elemento de vuelta.

El panel muestra la papelera personal de Linux (`~/.local/share/Trash`). Lo que `gio` haya enviado a la papelera propia de otra unidad no aparece ahí. No hay botón para vaciar la papelera.

## Archivos comprimidos (solo Linux)

| Quiero | Cómo |
| --- | --- |
| Crear un ZIP | Selecciona archivos o carpetas, clic derecho → **Comprimir en ZIP**, escribe el nombre |
| Ver qué trae sin extraer | Clic derecho sobre el comprimido → **Ver contenido** |
| Extraer | Clic derecho → **Extraer aquí**. Se crea una carpeta nueva con el nombre del comprimido |

- Se **crean** archivos ZIP. Se **ven y extraen** ZIP, TAR, TAR.GZ, TGZ y GZ. **No hay soporte para RAR ni 7z.**
- La extracción se rechaza entera si el archivo trae enlaces simbólicos o rutas que salen del destino, si supera 100.000 entradas, o si ocupa más de 8 GB o más que el espacio libre (menos una reserva de 128 MB).
- **Ver contenido** muestra hasta 5.000 entradas.

## Comparar dos carpetas (solo Linux)

1. `F3` y abre una carpeta en cada panel.
2. **Más → Comparar los dos paneles**.
3. Verás qué está solo a la izquierda, solo a la derecha y qué difiere en tamaño, fecha o tipo. Pulsa **Comparar también el contenido** para comparar byte a byte los archivos del mismo tamaño.

Compara solo el primer nivel (no entra en subcarpetas) y solo informa: no copia ni borra nada.

## Buscar

1. Sitúate en la carpeta, `Ctrl+F`, escribe parte del nombre y pulsa `Enter`. Busca también en las subcarpetas.
2. Para afinar, pulsa el botón de **filtros** junto al cuadro: extensión, tipo, tamaño mínimo y máximo (en MB) y fechas desde/hasta. Se puede buscar solo con filtros, sin texto.
3. `Esc` cancela una búsqueda en marcha.
4. Sobre un resultado, clic derecho → **Abrir ubicación** te lleva a su carpeta.
5. Borra el texto y los filtros y pulsa `Enter` para volver al listado.

La búsqueda es por nombre, no por contenido. Los límites dependen del perfil (ver [RENDIMIENTO.md](RENDIMIENTO.md)); con el perfil equilibrado, 1.000 resultados o 50.000 entradas examinadas.

## Vista previa y propiedades

- `Alt+Mayús+P` (o el botón **Detalles**) abre el panel lateral. Selecciona un archivo.
- Se previsualizan imágenes PNG, JPG, WEBP, GIF y SVG, y archivos de texto habituales (`txt`, `md`, `json`, `csv`, `log`, `yml`, `py`, `js`, `sh` y similares; primeros 128 KB).
- En Linux el panel muestra además fecha de creación, espacio en disco, permisos y propietario.
- **Tamaño de una carpeta** (Linux): selecciona la carpeta y pulsa **Calcular tamaño de la carpeta**. No se calcula hasta que lo pides.

## Ver, ordenar y preferencias

- **Vistas:** iconos (`Ctrl+1`), lista (`Ctrl+2`), detalles (`Ctrl+3`).
- **Ordenar:** clic en la cabecera de una columna o menú **Ordenar**. Carpetas primero.
- **Ocultos:** `Ctrl+H`.
- **Favoritos:** **Anclar** añade la carpeta actual. Clic derecho sobre un favorito para cambiarle el nombre, subirlo, bajarlo o quitarlo.
- **Más → Preferencias:** tema (del sistema, claro u oscuro), densidad (cómoda o compacta) y perfil de recursos (ligero, equilibrado o rendimiento).

## Medidores (solo Linux)

Abajo a la derecha: RAM usada en Linux y disco usado en la unidad de la carpeta abierta. Se refrescan cada 30 segundos y solo con la ventana a la vista y con el foco. Son informativos: no liberan nada. En ventanas de menos de 860 px de ancho se ocultan.

## Línea de comandos dentro de la aplicación

Pulsa `Ctrl+K` (o **Más → Línea de comandos**), escribe el comando y pulsa **Ejecutar**.

| Comando | Ejemplo | Qué hace |
| --- | --- | --- |
| `ir <ruta o ubicación>` | `ir Descargas Linux` | Abre una carpeta, por nombre de ubicación o por ruta |
| `buscar <texto>` | `buscar factura` | Busca aquí y en las subcarpetas |
| `carpeta <nombre>` | `carpeta informes 2026` | Crea una carpeta aquí |
| `archivo <nombre>` | `archivo notas.txt` | Crea un archivo vacío aquí |
| `pestana` | `pestana` | Abre una pestaña nueva |
| `ventana` | `ventana` | Abre otra ventana (solo Linux) |
| `doble` | `doble` | Activa o quita el doble panel |
| `comparar` | `comparar` | Compara los dos paneles (solo Linux) |
| `papelera` | `papelera` | Abre la papelera para restaurar (solo Linux) |
| `ocultos` | `ocultos` | Muestra u oculta los archivos ocultos |
| `preferencias` | `preferencias` | Tema, densidad y perfil |
| `ayuda` | `ayuda` | Cómo se usa |

No es una terminal: solo entiende esta lista y no ejecuta programas.

## Línea de comandos en la Terminal (solo Linux)

Con el `.deb` instalado, el mismo programa funciona desde la Terminal **sin abrir la ventana**. Si le pasas un comando, lo ejecuta y termina; sin argumentos, abre la ventana. Con el AppImage, sustituye `chromeos-file-explorer` por `./chromeos-file-explorer_0.3.0_amd64.AppImage`.

```bash
chromeos-file-explorer ayuda                        # todos los comandos
chromeos-file-explorer version                      # 0.3.0

chromeos-file-explorer ls ~/Downloads               # listar (sin ruta: la carpeta actual)
chromeos-file-explorer buscar informe ~/Documents   # buscar por nombre, con subcarpetas
chromeos-file-explorer info ~/Downloads/foto.jpg    # tipo, tamaño, permisos, propietario
chromeos-file-explorer carpeta ~/Documents/2026     # crear una carpeta

chromeos-file-explorer copiar a.txt b.txt ~/Documents   # el último argumento es el destino
chromeos-file-explorer mover ~/Downloads/foto.jpg ~/Pictures
chromeos-file-explorer papelera ~/Downloads/viejo.txt   # recuperable

chromeos-file-explorer comprimir fotos.zip ~/Pictures/viaje   # crea fotos.zip en la carpeta actual
chromeos-file-explorer extraer paquete.tar.gz ~/Documents     # crea ~/Documents/paquete
chromeos-file-explorer comparar ~/Documents ~/Respaldo        # primer nivel, con contenido

chromeos-file-explorer estado                       # RAM y disco
chromeos-file-explorer actualizar                   # ver la sección siguiente
```

- Usa comillas si la ruta tiene espacios: `"Mis fotos"`.
- `copiar` y `mover` nunca sobrescriben: ante un nombre ocupado usan `informe (2).txt`, sin preguntar.
- Solo se trabaja dentro de `$HOME`, `/mnt/chromeos` y `/mnt/shared`.
- El código de salida es distinto de 0 si algo falló.

## Actualizar desde la Terminal (solo `.deb`, desde la 0.3.0)

El comando `actualizar` cierra la aplicación, instala un `.deb` de esta aplicación con APT y la vuelve a abrir.

```bash
# Con el .deb nuevo en Descargas:
chromeos-file-explorer actualizar

# O indicando el archivo:
chromeos-file-explorer actualizar ~/Downloads/chromeos-file-explorer_X.Y.Z_amd64.deb

# Sin reabrir la ventana al terminar:
chromeos-file-explorer actualizar ~/Downloads/chromeos-file-explorer_X.Y.Z_amd64.deb --sin-abrir
```

- Sin ruta, toma el `chromeos-file-explorer_*.deb` **modificado más recientemente** entre la carpeta actual, `~/Downloads`, `~/Descargas` y las Descargas de ChromeOS compartidas con Linux. Si tienes varios, indica la ruta.
- Antes de cerrar nada comprueba que el paquete es de esta aplicación y pide tu contraseña de `sudo` si hace falta.
- **No lo ejecutes con una copia o un movimiento en marcha**: cierra la aplicación.
- Para pasar de la 0.2.0 a la 0.3.0 no sirve (el comando no existía): usa `sudo apt install ./chromeos-file-explorer_0.3.0_amd64.deb`.

## Aviso de falta de memoria (solo Linux)

Si al abrir la aplicación Linux tiene menos de 350 MB de memoria disponible, aparece un aviso antes de cargar la ventana, con dos botones: **Cerrar** y **Abrir de todas formas**. El umbral se cambia con una variable de entorno, en MB:

```bash
CHROMEOS_FILE_EXPLORER_MIN_MB=250 chromeos-file-explorer   # avisar por debajo de 250 MB
CHROMEOS_FILE_EXPLORER_MIN_MB=0 chromeos-file-explorer     # no avisar
```

Se comprueba al abrir la aplicación y al abrir una ventana nueva; no se vigila mientras la usas.

## Atajos de teclado

| Atajo | Acción |
| --- | --- |
| `F1` | Ayuda |
| `F2` | Cambiar nombre (con varios seleccionados, en lote) |
| `F3` / `F6` | Doble panel / cambiar de panel |
| `F5` / `Ctrl+R` | Actualizar |
| `Ctrl+K` | Línea de comandos |
| `Ctrl+L` / `F4` | Escribir una ruta |
| `Ctrl+F` | Buscar |
| `Ctrl+T` / `Ctrl+W` | Nueva pestaña / cerrar pestaña |
| `Ctrl+Mayús+T` | Reabrir la pestaña cerrada |
| `Ctrl+Tab` / `Ctrl+Mayús+Tab` | Pestaña siguiente / anterior |
| `Ctrl+N` | Nueva ventana (solo Linux) |
| `Ctrl+Mayús+N` | Nueva carpeta |
| `Alt+←` / `Alt+→` | Atrás / Adelante |
| `Alt+↑` / `Retroceso` | Subir de carpeta |
| `Ctrl+C` / `Ctrl+X` / `Ctrl+V` | Copiar / Cortar / Pegar |
| `Ctrl+A` / `Ctrl+Mayús+A` | Seleccionar todo / invertir selección |
| `Supr` | Enviar a la papelera |
| `Enter` | Abrir |
| `Ctrl+1` / `Ctrl+2` / `Ctrl+3` | Iconos / lista / detalles |
| `Ctrl+H` | Elementos ocultos |
| `Ctrl+B` | Panel de navegación |
| `Alt+Mayús+P` | Panel de detalles y vista previa |
| Tecla de menú / `Mayús+F10` | Menú contextual |
| `Esc` | Cancela la búsqueda en marcha; si no hay, cierra el menú y limpia la selección |

En la versión web abierta en una pestaña normal de Chrome, algunos atajos (`Ctrl+T`, `Ctrl+W`…) se los queda el navegador.

## Límites conocidos

- Listado máximo de 10.000 elementos por carpeta (se avisa al truncar).
- Sin miniaturas en la lista.
- Sin RAR ni 7z.
- Sin pausa ni reanudación de transferencias.
- Sin búsqueda por contenido.
- Sin ubicaciones de red propias (SMB, SFTP, WebDAV).
- Sin portapapeles de archivos ni arrastre hacia o desde otras aplicaciones.
- Sin eliminación permanente (decisión de diseño).
- Sin acceso a rutas que ChromeOS no comparta con Linux, ni a archivos protegidos de Android.

Si algo falla, mira [SOLUCION-DE-PROBLEMAS.md](SOLUCION-DE-PROBLEMAS.md). Lo previsto está en [ROADMAP.md](ROADMAP.md).
