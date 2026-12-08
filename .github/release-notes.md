## Instalar en el Chromebook, sin Linux

No hace falta descargar nada de aquí. Abre <https://vladimiracunadev-create.github.io/chromeos-file-explorer/> en **Chrome** y pulsa **Instalar** en la barra de direcciones: la aplicación queda en el lanzador de ChromeOS, se abre en su propia ventana y trabaja sobre las carpetas que le concedas con el selector de **Archivos** (Mis archivos, Descargas, Google Drive, USB).

ChromeOS ya no instala paquetes `.deb` con doble clic, así que esta es la vía recomendada y la que se soporta.

## Artefactos

| Archivo | Para qué sirve |
| --- | --- |
| `chromeos-file-explorer_*_web.zip` | La aplicación web, para servirla por tu cuenta. Necesita HTTPS o `localhost`. |
| `chromeos-file-explorer_*_amd64.deb` | Paquete para el contenedor Linux (Crostini), **solo desde la Terminal**. |
| `SHA256SUMS` | Checksums de los dos. |

Verifica antes de instalar:

```bash
sha256sum --check --ignore-missing SHA256SUMS
```

Instalación del `.deb`: `sudo apt install ./chromeos-file-explorer_*_amd64.deb`

## Garantías que mantiene

- **Nunca sobrescribe**: si el destino ya existe, la operación falla con un mensaje.
- **No elimina de forma permanente**: enviar a la papelera mueve el elemento a `.Papelera`, dentro de la carpeta concedida (o a la papelera del escritorio en la versión Linux).
- **Solo lo que concedes**: sin servidor, sin cuentas y sin telemetría.

El registro de cambios completo está en [CHANGELOG.md](https://github.com/vladimiracunadev-create/chromeos-file-explorer/blob/main/CHANGELOG.md), y lo verificado frente a lo pendiente en [docs/VALIDACION.md](https://github.com/vladimiracunadev-create/chromeos-file-explorer/blob/main/docs/VALIDACION.md).
