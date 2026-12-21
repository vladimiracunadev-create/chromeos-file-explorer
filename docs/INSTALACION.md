# Instalación

Un Chromebook admite tres familias de aplicaciones —web, Android y Linux— y este proyecto publica un instalador para cada una. **Elige una sola fila.** La 1 es la recomendada y la única que no necesita nada previo.

| # | Vía | Qué instalas | Necesita Linux | Necesita Terminal | Arquitectura |
| --- | --- | --- | --- | --- | --- |
| 1 | **Desde Chrome** | La aplicación web instalable | No | No | Cualquiera |
| 2 | **APK** (Android) | `chromeos-file-explorer_0.3.0.apk` | Sí, para ADB | Sí | Cualquiera |
| 3 | **Google Play** | El `.aab`, publicado por ti | No | No | Cualquiera |
| 4 | **AppImage** (Linux) | `…_amd64.AppImage`, sin instalar | Sí | Sí | x86_64 |
| 5 | **Paquete `.deb`** (Linux) | `…_amd64.deb` | Sí | Sí | x86_64 |
| 6 | **Servirla tú** | `…_web.zip` en tu propio HTTPS | No | No | Cualquiera |

Las vías 1, 2, 3 y 6 son **la misma aplicación**: la web instalable. Las vías 2 y 3 la empaquetan dentro de un contenedor Android (TWA), así que una corrección publicada llega a todas a la vez. Las vías 4 y 5 son la versión nativa de Linux, con backend en Rust.

Todas mantienen las mismas garantías: nunca sobrescriben un archivo y no eliminan nada de forma permanente.

