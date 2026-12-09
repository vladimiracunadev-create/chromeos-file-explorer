# Preguntas frecuentes

## Instalación en ChromeOS

**Descargué el `.deb` y ChromeOS me dice que ya no se admiten instaladores de paquetes Debian.**
Correcto: Google retiró la instalación de aplicaciones Linux desde la interfaz al pasar a la arquitectura *Baguette* —observado en ChromeOS 145 y formalmente obsoleto en la 147—, así que el doble clic ya no instala nada. Usa la **aplicación instalable desde Chrome**, que no necesita Linux: abre <https://vladimiracunadev-create.github.io/chromeos-file-explorer/> y pulsa **Instalar** en la barra de direcciones. Si prefieres el `.deb` y ya tienes Crostini, instálalo desde la Terminal con `sudo apt install ./chromeos-file-explorer_0.2.0_amd64.deb`.

**¿Necesito activar Linux?**
No. La vía recomendada funciona en un Chromebook sin Linux, sin Terminal y sin permisos de administrador.

**¿Es una página web o una aplicación?**
Las dos cosas. Es una aplicación web instalable: al instalarla queda en el lanzador de ChromeOS con su icono y se abre en su propia ventana, sin barra de navegador. El acceso a tus archivos lo concede el propio ChromeOS con su selector de Archivos.

**¿Sube mis archivos a algún servidor?**
No. No hay servidor, ni cuentas, ni telemetría. Los archivos se leen y se escriben en el equipo con la File System Access API del navegador; lo único que se descarga de internet es la propia aplicación.

**¿Necesita internet?**
No para trabajar con archivos locales. La primera vez sí, para instalarla.

**¿Sustituye a la aplicación Archivos de ChromeOS?**
No. Archivos de ChromeOS sigue siendo necesaria para Android, Play Store, compartir carpetas con Linux y conceder el acceso inicial.

**¿Funciona en un Chromebook ARM?**
La aplicación instalable sí: no depende de la arquitectura. El paquete `.deb` solo se publica para `x86_64`.

## Carpetas y permisos

**¿Por qué no veo nada al abrirla?**
Porque arranca sin acceso a nada. Pulsa **Agregar carpeta…** y elige una carpeta en el selector de ChromeOS.

**¿Qué carpetas puedo conceder?**
Mis archivos, Descargas, carpetas de Google Drive sincronizadas, unidades USB, tarjetas SD y las carpetas del contenedor Linux. Puedes conceder varias.

**¿Cómo retiro el acceso a una carpeta?**
Clic derecho sobre ella en el panel lateral. No se borra nada: solo se quita el acceso.

**Me dice «Chrome retiró el permiso sobre…».**
Chrome recuerda los permisos, pero los pierde si se limpian los datos del sitio o pasa mucho tiempo. Vuelve a agregar la carpeta.

**Me dice «Ya no existe…».**
La carpeta o el archivo se movió o se borró fuera de la aplicación. Pulsa `F5`.

**¿Dónde guarda mis preferencias?**
Tema, vista, orden, elementos ocultos y favoritos se guardan en el almacenamiento local del navegador. Los permisos de carpeta se guardan en IndexedDB. No se guarda contenido de archivos en ningún sitio.

## Operaciones con archivos

**¿Por qué no puedo eliminar un archivo de forma permanente?**
Es una decisión de diseño. **Enviar a la papelera** mueve el elemento a la carpeta `.Papelera` de la carpeta concedida (en la versión Linux usa `gio trash`). Para borrar definitivamente, usa Archivos de ChromeOS.

**¿Cómo recupero algo de la papelera?**
`Ctrl+H` para mostrar los elementos ocultos, entra en `.Papelera` y mueve el elemento de vuelta.

**¿Por qué no me pregunta si quiero reemplazar al copiar?**
Porque nunca sobrescribe. Si el destino ya existe, la operación falla con un mensaje. Cambia el nombre del origen o vacía el destino y repite.

**Copié varios archivos y hubo un error a la mitad. ¿Qué pasó?**
Las transferencias son secuenciales y no son transaccionales: los elementos anteriores al fallo ya se copiaron o movieron. La aplicación avisa con *«Operación posiblemente parcial»*. Actualiza con `F5` y revisa origen y destino.

**¿Puedo arrastrar y soltar archivos?**
Todavía no. Usa cortar/copiar y pegar (`Ctrl+X` / `Ctrl+C` / `Ctrl+V`).

**¿El portapapeles funciona con otras aplicaciones?**
No. El portapapeles de archivos es interno a la aplicación.

**La carpeta tiene más de 10.000 elementos y la lista aparece cortada.**
Es el límite de listado, y se avisa en la barra superior. Usa la búsqueda o entra a una subcarpeta más concreta.

**¿Cómo cambio el idioma?**
La interfaz está en español. La internacionalización está prevista para 1.0.

## Versión Linux (`.deb`)

**¿Por qué no veo mi carpeta de Descargas de ChromeOS, Drive o el USB?**
Porque ChromeOS no los ha compartido con Linux. En **Archivos**, clic derecho sobre la carpeta o la unidad → **Compartir con Linux**. Después pulsa `F5`.

**Me dice «La papelera no está disponible en esta unidad».**
Algunas unidades (USB con sistemas de archivos sin soporte, montajes de red) no admiten `gio trash`. El archivo **no** se eliminó. Muévelo a `$HOME` y bórralo desde ahí.

**¿Es seguro instalar el `.deb` de la página de *releases*?**
Se compila en GitHub Actions a partir del código de este repositorio y se publica junto a `SHA256SUMS`. Verifica el checksum antes de instalar (`sha256sum --check --ignore-missing SHA256SUMS`). Si no coincide, no lo instales y abre una incidencia.

## Desarrollo

**¿Cómo veo la interfaz sin conceder carpetas reales?**
`pnpm install && pnpm dev:demo` abre la interfaz con un sistema de archivos simulado en memoria. No toca archivos reales y lo indica con un aviso permanente. Ese código no entra en la aplicación que se instala.

**¿Cómo pruebo el backend de ChromeOS sin un Chromebook?**
`pnpm dev:web` y abre `/pruebas/fsa.html`: ejecuta `src/fsa.ts` contra el sistema de archivos privado del navegador, que usa la misma API. Son 42 comprobaciones y no toca ningún archivo del equipo.

**¿Cómo reporto un fallo o una vulnerabilidad?**
Fallos: en [Issues](https://github.com/vladimiracunadev-create/chromeos-file-explorer/issues), con la plantilla correspondiente. Seguridad: sigue [SECURITY.md](../SECURITY.md); no abras una incidencia pública.
