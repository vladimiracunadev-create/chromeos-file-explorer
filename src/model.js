// Lógica pura de presentación. Sin acceso al sistema de archivos ni a Tauri,
// para poder probarla con `node --test` (ver tests/model.test.js).

/** Último segmento de una ruta POSIX. Devuelve '/' para la raíz. */
export function basename(path) {
  return String(path).split('/').filter(Boolean).at(-1) || '/';
}

/** Carpeta contenedora de una ruta POSIX, o null si no hay padre. */
export function dirname(path) {
  const parts = String(path).split('/').filter(Boolean);
  if (parts.length === 0) return null;
  parts.pop();
  return '/' + parts.join('/');
}

/** Tamaño legible con unidades binarias. '—' cuando no aplica. */
export function formatSize(n) {
  if (!Number.isFinite(n) || n < 0) return '—';
  const u = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0;
  while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
  return `${i ? n.toFixed(1) : n} ${u[i]}`;
}

/** Etiqueta de tipo mostrada en la columna «Tipo». */
export function kindLabel(kind) {
  return { folder: 'Carpeta de archivos', file: 'Archivo', link: 'Enlace simbólico' }[kind] || 'Otro';
}

/**
 * Segmentos de la barra de direcciones, al estilo del Explorador de Windows 11:
 * cada segmento es navegable y acumula la ruta hasta ese punto.
 */
export function breadcrumbs(path) {
  const parts = String(path).split('/').filter(Boolean);
  const crumbs = [{ name: '/', path: '/' }];
  let acc = '';
  for (const part of parts) {
    acc += '/' + part;
    crumbs.push({ name: part, path: acc });
  }
  return crumbs;
}

/**
 * Orden del Explorador: carpetas primero, luego el criterio pedido,
 * con comparación natural en español y desempate estable por nombre.
 */
export function orderEntries(entries, key = 'name', direction = 1) {
  return [...entries].sort((a, b) => {
    if ((a.kind === 'folder') !== (b.kind === 'folder')) return a.kind === 'folder' ? -1 : 1;
    const x = key === 'kind' ? kindLabel(a.kind) : a[key];
    const y = key === 'kind' ? kindLabel(b.kind) : b[key];
    const d = typeof x === 'number'
      ? x - y
      : String(x).localeCompare(String(y), 'es', { numeric: true, sensitivity: 'base' });
    return direction * d || a.name.localeCompare(b.name, 'es');
  });
}

/**
 * Indice al que lleva un movimiento del cursor de teclado dentro de una lista.
 * `step` es un desplazamiento (flechas, Re Pag, Av Pag) o 'first' / 'last'
 * (Inicio y Fin). Nunca se sale de la lista.
 */
export function nextIndex(count, at, step) {
  if (count <= 0) return -1;
  if (step === 'first') return 0;
  if (step === 'last') return count - 1;
  if (at < 0) return 0;
  return Math.max(0, Math.min(count - 1, at + step));
}

/**
 * Rutas que quedan seleccionadas al extender con Mayus desde el ancla hasta el
 * destino, en cualquiera de los dos sentidos y con ambos extremos incluidos.
 * Si alguno ya no esta en la lista, no se cambia la seleccion.
 */
export function pathRange(paths, anchor, target) {
  const a = paths.indexOf(anchor);
  const b = paths.indexOf(target);
  if (a < 0 || b < 0) return [];
  return a <= b ? paths.slice(a, b + 1) : paths.slice(b, a + 1);
}

/** Resumen de la barra de estado: «N elementos · M seleccionados · T». */
export function statusSummary(total, selectedCount, selectedBytes) {
  const parts = [`${total} ${total === 1 ? 'elemento' : 'elementos'}`];
  if (selectedCount > 0) {
    parts.push(`${selectedCount} ${selectedCount === 1 ? 'seleccionado' : 'seleccionados'}`);
    if (selectedBytes > 0) parts.push(formatSize(selectedBytes));
  }
  return parts.join('  ·  ');
}
