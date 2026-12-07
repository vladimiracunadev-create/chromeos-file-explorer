## Qué cambia

<!-- Resumen en una o dos frases. Si cierra una incidencia: Closes #N -->

## Por qué

## Cómo se probó

<!-- Sé concreto: qué ejecutaste y en qué equipo. No marques lo que no hayas hecho. -->

- [ ] `pnpm check` (tipos + pruebas + build)
- [ ] `cargo test --manifest-path src-tauri/Cargo.toml`
- [ ] Revisión visual en tema claro y oscuro
- [ ] Probado en un Chromebook con Linux (indica modelo y versión)

## Lista de comprobación

- [ ] Las rutas nuevas pasan por `checked()` o `mutable()` (si toqué Rust)
- [ ] Ninguna operación puede sobrescribir ni borrar de forma permanente
- [ ] La lógica pura nueva tiene pruebas en `tests/model.test.js`
- [ ] Documentación actualizada (`README.md` y `docs/`)
- [ ] No afirmo en la documentación nada que no haya ejecutado
