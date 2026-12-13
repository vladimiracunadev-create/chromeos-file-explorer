## Empieza por aquí

En un Chromebook, **la mayoría de los archivos de esta página no se instalan haciendo doble clic**. Si lo intentas, ChromeOS te dirá «no compatible» o directamente no hará nada. Esto no es un fallo tuyo ni del archivo: es cómo funciona ChromeOS. Esta tabla te dice qué esperar de cada uno.

| Archivo | ¿Doble clic en el Chromebook? | Qué necesita de verdad |
| --- | --- | --- |
| *(ninguno)* — **vía Chrome** | — | **Nada.** Se instala desde una dirección web. Es la vía recomendada |
| `…_amd64.deb` | ❌ «No compatible» | Linux activado **+ Terminal** |
| `…_amd64.AppImage` | ❌ No hace nada | Linux activado **+ Terminal** |
| `….apk` | ❌ «No compatible» | Linux activado **+ ADB + un reinicio** |
| `….aab` | ❌ Nunca se instala | **No es instalable.** Solo sirve para subirlo a Google Play |
| `…_web.zip` | ❌ Nunca se instala | Es la aplicación para alojarla en tu propio servidor |

**Si solo quieres usar la aplicación en tu Chromebook: no descargues nada de esta página. Ve a la vía 1.**

---

## Vía 1 — Desde Chrome, sin Linux y sin descargar nada (recomendada)

Esta es la única que no necesita nada previo. Son dos minutos.

1. En el Chromebook, abre **Chrome**.
2. Escribe esta dirección y pulsa Intro:
   `https://vladimiracunadev-create.github.io/chromeos-file-explorer/`
3. Verás la aplicación con el mensaje «Todavía no has concedido ninguna carpeta». **Es correcto**: todavía no ve nada de tu disco.
4. Mira el extremo derecho de la barra de direcciones: aparece un icono de **instalar** (una pantalla con una flecha hacia abajo). Púlsalo y confirma **Instalar**.
   - Si no aparece el icono: abre el menú **⋮** de Chrome → **Enviar, guardar y compartir** → **Instalar página como aplicación**.
   - Si tampoco está ahí, es que ya la tienes instalada: búscala en el lanzador.
5. La aplicación queda en el **lanzador** de ChromeOS, con su icono, y se abre en su propia ventana, sin barra de navegador.
6. Dentro de la aplicación, pulsa **Agregar carpeta…**. Se abre el selector de **Archivos** de ChromeOS.
7. Elige la carpeta que quieras que vea. **Consejo: elige «Mis archivos»**, así cuelgan de ella Descargas, Documentos, las carpetas de Google Drive y los USB que tengas conectados.
8. ChromeOS te pedirá confirmar el acceso: pulsa **Ver archivos** / **Permitir** (y **Permitir al editar** si te lo pregunta, porque la aplicación también escribe).
9. Ya está. La carpeta aparece en el panel izquierdo y puedes trabajar con ella.

**Por qué hay que conceder la carpeta.** En ChromeOS, ninguna aplicación que no sea la aplicación **Archivos** de Google puede leer tu disco por su cuenta: ni una aplicación web, ni una de Android. El sistema obliga a que tú autorices qué carpetas se ven. No hay forma de saltárselo, y es lo que impide que esta aplicación —o cualquier otra— toque nada que no le hayas dado.

**Se recuerda entre sesiones.** Cierra la aplicación, apaga el Chromebook y vuelve: las carpetas concedidas siguen ahí. Si alguna vez Chrome vuelve a preguntar, pulsa de nuevo sobre la carpeta y acepta.

**Para quitar una carpeta:** clic derecho sobre ella en el panel izquierdo. Se deja de ver; **no se borra nada**.

**Sin conexión:** una vez instalada, abre y funciona sin internet. (Verificado en Chrome de escritorio; en Chromebook está pendiente de comprobar.)

**Actualizar:** sola. Cierra y vuelve a abrir la aplicación.

**Desinstalar:** clic derecho en su icono del lanzador → **Desinstalar**.

---

## Vía 2 — APK (aplicación Android)

Es la misma aplicación metida en un contenedor Android. **No sirve de nada descargarla y hacer doble clic**: ChromeOS no instala APK así.

