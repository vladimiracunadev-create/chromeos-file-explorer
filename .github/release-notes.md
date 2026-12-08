Un Chromebook admite tres familias de aplicaciones —web, Android y Linux—. Este release publica un instalador para cada una. **Elige una sola.**

## 1. Desde Chrome, sin Linux (recomendada)

No descargues nada de aquí. Abre <https://vladimiracunadev-create.github.io/chromeos-file-explorer/> en **Chrome** y pulsa **Instalar** en la barra de direcciones. La aplicación queda en el lanzador de ChromeOS, se abre en su propia ventana y trabaja sobre las carpetas que le concedas con el selector de **Archivos** (Mis archivos, Descargas, Google Drive, USB).

Dos clics. Sin Linux, sin Terminal, sin permisos de administrador y sin cuenta.

## 2. APK (Android)

`chromeos-file-explorer_*.apk` — la misma aplicación empaquetada para Android. Requiere activar **Configuración → Desarrolladores → Desarrollar aplicaciones Android → Depuración por ADB** (reinicia el equipo una vez) y, en la Terminal de Linux:

```bash
adb connect arc
adb install chromeos-file-explorer_0.2.0.apk
```

## 3. Google Play

`chromeos-file-explorer_*.aab` — listo para subir a Play Console. Publicarlo requiere una cuenta de desarrollador de Google Play (25 USD, pago único) y la revisión de Google. Una vez publicado se instala desde la Play Store del Chromebook, sin ADB y sin Linux.

## 4. AppImage (Linux, sin instalar)

`chromeos-file-explorer_*_amd64.AppImage` — un único archivo ejecutable en Crostini:

```bash
chmod +x chromeos-file-explorer_0.2.0_amd64.AppImage
./chromeos-file-explorer_0.2.0_amd64.AppImage
```

## 5. Paquete `.deb` (Linux)

`chromeos-file-explorer_*_amd64.deb` — **ChromeOS ya no instala `.deb` con doble clic**, hay que usar la Terminal:

```bash
sudo apt install ./chromeos-file-explorer_0.2.0_amd64.deb
```

## 6. Servirla tú mismo

`chromeos-file-explorer_*_web.zip` — la aplicación web completa, para servirla desde tu propio HTTPS o `localhost`.

---

## Verifica antes de instalar

```bash
sha256sum --check --ignore-missing SHA256SUMS
```

`SHA256SUMS` cubre los cinco archivos. El APK y el AAB van firmados; la huella del certificado es `76:8E:C9:22:DB:80:6E:9C:F8:BE:B9:E7:AC:F8:E7:F0:C7:95:10:E2:CD:BB:B6:E0:6F:D9:3A:CF:C9:53:7F:70`.

## Garantías que mantiene, en todas las vías

- **Nunca sobrescribe**: si el destino ya existe, la operación falla con un mensaje.
- **No elimina de forma permanente**: enviar a la papelera mueve el elemento a `.Papelera`, dentro de la carpeta concedida (o a la papelera del escritorio en la versión Linux).
- **Solo lo que concedes**: sin servidor, sin cuentas y sin telemetría.

El registro de cambios está en [CHANGELOG.md](https://github.com/vladimiracunadev-create/chromeos-file-explorer/blob/main/CHANGELOG.md), las instrucciones completas en [docs/INSTALACION.md](https://github.com/vladimiracunadev-create/chromeos-file-explorer/blob/main/docs/INSTALACION.md) y lo verificado frente a lo pendiente en [docs/VALIDACION.md](https://github.com/vladimiracunadev-create/chromeos-file-explorer/blob/main/docs/VALIDACION.md).
