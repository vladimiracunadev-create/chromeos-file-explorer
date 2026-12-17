# ChromeOS File Explorer 0.3.0

> **Si tienes instalado el `.deb` 0.2.0, actualiza.** En la 0.2.0, enviar a la papelera la ruta de un enlace simbólico terminada en `/` movía a la papelera la carpeta real a la que apuntaba. La 0.3.0 lo corrige.

## Qué hay de nuevo

**En todas las versiones** (Linux, web, PWA):

- Doble panel (`F3`, `F6` para cambiar de panel) y árbol de carpetas.
- Pestañas que se renombran, duplican, reordenan y reabren (`Ctrl+Mayús+T`).
- Búsqueda cancelable, con filtros por extensión, tipo, tamaño y fecha.
- Copiar y mover arrastrando; ante un nombre repetido eliges **Conservar ambos** u **Omitir**.
- Duplicar y renombrar por lotes con vista previa.
- Vista previa de texto e imágenes.
- Preferencias (tema, densidad, perfil de recursos), línea de comandos interna (`Ctrl+K`) y ayuda (`F1`).
- Lista virtualizada e icono nuevo.

**Solo en la versión de Linux** (`.deb` y AppImage):

- Papelera con restaurar.
- Crear ZIP; ver y extraer ZIP, TAR, TAR.GZ, TGZ y GZ (sin RAR ni 7z).
- Comparar dos carpetas, tamaño de carpetas y medidores de RAM y disco.
- Progreso de las transferencias y ventanas nuevas (`Ctrl+N`).
- Comandos de Terminal: `chromeos-file-explorer ayuda`, y `chromeos-file-explorer actualizar` para las próximas versiones.
- Aviso al abrir si Linux tiene menos de 350 MB de memoria disponible.
- Binario más pequeño: de 12,0 MB a 8,3 MB.

**Integridad de tus archivos** (Linux): renombrado sin reemplazo, copias que no quedan a medias si fallan o se cancelan, y movimientos entre discos verificados byte a byte antes de retirar el original.

