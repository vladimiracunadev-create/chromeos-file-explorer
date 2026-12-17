# Solución de problemas

Busca el síntoma; cada fila dice por qué pasa y qué hacer. Los comandos se escriben en la **Terminal de Linux** del Chromebook.

## Instalar y actualizar

| Síntoma | Causa | Solución |
| --- | --- | --- |
| «No compatible» al hacer doble clic en el `.deb` | ChromeOS 145 y posteriores no instalan `.deb` con doble clic | `cd` a la carpeta del archivo y `sudo apt install ./chromeos-file-explorer_0.3.0_amd64.deb` |
| `Unable to locate package chromeos-file-explorer_…deb` o `Unsupported file` | Falta el `./` delante, o no estás en la carpeta del archivo | `ls *.deb` para comprobarlo y repite con `./` delante del nombre |
| El archivo está en Descargas de ChromeOS y Linux no lo ve | Esa carpeta no está compartida con Linux | **Archivos** → clic derecho en Descargas → **Compartir con Linux** (queda en `/mnt/chromeos/MyFiles/Downloads`), o arrastra el `.deb` a *Archivos de Linux* |
| `dpkg: dependency problems` | Se instaló con `dpkg -i`, que no trae dependencias | `sudo apt --fix-broken install` |
| `Depends: libwebkit2gtk-4.1-0 but it is not installable` | El contenedor es anterior a Debian 12 | `cat /etc/os-release` para verlo; actualiza el contenedor, o usa la versión web |
| `package architecture (amd64) does not match system` | Chromebook con procesador ARM (`uname -m` responde `aarch64`) | No hay paquete ARM: usa la versión web/PWA |
| `Could not get lock /var/lib/dpkg/lock` | Hay otra instalación o actualización en curso | Espera a que termine y repite |
| `sha256sum` no responde `OK` | Descarga incompleta o alterada | No lo instales. Vuelve a descargar el archivo y `SHA256SUMS` del mismo release |
| Instalé la 0.3.0 y veo la interfaz vieja | La ventana anterior seguía abierta | Cierra todas las ventanas y vuelve a abrir. Comprueba con `chromeos-file-explorer version` |
| Sigue el icono antiguo en el lanzador | ChromeOS guarda el icono en caché | Cierra la aplicación y espera o reinicia Linux (clic derecho en Terminal → **Apagar Linux**) |
| Doble clic en el AppImage y no pasa nada | Falta el permiso de ejecución | `chmod +x chromeos-file-explorer_0.3.0_amd64.AppImage` y ejecútalo con `./` |
| El AppImage habla de `FUSE` o `libfuse2` | El contenedor no tiene FUSE | `APPIMAGE_EXTRACT_AND_RUN=1 ./chromeos-file-explorer_0.3.0_amd64.AppImage` |
| «No compatible» al abrir el `.apk` | ChromeOS no instala APK con doble clic | Vía ADB, ver [INSTALACION.md](INSTALACION.md#2-apk-la-aplicación-en-el-lanzador-de-android) |
| El `.aab` no se abre con nada | No es un instalador: es para subirlo a Google Play | Usa otra vía |

## El comando `actualizar`

| Síntoma | Causa | Solución |
| --- | --- | --- |
| `chromeos-file-explorer actualizar` abre la ventana en vez de actualizar, o no existe | Tienes la 0.2.0: el comando existe desde la 0.3.0 | `sudo apt install ./chromeos-file-explorer_0.3.0_amd64.deb` esta vez |
| `No encontré ningún chromeos-file-explorer_*.deb` | El archivo no está en la carpeta actual ni en Descargas, o tiene otro nombre | `chromeos-file-explorer actualizar /ruta/completa/al/archivo.deb` |
| `… no es un paquete de ChromeOS File Explorer. No se instaló nada` | El `.deb` indicado es de otro programa | Revisa la ruta |
| `APT necesita permisos de administrador. No se cambió nada` | `sudo` falló o se canceló | Repite y escribe la contraseña |
| `APT no pudo instalar el paquete. Sigues con la versión anterior` | Lee el mensaje de APT que aparece encima: dependencias, bloqueo, o una versión más antigua que la instalada | Corrige esa causa e inténtalo de nuevo |
| Instaló otra versión de la que esperaba | Sin ruta, usa el `.deb` modificado más recientemente | Indica la ruta del archivo |

## Abrir la aplicación

| Síntoma | Causa | Solución |
| --- | --- | --- |
| Aviso **Falta memoria para abrir el Explorador de archivos** | Linux tiene menos de 350 MB disponibles | Cierra pestañas de Chrome u otras aplicaciones y vuelve a abrir. **Abrir de todas formas** la abre igual. El umbral se cambia con `CHROMEOS_FILE_EXPLORER_MIN_MB` |
| `Ctrl+N` no abre otra ventana y sale un mensaje sobre memoria | La misma comprobación, al abrir ventanas nuevas | Libera memoria, o usa pestañas (`Ctrl+T`) |
| La ventana queda en blanco o se cierra sola | Suele ser falta de memoria o un problema de WebKitGTK | Ábrela desde la Terminal con `chromeos-file-explorer` y lee lo que imprime. `chromeos-file-explorer estado` muestra la RAM. Adjunta la salida si abres una incidencia |
| `command not found: chromeos-file-explorer` | No está instalado el `.deb` (el AppImage no se añade al `PATH`) | Instala el `.deb`, o llama al AppImage por su ruta |

## Archivos

| Síntoma | Causa | Solución |
| --- | --- | --- |
| No veo Descargas de ChromeOS, Drive o el USB (Linux) | No están compartidos con Linux | **Archivos** → clic derecho → **Compartir con Linux**, y `F5` |
| `Ruta fuera del espacio autorizado` | La versión de Linux solo trabaja en `$HOME`, `/mnt/chromeos` y `/mnt/shared` | Trabaja dentro de esas carpetas |
| `Enlace simbólico: operación no permitida` | La aplicación no modifica nada a través de enlaces | Opera sobre la carpeta o el archivo real |
| `No se copian enlaces simbólicos` | El elemento, o algo dentro de la carpeta, es un enlace | Quita el enlace de lo seleccionado, o cópialo desde la Terminal con `cp -a` |
| `Ya existe un archivo o carpeta con ese nombre` | La aplicación nunca sobrescribe | Elige otro nombre, o **Conservar ambos** al copiar |
| `La copia no se pudo verificar. El original sigue intacto` | Al mover entre discos, la copia no resultó idéntica al original | No se borró el original. Revisa el destino y el estado de la unidad antes de repetir |
| `No queda espacio suficiente en el destino` | Disco lleno | Libera espacio o elige otro destino |
| Cancelé una copia de varios archivos y algunos sí están | Cancelar detiene lo que falta; lo ya terminado se conserva | Revisa el destino y envía a la papelera lo que no quieras |
| Veo un `.cfe-parcial-…` oculto | Es el temporal de una copia que se interrumpió porque el programa murió o se apagó el equipo | El original no se tocó. Comprueba que no hay ninguna copia en marcha y envía ese temporal a la papelera |
| La lista se corta en 10.000 elementos | Es el límite de listado | Usa la búsqueda o entra en una subcarpeta |

## Papelera, búsqueda y comprimidos

| Síntoma | Causa | Solución |
| --- | --- | --- |
| `La papelera no está disponible en esta unidad` | Algunas unidades no admiten `gio trash` | No se eliminó nada. Mueve el archivo a `$HOME` y envíalo a la papelera desde ahí |
| Envié algo a la papelera y no sale en **Papelera y restaurar** | El panel lista `~/.local/share/Trash`; otras unidades pueden tener su propia papelera | Búscalo en la carpeta `.Trash-<número>` de esa unidad (`Ctrl+H` para verla) |
| `La carpeta original ya no existe o no está autorizada` al restaurar | Se movió o borró la carpeta de origen | Escribe otra carpeta en **Restaurar en otra carpeta** |
| No encuentro el panel de papelera | Estás en la versión web, PWA o APK | `Ctrl+H` y entra en `.Papelera` |
| La búsqueda no encuentra algo que sé que está | Límite alcanzado, archivo oculto o la búsqueda es por nombre | Acota la carpeta, activa ocultos con `Ctrl+H`, o usa el perfil **Rendimiento** en Preferencias |
| `Formato no admitido` al extraer | Solo ZIP, TAR, TAR.GZ, TGZ y GZ | Para RAR o 7z usa otra herramienta |
| `El archivo contiene un enlace…` o `Entrada peligrosa en el archivo` | El comprimido trae enlaces o rutas que salen del destino; se rechaza por seguridad | No se extrajo nada. Si confías en él, extráelo desde la Terminal con la herramienta correspondiente |
| `La descompresión supera el límite permitido` | Más de 8 GB, o más que el espacio libre menos 128 MB | Libera espacio, o extrae desde la Terminal |
| No aparece **Comprimir en ZIP** ni **Comparar** | Son funciones de la versión de Linux | Instala el `.deb` |

## Versión web, PWA y APK

| Síntoma | Causa | Solución |
| --- | --- | --- |
| «Todavía no has concedido ninguna carpeta» | Es el estado inicial | **Agregar carpeta…** |
| «Este navegador no permite abrir carpetas locales» | No es Chrome, o es anterior a Chrome 86 | Usa Chrome actualizado |
| «Chrome retiró el permiso sobre…» | Se limpiaron los datos del sitio o caducó el permiso | Vuelve a agregar la carpeta |
| No aparece el icono **Instalar** | Ya está instalada, o la página no está en HTTPS | Búscala en el lanzador, o usa <https://vladimiracunadev-create.github.io/chromeos-file-explorer/> |
| El APK abre con una barra de navegador | Falta publicar `assetlinks.json` en la raíz del dominio | Funciona igual; ver [INSTALACION.md](INSTALACION.md#23-por-qué-puede-salir-una-barra-de-navegador) |

## Si nada de esto lo resuelve

Abre una [incidencia](https://github.com/vladimiracunadev-create/chromeos-file-explorer/issues) con:

1. Qué hiciste, qué esperabas y qué pasó (el texto literal del error).
2. La versión: `chromeos-file-explorer version`, o di que usas la web.
3. En Linux: `cat /etc/os-release`, `uname -m` y la salida de `chromeos-file-explorer estado`.

No incluyas rutas ni nombres de archivos personales. Un problema de seguridad no va en una incidencia pública: sigue [SECURITY.md](../SECURITY.md).
