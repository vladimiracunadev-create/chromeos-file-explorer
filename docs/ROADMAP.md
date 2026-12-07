# Hoja de ruta

Las fechas no se comprometen: el orden sí. Una función solo pasa a «hecho» cuando se ha ejecutado en un Chromebook real.

## 0.1.x — Verificar lo que ya existe

- [ ] Compilar e instalar el `.deb` en Debian/Crostini y confirmar el lanzador de ChromeOS.
- [ ] Ejecutar el plan completo de [VALIDACION.md](VALIDACION.md) y registrar los resultados, incluidos los fallos.
- [ ] Fijar los *lockfiles* (`pnpm-lock.yaml`, `Cargo.lock`) y usar instalaciones reproducibles en CI.
- [ ] Medir rendimiento, RAM y tiempos con 10.000 entradas y publicar las cifras medidas.
- [ ] Corregir los defectos que aparezcan en el uso real.

## 0.2 — Trabajo con archivos a diario

- [ ] Árbol de carpetas expandible en el panel de navegación.
- [ ] Ventanas independientes y doble panel.
- [ ] Arrastrar y soltar dentro de la aplicación.
- [ ] Cola de operaciones con progreso, cancelación y resumen de fallos parciales.
- [ ] Previsualización y miniaturas acotadas en memoria.
- [ ] Integración con el portapapeles de otras aplicaciones Linux.
- [ ] Ver y restaurar la papelera.

## 0.3 — Archivos comprimidos, búsqueda y preferencias

- [ ] ZIP seguro: validar rutas de salida, enlaces, tamaño de expansión y conflictos antes de extraer.
- [ ] Búsqueda por extensión, tamaño y fecha; búsqueda por contenido como opción explícita.
- [ ] Favoritos y preferencias en SQLite, con migración no destructiva desde el almacenamiento local.

## 0.4 — Ubicaciones de red

- [ ] Primero, compatibilidad con los montajes de red que ya ofrece ChromeOS.
- [ ] Después, SMB y SFTP mediante proveedores auditados, con credenciales en un almacén seguro del sistema. Nunca contraseñas en texto plano.

## 1.0 — Madurez

- [ ] Accesibilidad revisada con lector de pantalla y navegación completa por teclado.
- [ ] Internacionalización (empezando por español e inglés).
- [ ] *Benchmarks* reales y matriz de compatibilidad por modelo y versión de ChromeOS.
- [ ] Distribución firmada y actualizaciones verificadas.

## Fuera de alcance

- Sustituir la aplicación Archivos de ChromeOS.
- Acceder a áreas que ChromeOS no comparte con Linux, ni a archivos protegidos de Android.
- Eliminación permanente de archivos desde la aplicación.
- Sobrescritura silenciosa de archivos existentes.
- Telemetría o cuentas de usuario.