**Qué necesitas antes:**

1. **Linux activado**: Configuración → **Avanzada** → **Desarrolladores** → **Entorno de desarrollo de Linux** → *Activar*. Descarga unos cientos de MB y tarda varios minutos.
2. **Depuración por ADB**: Configuración → **Avanzada** → **Desarrolladores** → **Desarrollar aplicaciones Android** → *Activar la depuración por ADB*. **El Chromebook se reinicia** y te pedirá confirmar. Esto **no** borra tus datos.
3. **ADB instalado** en la Terminal de Linux:
   ```bash
   sudo apt update && sudo apt install -y android-tools-adb
   ```

**Instalar:**

```bash
# 1. Descarga el APK dentro de Linux
wget https://github.com/vladimiracunadev-create/chromeos-file-explorer/releases/download/v0.2.0/chromeos-file-explorer_0.2.0.apk

# 2. Conecta con el contenedor de Android de ChromeOS
adb connect arc

# 3. Acepta en la pantalla del Chromebook el aviso de depuración que aparece

# 4. Instala
adb install chromeos-file-explorer_0.2.0.apk
```

Queda en el lanzador como aplicación Android. **Puede abrirse con una barra de navegador encima**: es normal mientras no esté publicado el archivo `assetlinks.json` en la raíz del dominio. La aplicación funciona igual.

**Desinstalar:** mantén pulsado su icono → **Desinstalar**, o `adb uninstall io.github.vladimiracunadev_create.chromeosfileexplorer`.

---

## Vía 3 — Google Play (`.aab`)

**Este archivo no se instala. Ni en tu Chromebook ni en ningún sitio.** Un `.aab` es el formato que Google Play acepta para publicar; la tienda genera a partir de él el APK de cada dispositivo.

Solo sirve si **tú** quieres publicar la aplicación en Play:

1. Crear una cuenta de desarrollador de Google Play: 25 USD, pago único.
2. Subir `chromeos-file-explorer_0.2.0.aab` en Play Console.
3. Pasar la revisión de Google.
4. Una vez publicada, se instala desde la Play Store del Chromebook como cualquier otra aplicación: sin Linux, sin ADB y sin Terminal.

Está publicado aquí para que no dependas de nadie si algún día quieres hacerlo.

---

## Vía 4 — AppImage (Linux, sin instalar)

Un único archivo ejecutable, la versión nativa de Linux. **Necesita Linux activado** (Configuración → Avanzada → Desarrolladores → Entorno de desarrollo de Linux) y solo funciona en equipos **x86_64** (Intel o AMD; no sirve en Chromebooks con procesador ARM).

```bash
# 1. Descárgalo dentro de Linux
wget https://github.com/vladimiracunadev-create/chromeos-file-explorer/releases/download/v0.2.0/chromeos-file-explorer_0.2.0_amd64.AppImage

# 2. Dale permiso de ejecución (sin esto, no arranca y no avisa de nada)
chmod +x chromeos-file-explorer_0.2.0_amd64.AppImage

# 3. Ejecútalo
./chromeos-file-explorer_0.2.0_amd64.AppImage
```

Si dice `FUSE` o `libfuse2`, arráncalo así:

```bash
APPIMAGE_EXTRACT_AND_RUN=1 ./chromeos-file-explorer_0.2.0_amd64.AppImage
```

**Para que vea tus archivos de ChromeOS**, compártelos con Linux: aplicación **Archivos** → clic derecho sobre la carpeta → **Compartir con Linux**. Aparecen dentro de Linux en `/mnt/chromeos`.

**Desinstalar:** borra el archivo. No deja nada instalado.

---

## Vía 5 — Paquete `.deb` (Linux)

**Importante: ChromeOS retiró la instalación de paquetes `.deb` con doble clic a partir de la versión 145.** Si haces doble clic, te dirá que no es compatible. No está roto el paquete: ya no existe esa forma de instalarlo. Hay que usar la Terminal.

> **Instalación verificada en un Chromebook real.** El paquete `.deb` se instaló y funcionó sin problemas en el entorno Debian de Linux (Crostini); la aplicación quedó funcional y operativa. Linux solo es necesario para esta vía nativa: la instalación desde Chrome de la vía 1 funciona sin Linux.