Qué archivos trae cada versión se ve en la [página de releases](https://github.com/vladimiracunadev-create/chromeos-file-explorer/releases): el APK y el AAB solo están si ese release los incluye. Si algo falla, ve a [SOLUCION-DE-PROBLEMAS.md](SOLUCION-DE-PROBLEMAS.md).

Antes de instalar cualquier archivo descargado, comprueba su checksum:

```bash
sha256sum --check --ignore-missing SHA256SUMS
```

---

## 1. Instalar en el Chromebook sin Linux (recomendada)

### 1.1 Requisitos

| Requisito | Valor | Cómo comprobarlo |
| --- | --- | --- |
| Navegador | **Chrome 86 o superior** —la versión que estrenó la File System Access API— | `chrome://version` |
| ChromeOS | Cualquiera que lleve ese Chrome; mantenlo actualizado | Configuración → *Acerca de ChromeOS* |
| Firefox, Safari | No sirven: no admiten esta API | — |
| Espacio libre | Unos pocos MB | La aplicación no copia tus archivos |

No hace falta activar Linux, ni Terminal, ni permisos de administrador. Tampoco hay cuenta ni registro.

### 1.2 Instalar

1. Abre <https://vladimiracunadev-create.github.io/chromeos-file-explorer/> en **Chrome**.
2. En la barra de direcciones aparece el icono **Instalar** (un monitor con una flecha). Púlsalo y confirma.
   Si no lo ves: menú **⋮ → Transmitir, guardar y compartir → Instalar página como aplicación**.
3. La aplicación queda en el **lanzador de ChromeOS**, con su propio icono, y se abre en una ventana sin barra de navegador. Puedes anclarla a la estantería.

Para actualizar no hay que hacer nada: la aplicación comprueba la red al abrirse y toma la versión publicada.
Para desinstalar: clic derecho en el icono del lanzador → **Desinstalar**.

### 1.3 Conceder carpetas

La aplicación arranca sin acceso a nada. Tú decides qué ve:

1. Pulsa **Agregar carpeta…** en el panel lateral (o el botón del centro la primera vez).
2. Se abre el selector de **Archivos de ChromeOS**. Elige la carpeta o la unidad.
3. Chrome pide permiso para **ver y editar** esa carpeta: acepta.

Qué puedes conceder:

| Ubicación | Notas |
| --- | --- |
| Mis archivos | La raíz de tus documentos en ChromeOS |
| Descargas | Lo habitual para empezar |
| Carpetas de Google Drive | Debe estar sincronizada y visible en Archivos |
| Unidades USB y tarjetas SD | Hay que volver a concederlas si cambias de unidad |
| Carpetas del contenedor Linux | Visibles en Archivos como *Archivos de Linux* |

Puedes agregar varias carpetas. Para **retirar** una: clic derecho sobre ella en el panel lateral. Retirarla no borra nada; solo quita el acceso.

Chrome recuerda los permisos entre sesiones. Si pasa mucho tiempo o se limpian los datos del sitio, puede volver a preguntar: acepta de nuevo, o agrega la carpeta otra vez.

### 1.4 La papelera

En esta vía no se usa la papelera del sistema. **Enviar a la papelera** mueve el elemento a una carpeta `.Papelera` dentro de la misma carpeta concedida. Nunca se elimina de forma permanente desde la aplicación.

Para recuperar algo: pulsa `Ctrl+H` para mostrar los elementos ocultos, entra en `.Papelera` y muévelo de vuelta. También se ve desde Archivos de ChromeOS.

### 1.5 Problemas frecuentes

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| No aparece el icono **Instalar** | No es Chrome, o la página no cargó completa | Usa Chrome y recarga; revisa que la URL sea `https://` |
| «Este navegador no permite abrir carpetas locales» | Chrome anterior a 86, u otro navegador | Actualiza ChromeOS, o abre la aplicación en Chrome |
| El selector no muestra Google Drive | Drive no está sincronizado en Archivos | Ábrelo primero en Archivos de ChromeOS |
| «Chrome retiró el permiso sobre…» | Se limpiaron los datos del sitio | Vuelve a agregar la carpeta |
| «Ya no existe…» | La carpeta se movió o se borró fuera de la aplicación | `F5` para actualizar y agrégala de nuevo |
| «Ya existe un archivo o carpeta con ese nombre» | La aplicación **nunca** sobrescribe | Cambia el nombre o el destino |
| No se instaló la aplicación pero la página funciona | No pasa nada: la vía web es la misma aplicación | Puedes trabajar desde la pestaña |

---

## 2. APK: la aplicación en el lanzador de Android

ChromeOS ejecuta aplicaciones Android. Cuando el release incluye un `.apk`, este que empaqueta esta misma aplicación web en un contenedor Android (TWA), así que es la misma aplicación con otro envoltorio.

### 2.1 Qué hace falta

| Requisito | Dónde |
| --- | --- |
| Linux (Crostini) activado | Configuración → *Desarrolladores* → *Entorno de desarrollo de Linux* |
| Depuración por ADB | Configuración → *Desarrolladores* → *Desarrollar aplicaciones Android* → **Depuración por ADB** |

Activar la depuración por ADB **reinicia el Chromebook**. Es un trámite de una sola vez; no borra nada y no hace falta modo desarrollador ni restablecer el equipo.

### 2.2 Instalar

Descarga el `.apk` del [release](https://github.com/vladimiracunadev-create/chromeos-file-explorer/releases/latest), muévelo a la carpeta **Archivos de Linux** y, en la Terminal:

```bash
sha256sum --check --ignore-missing SHA256SUMS
adb connect arc
adb install chromeos-file-explorer_0.3.0.apk
```

`arc` es el nombre del contenedor Android dentro de ChromeOS. La aplicación aparece en el lanzador junto al resto de apps Android.

Desinstalar: clic derecho en el icono del lanzador → **Desinstalar**, o `adb uninstall io.github.vladimiracunadev_create.chromeosfileexplorer`.

### 2.3 Por qué puede salir una barra de navegador

El APK está firmado con un certificado propio. Para que Android lo reconozca como dueño del sitio y abra sin barra de direcciones, el dominio debe publicar la huella de ese certificado en `https://vladimiracunadev-create.github.io/.well-known/assetlinks.json`. Ese archivo está generado en [`android/assetlinks.json`](../android/assetlinks.json); hay que copiarlo al repositorio que sirve la **raíz** del dominio. Mientras no esté, la aplicación funciona igual, solo que muestra la barra.

## 3. Google Play

Si el release incluye el `.aab` (Android App Bundle), está listo para subir a Play Console. Es la vía más cómoda para quien instale después: se busca en la Play Store del Chromebook y se instala, sin ADB, sin Linux y sin Terminal.

Lo que hace falta, y que solo puede poner el dueño de la aplicación:

- Cuenta de desarrollador de Google Play: 25 USD, pago único.
- Ficha de tienda: capturas, descripción, política de privacidad y clasificación de contenido.
- La revisión de Google, que suele tardar días.

Al publicar, Google re-firma la aplicación con su propia clave: habrá que actualizar `assetlinks.json` con la huella que indique Play Console.

## 4. AppImage: Linux sin instalar nada

```bash
sha256sum --check --ignore-missing SHA256SUMS
chmod +x chromeos-file-explorer_0.3.0_amd64.AppImage
./chromeos-file-explorer_0.3.0_amd64.AppImage
```

Un único archivo ejecutable, sin `apt`, sin dependencias que resolver y sin dejar rastro en el sistema: para borrarlo, borra el archivo. Requiere Crostini en x86_64. Es la versión nativa (Rust), así que ve `$HOME` y lo que ChromeOS comparta con Linux, no las carpetas concedidas desde Chrome.

## 5. Paquete `.deb` en Crostini (avanzado)

> **ChromeOS ya no instala paquetes `.deb` con doble clic.** Google retiró la instalación y desinstalación de aplicaciones Linux desde la interfaz al pasar a la nueva arquitectura *Baguette*; el comportamiento se observó en ChromeOS 145 y quedó formalmente obsoleto en la 147 ([novedades para desarrolladores de ChromeOS](https://developers.google.com/chromeos/app-development/develop/news)). Hay que instalar desde la **Terminal de Linux**. Si solo quieres usar el explorador, usa la vía 1.

> **Resultado verificado en un Chromebook real:** el paquete `.deb` se instaló y funcionó sin problemas en el entorno Debian de Linux (Crostini). La aplicación quedó funcional y operativa. Linux solo es necesario para esta vía nativa; la vía web recomendada no lo necesita.

### 5.1 Requisitos

| Requisito | Valor | Cómo comprobarlo |
| --- | --- | --- |
| Linux (Crostini) activado | Sí | Configuración → *Desarrolladores* → *Entorno de desarrollo de Linux* |
| Arquitectura | `x86_64` | `uname -m` |
| Distribución del contenedor | Debian 12 (*bookworm*) o superior | `cat /etc/os-release` |
| WebKitGTK | 4.1 | `pkg-config --modversion webkit2gtk-4.1` |
| Espacio libre | ≥ 1 GB para el paquete; ≥ 6 GB si vas a compilar | `df -h ~` |

Si tu contenedor es anterior a Debian 12, actualízalo siguiendo la documentación de Google; **no mezcles repositorios de Debian** en el mismo contenedor.

### 5.2 Instalar

```bash
cd ~/Downloads
curl -LO https://github.com/vladimiracunadev-create/chromeos-file-explorer/releases/download/v0.3.0/chromeos-file-explorer_0.3.0_amd64.deb
curl -LO https://github.com/vladimiracunadev-create/chromeos-file-explorer/releases/download/v0.3.0/SHA256SUMS
sha256sum --check --ignore-missing SHA256SUMS
sudo apt install ./chromeos-file-explorer_0.3.0_amd64.deb
```

`apt install ./archivo.deb` resuelve las dependencias del sistema (GTK3, WebKitGTK 4.1). Si `sha256sum` no responde `OK`, **no instales el archivo**: vuelve a descargarlo o abre una incidencia.

La aplicación queda en el lanzador de ChromeOS, dentro de **Aplicaciones de Linux**, con el nombre *ChromeOS File Explorer*.

### 5.3 Desinstalar

```bash
sudo apt remove chrome-os-file-explorer
```

El paquete Debian se llama `chrome-os-file-explorer` (lo deriva Tauri del nombre del producto), aunque el archivo publicado sea `chromeos-file-explorer_0.3.0_amd64.deb`. Compruébalo con `dpkg -l | grep explorer`.

No se borran tus documentos. Las preferencias de la interfaz (tema, vista, favoritos) viven en el almacenamiento local de la ventana WebKit y desaparecen al eliminar el perfil de la aplicación.

### 5.4 Compartir carpetas con Linux

El contenedor solo ve lo que ChromeOS le comparte:

1. Abre **Archivos** (la aplicación de ChromeOS).
2. Clic derecho sobre la carpeta o la unidad → **Compartir con Linux**.
3. La ubicación aparece bajo `/mnt/chromeos/...` dentro del contenedor y en el panel **Acceso rápido** del explorador.

Ubicaciones que se detectan automáticamente, si existen:

| Nombre en la aplicación | Ruta |
| --- | --- |
| Archivos Linux | `$HOME` |
| Documentos | `$HOME/Documents` |
| Descargas Linux | `$HOME/Downloads` |
| ChromeOS compartido | `/mnt/chromeos` o `/mnt/shared` |
| Mis archivos | `/mnt/chromeos/MyFiles` |
| Descargas ChromeOS | `/mnt/chromeos/MyFiles/Downloads` |
| Google Drive | `/mnt/chromeos/GoogleDrive` |
| USB y unidades | `/mnt/chromeos/removable` |

No ejecutes la aplicación como `root`: perderías la correspondencia de permisos y la papelera de `gio`.

### 5.5 Problemas frecuentes

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| «Ya no se admiten instaladores de paquete Debian» | ChromeOS 145+ retiró la instalación con doble clic | Instala desde la Terminal (5.2) o usa la vía 1 |
| El panel lateral aparece vacío | ChromeOS no ha compartido ninguna carpeta | Paso 5.4 |
| `La papelera no está disponible en esta unidad` | La unidad (USB, red) no admite `gio trash` | Mueve el archivo a `$HOME` y bórralo desde ahí |
| `dpkg: dependency problems` | Se usó `dpkg -i` en vez de `apt` | `sudo apt --fix-broken install` |
| Aviso **Falta memoria para abrir el Explorador de archivos** | Linux tiene menos de 350 MB disponibles | Cierra pestañas de Chrome u otras aplicaciones, o pulsa **Abrir de todas formas** |

El resto de casos está en [SOLUCION-DE-PROBLEMAS.md](SOLUCION-DE-PROBLEMAS.md).

---

## 6. Servirla tú mismo

El zip `chromeos-file-explorer_0.3.0_web.zip` contiene la aplicación web completa. Sírvelo por **HTTPS** o desde `localhost`: la File System Access API no funciona en orígenes no seguros. Después se instala igual que en la vía 1.

## 7. Vías que no existen, y por qué

Para que la lista esté completa, esto es lo que un Chromebook **no** admite para esta aplicación:

| Formato | Por qué no |
| --- | --- |
| **Extensión de Chrome** (`.crx`) | Una extensión no obtiene acceso de lectura y escritura a Mis archivos, Drive o un USB. Ese acceso solo lo concede la File System Access API, que es lo que usa la vía 1. |
| **Chrome App empaquetada** | Google retiró las Chrome Apps; ya no se instalan ni en ChromeOS. |
| **Instalador `.exe` o `.msi`** | Son de Windows. Un Chromebook no los ejecuta. |
| **Flatpak o Snap** | Crostini no los trae configurados y no aportan nada sobre el `.deb` o el AppImage. |
| **`.deb` o AppImage para ARM** | Solo se publica `x86_64`. En un Chromebook ARM, usa la vía 1, 2 o 3: funcionan en cualquier arquitectura. |

## 8. Compilar desde el código fuente

### 8.1 Solo la aplicación web instalable

Funciona en cualquier sistema operativo; no necesita Rust.

```bash
git clone https://github.com/vladimiracunadev-create/chromeos-file-explorer.git
cd chromeos-file-explorer
pnpm install
pnpm build:web     # resultado en dist/
pnpm preview       # sírvelo en http://127.0.0.1:4173
```

Para instalarla hay que servirla por **HTTPS** o desde `localhost`: la File System Access API no funciona en orígenes no seguros.

### 8.2 Dependencias para el paquete `.deb`

```bash
sudo apt update
sudo apt install -y build-essential curl file git pkg-config \
  libwebkit2gtk-4.1-dev libgtk-3-dev libayatana-appindicator3-dev \
  librsvg2-dev libssl-dev libxdo-dev xdg-utils libglib2.0-bin unzip
```

### 8.3 Cadenas de herramientas

Se necesita **Rust 1.89 o posterior** (lo exige la librería de ZIP). La versión de Rust de Debian no alcanza: instálalo con `rustup`.

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh   # Rust; abre una terminal nueva después
# Node.js 22 LTS con tu gestor de versiones habitual
corepack enable && corepack prepare pnpm@10 --activate           # o https://pnpm.io/installation
rustc --version && node --version && pnpm --version
```

### 8.4 Compilar el paquete

```bash
bash scripts/build-chromeos.sh
```

El script comprueba las herramientas y las bibliotecas, limita Cargo a dos trabajos en paralelo (`CARGO_BUILD_JOBS=2`, pensado para equipos con 8 GB de RAM), ejecuta las pruebas y genera el paquete:

```
src-tauri/target/release/bundle/deb/*.deb
```

Tauri nombra el archivo según el nombre del producto; en el release se publica como `chromeos-file-explorer_0.3.0_amd64.deb`.

Instálalo con `sudo apt install ./src-tauri/target/release/bundle/deb/*.deb`.

La primera compilación descarga el índice de *crates* y necesita conexión a internet; la aplicación ya instalada no necesita internet para trabajar con archivos locales.

### 8.5 Problemas frecuentes al compilar

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| `Falta cargo. Consulta README.md` | Rust no está en el `PATH` | Abre una terminal nueva o `source ~/.cargo/env` |
| `Faltan dependencias WebKitGTK/GTK` | Falta `libwebkit2gtk-4.1-dev` | Repite el paso 8.2 |
| La compilación se queda sin memoria | Demasiados trabajos en paralelo | `CARGO_BUILD_JOBS=1 bash scripts/build-chromeos.sh` |

---

## 9. Actualizar y desinstalar

Cada vía se actualiza y se quita por su cuenta. Nada de esto borra tus archivos: la aplicación nunca guarda nada propio dentro de las carpetas que le concediste, salvo la carpeta `.Papelera` que tú hayas usado.

| Vía | Actualizar | Desinstalar |
| --- | --- | --- |
| 1. Desde Chrome | Sola. Cierra y vuelve a abrir la aplicación; si no cambia, abre su menú **⋮ → Recargar** o quita la caché del sitio en `chrome://settings/content/all` | Clic derecho en el icono del lanzador → **Desinstalar**, o `chrome://apps` → clic derecho → **Quitar de Chrome** |
| 2. APK | Descarga el APK de la versión nueva y `adb install -r chromeos-file-explorer_X.Y.Z.apk` (el `-r` conserva los datos) | Mantén pulsado el icono → **Desinstalar**, o `adb uninstall io.github.vladimiracunadev_create.chromeosfileexplorer` |
| 3. Google Play | La actualiza Play cuando publiques una versión nueva | Desde Play o desde el lanzador |
| 4. AppImage | Borra el archivo antiguo y descarga el nuevo | Borra el archivo `.AppImage`; no deja nada instalado |
| 5. Paquete `.deb` | De 0.2.0 a 0.3.0: `sudo apt install ./chromeos-file-explorer_0.3.0_amd64.deb`. Desde la 0.3.0 en adelante: `chromeos-file-explorer actualizar` (ver abajo) | `sudo apt remove chrome-os-file-explorer` |
| 6. Servirla tú | Sustituye el contenido del zip en tu servidor | Quita los archivos del servidor y desinstala la aplicación como en la vía 1 |

### Actualizar el `.deb` paso a paso

**De la 0.2.0 a la 0.3.0** (la 0.2.0 no tiene el comando `actualizar`):

1. Cierra la aplicación.
2. En la Terminal de Linux:

   ```bash
   cd ~/Downloads
   curl -LO https://github.com/vladimiracunadev-create/chromeos-file-explorer/releases/download/v0.3.0/chromeos-file-explorer_0.3.0_amd64.deb
   curl -LO https://github.com/vladimiracunadev-create/chromeos-file-explorer/releases/download/v0.3.0/SHA256SUMS
   sha256sum --check --ignore-missing SHA256SUMS
   sudo apt install ./chromeos-file-explorer_0.3.0_amd64.deb
   ```

3. Comprueba: `chromeos-file-explorer version` debe responder `0.3.0`.

No hace falta desinstalar antes.

**De la 0.3.0 en adelante:**

1. Descarga el `.deb` nuevo en Descargas y comprueba su checksum.
2. `chromeos-file-explorer actualizar` — o `chromeos-file-explorer actualizar ruta/al/archivo.deb` si tienes varios.
3. Escribe tu contraseña de `sudo` si la pide. El comando cierra la aplicación, instala y la vuelve a abrir.

Detalles del comando en [USO.md](USO.md#actualizar-desde-la-terminal-solo-deb-desde-la-030).

---

Qué queda en el equipo después de desinstalar, y cómo quitarlo:

- **Permisos de carpetas y preferencias** (vías 1, 2, 3 y 6): viven en el almacenamiento del sitio en Chrome. Se borran desinstalando la aplicación o desde `chrome://settings/content/all`, buscando el dominio desde el que la instalaste.
- **Carpeta `.Papelera`**: queda dentro de cada carpeta que concediste. Revísala antes de desinstalar si enviaste algo ahí; se ve con `Ctrl+H` en la aplicación o con la aplicación Archivos de ChromeOS activando **Mostrar archivos ocultos**.
- **Vías 4 y 5**: no guardan permisos; el acceso dependía de las carpetas que compartiste con Linux, que se dejan de compartir desde **Archivos → clic derecho → Compartir con Linux**.

Para saber qué versión tienes instalada, compara el número de la [última versión publicada](https://github.com/vladimiracunadev-create/chromeos-file-explorer/releases/latest) con el que aparece en [CHANGELOG.md](../CHANGELOG.md).

---

Más respuestas en [FAQ.md](FAQ.md).
