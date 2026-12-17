# Rendimiento de la 0.3.0

Qué cambió para que la aplicación pese menos, qué se midió y qué **no** se afirma.

## Antes y después

| Medida | 0.2.0 | 0.3.0 |
| --- | --- | --- |
| Memoria con 100 archivos en la carpeta | 317 MB | 320 MB (sin cambio) |
| Memoria con 3.000 archivos en la carpeta | 414 MB | 309 MB (−25 %) |
| Memoria con 10.000 archivos en la carpeta | 745 MB | 335 MB (−55 %) |
| CPU con 100 y 3.000 archivos, ventana quieta | ≈ 0,3 % | ≈ 0,3 % |
| CPU con 10.000 archivos, ventana quieta | ≈ 24 % (9 a 39 % según el arranque) | ≈ 0,4 % |
| CPU acumulada al abrir con 10.000 archivos | ≈ 33 s | ≈ 11 s |
| Tamaño del binario | 12,0 MB | 8,3 MB |
| Tamaño del paquete `.deb` | ≈ 3,2 MB | ≈ 3,1 MB |
| Filas dibujadas en la lista | Todas las de la carpeta | Solo las visibles: unas 20 con 3.001 archivos |

## Método y entorno

- Fecha: 17 de diciembre de 2026.
- Equipo: un Chromebook con Linux (Crostini) sobre Debian 13, 2 núcleos visibles y 6,4 GB de RAM en Linux, WebKitGTK 2.52.6.
- Las dos versiones se midieron en el mismo equipo, con un `HOME` de prueba aislado.
- Memoria: suma de PSS de los tres procesos de la aplicación (la propia, `WebKitWebProcess` y `WebKitNetworkProcess`), leída de `/proc/<pid>/smaps_rollup` 60 s después de abrir, con la ventana quieta. Mediana de 2 arranques por celda. Archivos de prueba vacíos en una sola carpeta.
- CPU en reposo: tiempo de CPU de los tres procesos durante 20 s tras esos 60 s.
- Una primera medición a los 25 s dio cifras mucho mayores para la 0.2.0 con pocos archivos (511 MB): era memoria de arranque que todavía no se había liberado. Por eso se mide a los 60 s.
- **Objetivo no cumplido:** el prompt de desarrollo fijaba como objetivo inicial reducir un 20 % la memoria en reposo. Con pocos archivos no hay reducción (317 → 320 MB): esa base la pone WebKitGTK, no la aplicación. La mejora está en las carpetas grandes.

## Qué se hizo

| Cambio | Efecto buscado | Dónde está |
| --- | --- | --- |
| Lista virtualizada | El número de nodos en pantalla depende del alto de la ventana y no del número de archivos | `paint()` en `src/main.ts`, `visibleRange()` en `src/model.js` |
| Pestañas inactivas sin listado | Una pestaña en segundo plano conserva ruta e historial y suelta su lista de archivos (cuántas la retienen depende del perfil) | `trimTabs()` en `src/main.ts` |
| Carga diferida de paneles | Papelera, comprimidos, comparación, vista previa, preferencias y ayuda se cargan la primera vez que se usan | `src/extras.ts` |
| Árbol bajo demanda | Una carpeta del árbol solo se lee al expandirla | `toggleNode()` en `src/main.ts` |
| Tamaño de carpeta bajo demanda | No se recorre ninguna carpeta hasta pulsar **Calcular tamaño de la carpeta** | `folder_size` |
| Vista previa acotada | Texto: primeros 128 KB. Imágenes: hasta 4, 12 o 24 MB según el perfil | `src/extras.ts` |
| Medidores parados en segundo plano | RAM y disco solo se refrescan con la ventana a la vista, cada 30 s y solo si la ventana tiene el foco | `scheduleMeters()` |
| CLI sin WebKit | Los comandos de Terminal terminan antes de cargar la ventana | `src-tauri/src/cli.rs` |
| Compilación con LTO y sin símbolos | Binario más pequeño | `[profile.release]` en `src-tauri/Cargo.toml` |

## Perfiles de recursos

**Más → Preferencias → Perfil de recursos**. Los tres tienen las mismas funciones; cambian cuánto se retiene y cuánto se examina.

| | Ligero | Equilibrado (por defecto) | Rendimiento |
| --- | --- | --- | --- |
| Pestañas inactivas que conservan su listado, por panel | 0 | 2 | 6 |
| Resultados máximos de búsqueda | 500 | 1.000 | 5.000 |
| Entradas examinadas por búsqueda | 25.000 | 50.000 | 250.000 |
| Imagen máxima en la vista previa | 4 MB | 12 MB | 24 MB |

Los límites de búsqueda de la tabla son los de la versión nativa; la versión web busca siempre hasta 1.000 resultados o 50.000 entradas.

## Lo que no se afirma

- Nada sobre consumo de batería ni sobre CPU en otros equipos (la de reposo se midió solo aquí).
- Nada sobre otros Chromebook, otros procesadores (tampoco ARM) ni otras versiones de WebKitGTK.
- Nada sobre la memoria de la versión web, la PWA o el APK: corren dentro de Chrome o de Android.
- Los tiempos de apertura publicados con la versión web en desarrollos anteriores (ver [CHANGELOG.md](../CHANGELOG.md)) no se volvieron a medir para la 0.3.0.
