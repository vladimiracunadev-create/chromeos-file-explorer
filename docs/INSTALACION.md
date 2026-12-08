# Instalación

Hay tres vías. La **1** es la recomendada y la única que no necesita Linux.

| Vía | Para quién | Necesita Linux | Necesita Terminal |
| --- | --- | --- | --- |
| 1. Aplicación instalable desde Chrome | Cualquier Chromebook | No | No |
| 2. Paquete `.deb` en Crostini | Quien ya usa el contenedor Linux | Sí | **Sí** |
| 3. Compilar desde el código | Desarrollo | Para el `.deb` | Sí |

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

## 2. Paquete `.deb` en Crostini (avanzado)

> **ChromeOS ya no instala paquetes `.deb` con doble clic.** Google retiró la instalación y desinstalación de aplicaciones Linux desde la interfaz al pasar a la nueva arquitectura *Baguette*; el comportamiento se observó en ChromeOS 145 y quedó formalmente obsoleto en la 147 ([novedades para desarrolladores de ChromeOS](https://developers.google.com/chromeos/app-development/develop/news)). Hay que instalar desde la **Terminal de Linux**. Si solo quieres usar el explorador, usa la vía 1.

### 2.1 Requisitos

| Requisito | Valor | Cómo comprobarlo |
| --- | --- | --- |
| Linux (Crostini) activado | Sí | Configuración → *Desarrolladores* → *Entorno de desarrollo de Linux* |
| Arquitectura | `x86_64` | `uname -m` |
| Distribución del contenedor | Debian 12 (*bookworm*) o superior | `cat /etc/os-release` |
| WebKitGTK | 4.1 | `pkg-config --modversion webkit2gtk-4.1` |
| Espacio libre | ≥ 1 GB para el paquete; ≥ 6 GB si vas a compilar | `df -h ~` |

Si tu contenedor es anterior a Debian 12, actualízalo siguiendo la documentación de Google; **no mezcles repositorios de Debian** en el mismo contenedor.

### 2.2 Instalar

```bash
cd ~/Downloads
curl -LO https://github.com/vladimiracunadev-create/chromeos-file-explorer/releases/latest/download/chromeos-file-explorer_0.2.0_amd64.deb
curl -LO https://github.com/vladimiracunadev-create/chromeos-file-explorer/releases/latest/download/SHA256SUMS
sha256sum --check --ignore-missing SHA256SUMS
sudo apt install ./chromeos-file-explorer_0.2.0_amd64.deb
```

`apt install ./archivo.deb` resuelve las dependencias del sistema (GTK3, WebKitGTK 4.1). Si `sha256sum` no responde `OK`, **no instales el archivo**: vuelve a descargarlo o abre una incidencia.

La aplicación queda en el lanzador de ChromeOS, dentro de **Aplicaciones de Linux**, con el nombre *ChromeOS File Explorer*.

### 2.3 Desinstalar

```bash
sudo apt remove chrome-os-file-explorer
```

El paquete Debian se llama `chrome-os-file-explorer` (lo deriva Tauri del nombre del producto), aunque el archivo publicado sea `chromeos-file-explorer_0.2.0_amd64.deb`. Compruébalo con `dpkg -l | grep explorer`.

No se borran tus documentos. Las preferencias de la interfaz (tema, vista, favoritos) viven en el almacenamiento local de la ventana WebKit y desaparecen al eliminar el perfil de la aplicación.

### 2.4 Compartir carpetas con Linux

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

### 2.5 Problemas frecuentes

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| «Ya no se admiten instaladores de paquete Debian» | ChromeOS 145+ retiró la instalación con doble clic | Instala desde la Terminal (2.2) o usa la vía 1 |
| El panel lateral aparece vacío | ChromeOS no ha compartido ninguna carpeta | Paso 2.4 |
| `La papelera no está disponible en esta unidad` | La unidad (USB, red) no admite `gio trash` | Mueve el archivo a `$HOME` y bórralo desde ahí |
| `dpkg: dependency problems` | Se usó `dpkg -i` en vez de `apt` | `sudo apt --fix-broken install` |

---

## 3. Compilar desde el código fuente

### 3.1 Solo la aplicación web instalable

Funciona en cualquier sistema operativo; no necesita Rust.

```bash
git clone https://github.com/vladimiracunadev-create/chromeos-file-explorer.git
cd chromeos-file-explorer
pnpm install
pnpm build:web     # resultado en dist/
pnpm preview       # sírvelo en http://127.0.0.1:4173
```

Para instalarla hay que servirla por **HTTPS** o desde `localhost`: la File System Access API no funciona en orígenes no seguros.

### 3.2 Dependencias para el paquete `.deb`

```bash
sudo apt update
sudo apt install -y build-essential curl file git pkg-config \
  libwebkit2gtk-4.1-dev libgtk-3-dev libayatana-appindicator3-dev \
  librsvg2-dev libssl-dev libxdo-dev xdg-utils libglib2.0-bin unzip
```

### 3.3 Cadenas de herramientas

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh   # Rust; abre una terminal nueva después
# Node.js 22 LTS con tu gestor de versiones habitual
corepack enable && corepack prepare pnpm@10 --activate           # o https://pnpm.io/installation
rustc --version && node --version && pnpm --version
```

### 3.4 Compilar el paquete

```bash
bash scripts/build-chromeos.sh
```

El script comprueba las herramientas y las bibliotecas, limita Cargo a dos trabajos en paralelo (`CARGO_BUILD_JOBS=2`, pensado para equipos con 8 GB de RAM), ejecuta las pruebas y genera el paquete:

```
src-tauri/target/release/bundle/deb/chromeos-file-explorer_0.2.0_amd64.deb
```

Instálalo con `sudo apt install ./src-tauri/target/release/bundle/deb/*.deb`.

La primera compilación descarga el índice de *crates* y necesita conexión a internet; la aplicación ya instalada no necesita internet para trabajar con archivos locales.

### 3.5 Problemas frecuentes al compilar

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| `Falta cargo. Consulta README.md` | Rust no está en el `PATH` | Abre una terminal nueva o `source ~/.cargo/env` |
| `Faltan dependencias WebKitGTK/GTK` | Falta `libwebkit2gtk-4.1-dev` | Repite el paso 3.2 |
| La compilación se queda sin memoria | Demasiados trabajos en paralelo | `CARGO_BUILD_JOBS=1 bash scripts/build-chromeos.sh` |

Más respuestas en [FAQ.md](FAQ.md).
