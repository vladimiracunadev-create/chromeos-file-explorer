# Plan de validación en un Chromebook

Estas pruebas **no se han ejecutado todavía** en hardware real: es lo que falta para poder declarar la versión estable. Usa siempre una carpeta desechable dentro de `$HOME` y otra compartida desde ChromeOS. Anota el resultado real de cada punto, también cuando falle.

Entorno a registrar: modelo del Chromebook, versión de ChromeOS, salida de `cat /etc/os-release`, `uname -m`, RAM y espacio libre.

## 1. Instalación

- [ ] `sha256sum --check --ignore-missing SHA256SUMS` responde `OK`.
- [ ] `sudo apt install ./chromeos-file-explorer_0.1.1_amd64.deb` termina sin errores de dependencias.
- [ ] La aplicación aparece en el lanzador, dentro de *Aplicaciones de Linux*, y abre una ventana.
- [ ] `sudo apt remove chrome-os-file-explorer` desinstala sin borrar documentos personales.

## 2. Interfaz

- [ ] Las ubicaciones del panel lateral corresponden a lo realmente compartido con Linux.
- [ ] Pestañas: abrir, cerrar, cambiar; cada una conserva su historial.
- [ ] Atrás, adelante, subir y actualizar se habilitan y deshabilitan cuando corresponde.
- [ ] Ruta por segmentos y edición con `Ctrl+L`, incluida una ruta inexistente (debe avisar, no romperse).
- [ ] Las tres vistas, el orden por las cuatro columnas y ambas direcciones.
- [ ] Tema claro y oscuro: contraste legible en la pantalla real del Chromebook.
- [ ] Tras cerrar y volver a abrir se conservan tema, vista, orden, ocultos y favoritos.
- [ ] Todos los atajos de [USO.md](USO.md) responden.
- [ ] Nombres con espacios, tildes, emoji y nombres muy largos se muestran sin romper la disposición.

## 3. Operaciones

- [ ] Crear carpeta y documento de texto; repetir el mismo nombre debe fallar con aviso.
- [ ] Cambiar nombre; intentar `.`, `..`, un nombre con `/` y uno vacío: deben rechazarse.
- [ ] Copiar archivo y carpeta; comparar `sha256sum` de origen y destino.
- [ ] Copiar sobre un nombre existente: debe fallar sin tocar el destino.
- [ ] Mover dentro de la misma unidad y entre `$HOME` y una carpeta compartida.
- [ ] Mover una carpeta dentro de sí misma: debe rechazarse.
- [ ] Enviar a la papelera y comprobar que el archivo es recuperable.
- [ ] Papelera en una unidad que no la admite: debe avisar y **no** borrar.
- [ ] Abrir un archivo de texto con una aplicación Linux instalada.
- [ ] Propiedades de archivo, carpeta y enlace simbólico.

## 4. Seguridad

- [ ] Escribir `/etc` en la barra de ruta: debe rechazarse.
- [ ] Rutas con `../..` hasta salir del espacio autorizado: deben rechazarse.
- [ ] Enlace simbólico a `/etc` dentro de la carpeta de pruebas: no debe copiarse ni moverse.
- [ ] Búsqueda en una carpeta con un enlace a un árbol grande: no debe seguir el enlace ni colgarse.
- [ ] Carpeta sin permiso de lectura: aviso claro, sin cierre de la aplicación.

## 5. Casos límite

- [ ] Carpeta con 10.000 entradas o más: aparece el aviso de truncado; medir tiempo de listado, RAM y CPU.
- [ ] Búsqueda que alcanza los límites (1.000 coincidencias / 50.000 entradas examinadas).
- [ ] Retirar un USB en mitad de una copia: la aplicación avisa de operación parcial y no se cierra.
- [ ] Disco lleno durante una copia: mensaje comprensible; revisar el estado del destino.
- [ ] Mover muchos archivos a la vez y comprobar el estado de origen y destino tras un fallo intencionado.

## 6. Resultado

Registrar en una incidencia:

| Dato | Valor |
| --- | --- |
| Modelo y versión de ChromeOS | |
| Distribución del contenedor y arquitectura | |
| Versión de la aplicación o *commit* | |
| Pruebas superadas / ejecutadas | |
| Fallos encontrados | |
| Tiempos y consumo medidos | |

**No se declara estable** mientras queden puntos sin ejecutar, y **no se publican cifras de rendimiento** que nadie haya medido.
