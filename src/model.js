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

/**
 * Rango de elementos que hay que dibujar en una lista virtualizada: solo las
 * filas visibles más un margen, sea cual sea el tamaño de la carpeta.
 */
export function visibleRange(count, columns, rowHeight, scrollTop, viewport, overscan = 4) {
  const rows = Math.ceil(count / columns);
  const first = Math.min(Math.max(0, Math.floor(scrollTop / rowHeight) - overscan), Math.max(0, rows - 1));
  const last = Math.min(rows, Math.ceil((scrollTop + viewport) / rowHeight) + overscan);
  return { start: first * columns, end: Math.min(count, last * columns), top: first * rowHeight, height: rows * rowHeight };
}

/** Separa «ir Descargas» en comando y argumento; devuelve null si no se reconoce. */
export function parseCommand(line) {
  const text = String(line).trim();
  const space = text.search(/\s/);
  const word = (space < 0 ? text : text.slice(0, space)).toLowerCase();
  const arg = space < 0 ? '' : text.slice(space).trim();
  const name = word.normalize('NFD').replace(/\p{M}/gu, '');
  const known = COMMANDS.find((c) => c.name === name);
  if (!known || (known.arg && !arg)) return null;
  return { name, arg };
}

export const COMMANDS = [
  { name: 'ir', arg: 'ruta o ubicación', help: 'abre una carpeta' },
  { name: 'buscar', arg: 'texto', help: 'busca aquí y en las subcarpetas' },
  { name: 'carpeta', arg: 'nombre', help: 'crea una carpeta aquí' },
  { name: 'archivo', arg: 'nombre', help: 'crea un archivo vacío aquí' },
  { name: 'pestana', help: 'abre una pestaña nueva' },
  { name: 'ventana', help: 'abre otra ventana', cap: 'windows' },
  { name: 'doble', help: 'activa o quita el doble panel' },
  { name: 'comparar', help: 'compara las carpetas de los dos paneles', cap: 'compare' },
  { name: 'papelera', help: 'abre la papelera para restaurar', cap: 'trashPanel' },
  { name: 'ocultos', help: 'muestra u oculta los archivos ocultos' },
  { name: 'preferencias', help: 'tema, densidad y perfil de recursos' },
  { name: 'ayuda', help: 'cómo se usa todo' },
];

/**
 * Plan de un renombrado por lotes: reemplaza `find` por `replace` en cada
 * nombre y marca lo que no se puede aplicar, antes de tocar ningún archivo.
 */
export function planRenames(names, existing, find, replace) {
  const taken = new Set(existing);
  const targets = new Map();
  const plan = names.map((from) => {
    const to = find ? from.split(find).join(replace) : from;
    targets.set(to, (targets.get(to) || 0) + 1);
    return { from, to, problem: '' };
  });
  for (const item of plan) {
    if (item.to === item.from) item.problem = 'sin cambios';
    else if (!item.to.trim() || item.to === '.' || item.to === '..' || item.to.includes('/')) item.problem = 'nombre inválido';
    else if (targets.get(item.to) > 1) item.problem = 'nombre repetido';
    else if (taken.has(item.to)) item.problem = 'ya existe';
  }
  return plan;
}

/** Cómo se muestra un archivo en la vista previa, según su extensión. */
export function previewKind(name) {
  const ext = String(name).toLowerCase().split('.').at(-1);
  if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext)) return 'image';
  if (['txt', 'md', 'json', 'xml', 'csv', 'log', 'yml', 'yaml', 'toml', 'ini', 'conf', 'js', 'ts', 'py', 'rs', 'sh', 'c', 'h', 'cpp', 'java', 'go', 'html', 'css', 'sql'].includes(ext)) return 'text';
  return null;
}

export function isArchive(name) {
  return /.\.(zip|tar|tar\.gz|tgz|gz)$/i.test(String(name));
}