Necesita **Linux activado** y un Chromebook **x86_64**.

```bash
# 1. Descárgalo dentro de Linux
wget https://github.com/vladimiracunadev-create/chromeos-file-explorer/releases/download/v0.2.0/chromeos-file-explorer_0.2.0_amd64.deb

# 2. Instálalo (el ./ del principio es obligatorio)
sudo apt install ./chromeos-file-explorer_0.2.0_amd64.deb
```

Queda en el lanzador, en la carpeta **Aplicaciones de Linux**.

**Para que vea tus archivos**: aplicación **Archivos** → clic derecho sobre la carpeta → **Compartir con Linux**.

**Actualizar:** `sudo apt install ./chromeos-file-explorer_X.Y.Z_amd64.deb` sobre la versión instalada.
**Desinstalar:** `sudo apt remove chromeos-file-explorer`.

---

## Vía 6 — Servirla tú mismo (`_web.zip`)

No es un instalador: es la aplicación web completa, para alojarla donde quieras.

1. Descomprime `chromeos-file-explorer_0.2.0_web.zip`.
2. Sirve su contenido desde **HTTPS** o desde `localhost`. Sin una de las dos cosas, el navegador **no** permite abrir carpetas locales ni instalar la aplicación: es un requisito de seguridad del navegador, no del proyecto.
3. Abre esa dirección en Chrome e instálala igual que en la vía 1.

---

## Comprueba lo que descargas

```bash
sha256sum --check --ignore-missing SHA256SUMS
```

`SHA256SUMS` cubre los cinco archivos. El APK y el AAB van firmados; la huella del certificado es `76:8E:C9:22:DB:80:6E:9C:F8:BE:B9:E7:AC:F8:E7:F0:C7:95:10:E2:CD:BB:B6:E0:6F:D9:3A:CF:C9:53:7F:70`.

---

## Qué hacer si algo falla

| Lo que ves | Qué significa | Qué hacer |
| --- | --- | --- |
| «No compatible» al abrir el `.deb` | ChromeOS 145 o posterior ya no instala `.deb` con doble clic | Vía 5, por Terminal, con Linux activado |
| «No compatible» al abrir el `.apk` | Un Chromebook no instala APK con doble clic | Vía 2, con ADB |
| Doble clic al AppImage y no pasa nada | Falta el permiso de ejecución | `chmod +x` (vía 4) |
| El `.aab` no se abre con nada | Correcto: no es instalable | Vía 3, o usa la vía 1 |
| No aparece el icono de instalar en Chrome | La página no está en HTTPS, o ya está instalada | Usa la dirección de la vía 1, o búscala en el lanzador |
| La aplicación abre pero no muestra archivos | Todavía no has concedido ninguna carpeta | Pulsa **Agregar carpeta…** y elige «Mis archivos» |
| «Este navegador no permite abrir carpetas locales» | No es Chrome, o es una versión anterior a Chrome 86 | Usa Chrome actualizado |
| Dice que Chrome retiró el permiso | ChromeOS revocó el acceso a esa carpeta | Vuelve a pulsar la carpeta y acepta, o agrégala de nuevo |

---

## Garantías que mantiene, en todas las vías

- **Nunca sobrescribe**: si el destino ya existe, la operación falla con un mensaje.
- **No elimina de forma permanente**: enviar a la papelera mueve el elemento a `.Papelera`, dentro de la carpeta concedida (o a la papelera del escritorio en la versión Linux).
- **Solo lo que concedes**: sin servidor, sin cuentas y sin telemetría.

## Qué está verificado y qué no

Lo comprobado y lo que sigue pendiente de probar en un Chromebook real está detallado, sin adornos, en [docs/VALIDACION.md](https://github.com/vladimiracunadev-create/chromeos-file-explorer/blob/main/docs/VALIDACION.md). El registro de cambios está en [CHANGELOG.md](https://github.com/vladimiracunadev-create/chromeos-file-explorer/blob/main/CHANGELOG.md) y la guía completa, con cómo actualizar y desinstalar cada vía, en [docs/INSTALACION.md](https://github.com/vladimiracunadev-create/chromeos-file-explorer/blob/main/docs/INSTALACION.md).
