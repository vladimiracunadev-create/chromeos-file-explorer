# Hoja de ruta

Las fechas no se comprometen: el orden sí. Una función pasa a «hecho» solo cuando está verificada, y lo que exige hardware real se mantiene como punto aparte hasta comprobarlo en un Chromebook.

## 0.3.0 — Hecho

- [x] Árbol de carpetas expandible, doble panel y ventanas independientes (ventanas, solo en Linux).
- [x] Arrastrar y soltar dentro de la aplicación.
- [x] Transferencias con progreso (Linux), cancelación, conflictos y resumen de fallos parciales.
- [x] Vista previa acotada de texto e imágenes.
- [x] Ver y restaurar la papelera (Linux).
- [x] ZIP seguro y extracción de TAR, TAR.GZ, TGZ y GZ (Linux).
- [x] Búsqueda por extensión, tipo, tamaño y fecha.
- [x] Línea de comandos interna y en Terminal; comando `actualizar`.
- [x] Aviso de falta de memoria al abrir.
- [x] `Cargo.lock` versionado; prueba de instalación y actualización del `.deb` en CI.

## Pendiente

Sin versión asignada todavía:

- [ ] Miniaturas.
- [ ] Soporte de 7z.
- [ ] Ubicaciones de red: SMB, SFTP y WebDAV, con credenciales en un almacén seguro del sistema. Nunca contraseñas en texto plano.
- [ ] Portapapeles de archivos compartido con otras aplicaciones.
- [ ] Arrastrar hacia otras aplicaciones.
- [ ] Detección de presión de memoria en caliente (hoy solo se comprueba al abrir).
- [ ] Columnas configurables.
- [ ] Preferencias por carpeta.
- [ ] Pausa y reanudación de transferencias.
- [ ] Búsqueda por contenido, como opción explícita.
- [ ] Paquete para `arm64`.
- [ ] Actualizar `pruebas/fsa.html` a la interfaz de comandos de la 0.3.0.

## Pendiente de verificar en hardware real

- [ ] Vía web en un Chromebook: permisos, Google Drive, USB, papelera y uso sin conexión.
- [ ] APK 0.3.0 en un Chromebook.
- [ ] Unidades USB físicas con la versión de Linux.
- [ ] Ejecutar el plan completo de [VALIDACION.md](VALIDACION.md) y registrar los resultados, incluidos los fallos.

## 1.0 — Madurez

- [ ] Accesibilidad revisada con lector de pantalla y navegación completa por teclado.
- [ ] Otros idiomas (empezando por inglés).
- [ ] *Benchmarks* reales y matriz de compatibilidad por modelo y versión de ChromeOS.
- [ ] Distribución firmada y actualizaciones verificadas.

## Fuera de alcance

- Sustituir la aplicación Archivos de ChromeOS.
- Acceder a carpetas que el usuario no haya concedido, a lo que ChromeOS no comparta con Linux, ni a archivos protegidos de Android.
- Eliminación permanente de archivos desde la aplicación.
- Sobrescritura silenciosa de archivos existentes.
- Telemetría o cuentas de usuario.