Todos los cambios: [CHANGELOG.md](https://github.com/vladimiracunadev-create/chromeos-file-explorer/blob/main/CHANGELOG.md). Mediciones: [docs/RENDIMIENTO.md](https://github.com/vladimiracunadev-create/chromeos-file-explorer/blob/main/docs/RENDIMIENTO.md).

## Qué archivo descargar

| Tu caso | Qué usar |
| --- | --- |
| No tengo Linux activado, o no quiero usar la Terminal | **Nada**: [abre la aplicación en Chrome](https://vladimiracunadev-create.github.io/chromeos-file-explorer/) e instálala (PWA) |
| Tengo Linux activado (Intel o AMD) y quiero todas las funciones | `chromeos-file-explorer_0.3.0_amd64.deb` |
| Quiero probar la versión de Linux sin instalar nada | `chromeos-file-explorer_0.3.0_amd64.AppImage` |
| Quiero alojar la versión web en mi servidor | `chromeos-file-explorer_0.3.0_web.zip` |
| Mi Chromebook es ARM | La versión web/PWA. No hay `.deb` ni AppImage para ARM |
| Quiero comprobar las descargas | `SHA256SUMS` |

Si este release incluye además `chromeos-file-explorer_0.3.0.apk` o `.aab`, mira la sección APK. El APK 0.3.0 no se ha probado en un equipo. Si no aparecen en la lista de archivos, este release no los trae.

## Cómo instalar

### `.deb` (recomendado si tienes Linux)

ChromeOS no instala `.deb` con doble clic. En la **Terminal de Linux**, con Debian 12 o superior:

```bash
cd ~/Downloads
curl -LO https://github.com/vladimiracunadev-create/chromeos-file-explorer/releases/download/v0.3.0/chromeos-file-explorer_0.3.0_amd64.deb
curl -LO https://github.com/vladimiracunadev-create/chromeos-file-explorer/releases/download/v0.3.0/SHA256SUMS
sha256sum --check --ignore-missing SHA256SUMS
sudo apt install ./chromeos-file-explorer_0.3.0_amd64.deb
```

Queda en el lanzador, en **Aplicaciones de Linux**. Para que vea Descargas, Drive o un USB: **Archivos** → clic derecho sobre la carpeta → **Compartir con Linux**.

Desinstalar: `sudo apt remove chrome-os-file-explorer`.

### AppImage

```bash
cd ~/Downloads
curl -LO https://github.com/vladimiracunadev-create/chromeos-file-explorer/releases/download/v0.3.0/chromeos-file-explorer_0.3.0_amd64.AppImage
chmod +x chromeos-file-explorer_0.3.0_amd64.AppImage
./chromeos-file-explorer_0.3.0_amd64.AppImage
```

Si menciona `FUSE` o `libfuse2`: `APPIMAGE_EXTRACT_AND_RUN=1 ./chromeos-file-explorer_0.3.0_amd64.AppImage`. Para quitarlo, borra el archivo.

### PWA (desde Chrome, sin Linux)

1. Abre <https://vladimiracunadev-create.github.io/chromeos-file-explorer/> en Chrome.
2. Pulsa el icono **Instalar** de la barra de direcciones (o **⋮ → Transmitir, guardar y compartir → Instalar página como aplicación**).
3. Dentro, pulsa **Agregar carpeta…** y elige qué carpeta puede ver.

No incluye lo marcado arriba como «solo en la versión de Linux».

### Zip web (servirla tú)

Descomprime `chromeos-file-explorer_0.3.0_web.zip` y sirve su contenido por **HTTPS** o desde `localhost`. Después se instala como la PWA.

### APK (solo si el release lo trae)

Necesita Linux activado y la depuración por ADB (**Configuración → Desarrolladores → Desarrollar aplicaciones Android**). En la Terminal:

```bash
adb connect arc
adb install chromeos-file-explorer_0.3.0.apk
```

El `.aab` no se instala: es para subirlo a Google Play.

## Cómo actualizar

| Tienes | Haz esto |
| --- | --- |
| `.deb` 0.2.0 o anterior | Descarga el nuevo y `sudo apt install ./chromeos-file-explorer_0.3.0_amd64.deb`. No hace falta desinstalar. El comando `actualizar` todavía no existe en tu versión |
| `.deb` 0.3.0 (para versiones futuras) | Deja el `.deb` nuevo en Descargas y `chromeos-file-explorer actualizar` |
| AppImage | Descarga el nuevo y borra el anterior |
| PWA | Nada: cierra y vuelve a abrir la aplicación |
| Zip web | Sustituye los archivos en tu servidor |
| APK | `adb install -r chromeos-file-explorer_0.3.0.apk` |

## Qué hacer si falla

| Lo que ves | Qué hacer |
| --- | --- |
| «No compatible» al abrir el `.deb` o el `.apk` | Es normal: se instalan desde la Terminal, con los comandos de arriba |
| `Unable to locate package` | Falta el `./` delante del nombre, o no estás en la carpeta del archivo |
| `dpkg: dependency problems` | `sudo apt --fix-broken install` |
| `libwebkit2gtk-4.1-0 … not installable` | Tu contenedor es anterior a Debian 12: actualízalo o usa la PWA |
| El AppImage no abre | `chmod +x`, y si habla de FUSE, `APPIMAGE_EXTRACT_AND_RUN=1` |
| Aviso de falta de memoria al abrir | Cierra pestañas de Chrome u otras aplicaciones, o pulsa **Abrir de todas formas** |
| No veo mis Descargas de ChromeOS | **Archivos** → clic derecho en la carpeta → **Compartir con Linux** |
| Veo la interfaz anterior | Cierra todas las ventanas y comprueba con `chromeos-file-explorer version` |
| `sha256sum` no dice `OK` | No instales el archivo; descárgalo de nuevo |

Guías completas: [instalación](https://github.com/vladimiracunadev-create/chromeos-file-explorer/blob/main/docs/INSTALACION.md) · [uso](https://github.com/vladimiracunadev-create/chromeos-file-explorer/blob/main/docs/USO.md) · [solución de problemas](https://github.com/vladimiracunadev-create/chromeos-file-explorer/blob/main/docs/SOLUCION-DE-PROBLEMAS.md). Si nada lo resuelve, [abre una incidencia](https://github.com/vladimiracunadev-create/chromeos-file-explorer/issues).

## Qué está probado y qué no

Probado: CI en verde (incluida la instalación de 0.2.0 y su actualización a 0.3.0 en Debian Bookworm y Trixie) y la aplicación real en un Chromebook con Debian 13. Sin probar: `arm64`, APK 0.3.0, unidades USB físicas y ubicaciones de red. Detalle en [docs/VALIDACION.md](https://github.com/vladimiracunadev-create/chromeos-file-explorer/blob/main/docs/VALIDACION.md).
