# Instalación

## 1. Requisitos del Chromebook

| Requisito | Valor | Cómo comprobarlo |
| --- | --- | --- |
| Linux (Crostini) activado | Sí | Configuración de ChromeOS → *Desarrolladores* → *Entorno de desarrollo de Linux* |
| Arquitectura | `x86_64` | `uname -m` |
| Distribución del contenedor | Debian 12 (*bookworm*) o superior | `cat /etc/os-release` |
| WebKitGTK | 4.1 | `pkg-config --modversion webkit2gtk-4.1` |
| Espacio libre | ≥ 1 GB para el paquete; ≥ 6 GB si vas a compilar | `df -h ~` |

Si tu contenedor es anterior a Debian 12, actualízalo siguiendo la documentación de Google; **no mezcles repositorios de Debian** en el mismo contenedor.

## 2. Instalar el paquete publicado

```bash
cd ~/Downloads
curl -LO https://github.com/vladimiracunadev-create/chromeos-file-explorer/releases/latest/download/chromeos-file-explorer_0.1.1_amd64.deb
curl -LO https://github.com/vladimiracunadev-create/chromeos-file-explorer/releases/latest/download/SHA256SUMS
sha256sum --check --ignore-missing SHA256SUMS
sudo apt install ./chromeos-file-explorer_0.1.1_amd64.deb
```

`apt install ./archivo.deb` resuelve las dependencias del sistema (GTK3, WebKitGTK 4.1). Si `sha256sum` no responde `OK`, **no instales el archivo**: vuelve a descargarlo o abre una incidencia.

La aplicación queda en el lanzador de ChromeOS, dentro de **Aplicaciones de Linux**, con el nombre *ChromeOS File Explorer*.

### Desinstalar

```bash
sudo apt remove chrome-os-file-explorer
```

El paquete Debian se llama `chrome-os-file-explorer` (lo deriva Tauri del nombre del producto), aunque el archivo publicado sea `chromeos-file-explorer_0.1.1_amd64.deb`. Compruébalo con `dpkg -l | grep explorer`.

No se borran tus documentos. Las preferencias de la interfaz (tema, vista, favoritos) viven en el almacenamiento local de la ventana WebKit y desaparecen al eliminar el perfil de la aplicación.

## 3. Compartir carpetas con Linux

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

## 4. Compilar desde el código fuente

### 4.1 Dependencias de compilación

```bash
sudo apt update
sudo apt install -y build-essential curl file git pkg-config \
  libwebkit2gtk-4.1-dev libgtk-3-dev libayatana-appindicator3-dev \
  librsvg2-dev libssl-dev libxdo-dev xdg-utils libglib2.0-bin unzip
```

### 4.2 Cadenas de herramientas

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh   # Rust; abre una terminal nueva después
# Node.js 22 LTS con tu gestor de versiones habitual
corepack enable && corepack prepare pnpm@10 --activate           # o https://pnpm.io/installation
rustc --version && node --version && pnpm --version
```

### 4.3 Compilar

```bash
git clone https://github.com/vladimiracunadev-create/chromeos-file-explorer.git
cd chromeos-file-explorer
bash scripts/build-chromeos.sh
```

El script comprueba las herramientas y las bibliotecas, limita Cargo a dos trabajos en paralelo (`CARGO_BUILD_JOBS=2`, pensado para equipos con 8 GB de RAM), ejecuta las pruebas y genera el paquete:

```
src-tauri/target/release/bundle/deb/chromeos-file-explorer_0.1.1_amd64.deb
```

Instálalo con `sudo apt install ./src-tauri/target/release/bundle/deb/*.deb`.

La primera compilación descarga el índice de *crates* y necesita conexión a internet; la aplicación ya instalada no necesita internet para trabajar con archivos locales.

## 5. Problemas frecuentes

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| `Falta cargo. Consulta README.md` | Rust no está en el `PATH` | Abre una terminal nueva o `source ~/.cargo/env` |
| `Faltan dependencias WebKitGTK/GTK` | Falta `libwebkit2gtk-4.1-dev` | Repite el paso 4.1 |
| El panel lateral aparece vacío | ChromeOS no ha compartido ninguna carpeta | Paso 3 |
| `La papelera no está disponible en esta unidad` | La unidad (USB, red) no admite `gio trash` | Mueve el archivo a `$HOME` y bórralo desde ahí |
| La compilación se queda sin memoria | Demasiados trabajos en paralelo | `CARGO_BUILD_JOBS=1 bash scripts/build-chromeos.sh` |
| `dpkg: dependency problems` | Se usó `dpkg -i` en vez de `apt` | `sudo apt --fix-broken install` |

Más respuestas en [FAQ.md](FAQ.md).
