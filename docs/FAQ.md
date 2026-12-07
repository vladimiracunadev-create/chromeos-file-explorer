# Preguntas frecuentes

**¿Sustituye a la aplicación Archivos de ChromeOS?**
No. Es una aplicación Linux que corre dentro del contenedor Crostini y solo ve `$HOME` y las carpetas que ChromeOS comparte con Linux. Archivos de ChromeOS sigue siendo necesaria para Android, Play Store y para compartir carpetas.

**¿Por qué no veo mi carpeta de Descargas de ChromeOS, Drive o el USB?**
Porque ChromeOS no los ha compartido con Linux. En **Archivos**, clic derecho sobre la carpeta o la unidad → **Compartir con Linux**. Después pulsa `F5` en el explorador.

**¿Funciona en un Chromebook ARM?**
El objetivo inicial es `x86_64` con Debian 12 y WebKitGTK 4.1. En ARM debería compilar desde el código fuente, pero no está verificado y no se publica paquete.

**¿Necesita internet?**
No para trabajar con archivos locales. Sí la primera vez que compilas desde el código fuente (descarga de dependencias).

**¿Dónde guarda mis datos?**
No guarda contenido de archivos en ningún sitio. Las preferencias (tema, vista, orden, elementos ocultos y favoritos) viven en el almacenamiento local de la ventana WebKit, dentro del perfil de la aplicación en el contenedor.

**¿Envía algo a internet?**
No. No hay telemetría, no hay cuentas y la política de seguridad de contenido de la ventana (`default-src 'self'`) impide cargar recursos remotos.

**¿Por qué no puedo eliminar un archivo de forma permanente?**
Es una decisión de diseño de la versión 0.1: la aplicación solo envía a la papelera con `gio trash`. Para borrar definitivamente, usa la papelera del escritorio o `rm` en la Terminal.

**Me dice «La papelera no está disponible en esta unidad».**
Algunas unidades (USB con sistemas de archivos sin soporte, montajes de red) no admiten `gio trash`. El archivo **no** se eliminó. Muévelo a `$HOME` y bórralo desde ahí, o usa la Terminal.

**¿Por qué no me pregunta si quiero reemplazar al copiar?**
Porque nunca sobrescribe. Si el destino ya existe, la operación falla con un mensaje. Cambia el nombre del origen o vacía el destino y repite.

**Copié varios archivos y hubo un error a la mitad. ¿Qué pasó?**
Las transferencias son secuenciales y no son transaccionales: los elementos anteriores al fallo ya se copiaron o movieron. La aplicación avisa con *«Operación posiblemente parcial»*. Actualiza con `F5` y revisa origen y destino.

**¿Puedo arrastrar y soltar archivos?**
Todavía no. Usa cortar/copiar y pegar (`Ctrl+X` / `Ctrl+C` / `Ctrl+V`).

**¿El portapapeles funciona con otras aplicaciones?**
No. El portapapeles de archivos es interno a la aplicación. La integración con el portapapeles del escritorio está prevista para 0.2.

**La carpeta tiene más de 10.000 elementos y la lista aparece cortada.**
Es el límite de listado, y se avisa en la barra superior. Usa la búsqueda o entra a una subcarpeta más concreta.

**¿Cómo cambio el idioma?**
La interfaz está en español. La internacionalización está prevista para 1.0.

**¿Cómo veo la interfaz sin instalar nada en un Chromebook?**
`pnpm install && pnpm dev:web` abre la interfaz en un navegador con un sistema de archivos simulado en memoria. No toca archivos reales y lo indica con un aviso permanente.

**¿Es seguro instalar el `.deb` de la página de *releases*?**
Se compila en GitHub Actions a partir del código de este repositorio y se publica junto a `SHA256SUMS`. Verifica el checksum antes de instalar (`sha256sum --check --ignore-missing SHA256SUMS`). Si no coincide, no lo instales y abre una incidencia.

**¿Cómo reporto un fallo o una vulnerabilidad?**
Fallos: en [Issues](https://github.com/vladimiracunadev-create/chromeos-file-explorer/issues), con la plantilla correspondiente. Seguridad: sigue [SECURITY.md](../SECURITY.md); no abras una incidencia pública.
