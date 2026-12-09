# Hoja de ruta

Las fechas no se comprometen: el orden sí. Una función pasa a «hecho» solo cuando está verificada, y lo que exige hardware real se mantiene como punto aparte hasta comprobarlo en un Chromebook.

## 0.2.x — Verificar la vía de ChromeOS sin Linux

- [x] Backend sobre la File System Access API con la misma superficie de comandos y las mismas garantías (42 comprobaciones automatizadas).
- [x] Aplicación instalable desde Chrome: manifiesto e iconos validados (192, 512 y *maskable* 512).
- [ ] Uso sin conexión: el service worker está escrito, pero su registro no se ha podido comprobar fuera del Chromebook.
- [ ] Instalar y usar en un Chromebook real: permisos, Google Drive, USB, papelera y uso sin conexión.
- [ ] Ejecutar el plan completo de [VALIDACION.md](VALIDACION.md) y registrar los resultados, incluidos los fallos.
- [ ] Medir rendimiento y tiempos con 10.000 entradas y publicar las cifras medidas.
- [ ] Corregir los defectos que aparezcan en el uso real.

## 0.1.x — Vía Linux (`.deb`), en segundo plano

- [ ] Instalar el `.deb` en Debian/Crostini desde la Terminal y confirmar el lanzador de ChromeOS.
- [ ] Fijar los *lockfiles* (`pnpm-lock.yaml`, `Cargo.lock`) y usar instalaciones reproducibles en CI.

## 0.3 — Trabajo con archivos a diario

- [ ] Árbol de carpetas expandible en el panel de navegación.
- [ ] Ventanas independientes y doble panel.
- [ ] Arrastrar y soltar dentro de la aplicación.
- [ ] Cola de operaciones con progreso, cancelación y resumen de fallos parciales.
- [ ] Previsualización y miniaturas acotadas en memoria.
- [ ] Integración con el portapapeles del sistema.
- [ ] Ver y restaurar la papelera.

## 0.4 — Archivos comprimidos, búsqueda y preferencias

- [ ] ZIP seguro: validar rutas de salida, enlaces, tamaño de expansión y conflictos antes de extraer.
- [ ] Búsqueda por extensión, tamaño y fecha; búsqueda por contenido como opción explícita.
- [ ] Favoritos y preferencias en SQLite, con migración no destructiva desde el almacenamiento local.

## 0.5 — Ubicaciones de red

- [ ] Primero, compatibilidad con los montajes de red que ya ofrece ChromeOS.
- [ ] Después, SMB y SFTP mediante proveedores auditados, con credenciales en un almacén seguro del sistema. Nunca contraseñas en texto plano.

## 1.0 — Madurez

- [ ] Accesibilidad revisada con lector de pantalla y navegación completa por teclado.
- [ ] Internacionalización (empezando por español e inglés).
- [ ] *Benchmarks* reales y matriz de compatibilidad por modelo y versión de ChromeOS.
- [ ] Distribución firmada y actualizaciones verificadas.

## Fuera de alcance

- Sustituir la aplicación Archivos de ChromeOS.
- Acceder a carpetas que el usuario no haya concedido, a lo que ChromeOS no comparta con Linux, ni a archivos protegidos de Android.
- Eliminación permanente de archivos desde la aplicación.
- Sobrescritura silenciosa de archivos existentes.
- Telemetría o cuentas de usuario.
