import { addLocation, call, caps, isDemo, jobId, progressChannel, removeLocation, target, usesGrantedFolders } from './api.js';
import { icon } from './icons.js';
import { basename, breadcrumbs, dirname, formatSize, isArchive, kindLabel, nextIndex, orderEntries, pathRange, statusSummary, visibleRange } from './model.js';
import { $, button, choose, confirmBox, dialogOpen, input, persist, prompt, restore, span, whenDate } from './ui.js';

export type Kind = 'folder' | 'file' | 'link' | 'other';
export type Entry = { name: string; path: string; kind: Kind; size: number; modified: number };
type Listing = { path: string; parent: string | null; entries: Entry[]; truncated: boolean };
type Place = { name: string; path: string };
type Found = { entries: Entry[]; scanned: number; limited: boolean; cancelled: boolean };
type Outcome = { done: number; skipped: number; errors: string[]; cancelled: boolean };
type View = 'details' | 'list' | 'icons';
type Tab = {
  history: string[];
  index: number;
  title: string;
  listing: Listing | null;
  query: string;
  found: Found | null;
  selected: Set<string>;
  // Cursor de teclado y ancla, separados de «lo seleccionado», como en Windows.
  cursor: string | null;
  anchor: string | null;
  scroll: number;
  sort: string;
  direction: number;
  view: View;
};
type Pane = {
  tabs: Tab[];
  active: number;
  root: HTMLElement;
  head: HTMLElement;
  files: HTMLElement;
  spacer: HTMLElement;
  rows: HTMLElement;
  empty: HTMLElement;
  /** Entradas ya ordenadas de la pestaña visible: se ordena una vez, no por fila. */
  shown: Entry[];
  columns: number;
  rowHeight: number;
  /** Turno de navegación: una respuesta que llega tarde se descarta. */
  turn: number;
  used: Tab[];
};

export type Prefs = { theme: 'light' | 'dark' | 'system'; density: 'comfortable' | 'compact'; profile: 'light' | 'balanced' | 'performance' };

/** Los perfiles cambian cuánto se retiene y cuánto se examina, nunca qué se puede hacer. */
const PROFILES = {
  light: { retainedTabs: 0, overscan: 2, maxResults: 500, maxScanned: 25_000, previewBytes: 4 << 20 },
  balanced: { retainedTabs: 2, overscan: 4, maxResults: 1_000, maxScanned: 50_000, previewBytes: 12 << 20 },
  performance: { retainedTabs: 6, overscan: 10, maxResults: 5_000, maxScanned: 250_000, previewBytes: 24 << 20 },
};

const startPath = (window as { __EXPLORER_START__?: string }).__EXPLORER_START__;

let prefs: Prefs = { theme: 'light', density: 'comfortable', profile: 'balanced' };
const profile = () => PROFILES[prefs.profile] ?? PROFILES.balanced;

const panes: Pane[] = [];
let focused = 0;
let places: Place[] = [];
let favorites: string[] = [];
let favoriteNames: Record<string, string> = {};
let recent: string[] = [];
let clipboard: { paths: string[]; cut: boolean } | null = null;
let hidden = restore('hidden', false);
let busy = false;
let searchJob: string | null = null;
const closedTabs: { path: string; title: string }[] = [];

const pane = () => panes[focused];
const tabOf = (p: Pane) => p.tabs[p.active];
const tab = () => tabOf(pane());
const entriesOf = (t: Tab) => t.found?.entries ?? t.listing?.entries ?? [];
const currentPath = () => tab()?.listing?.path ?? tab()?.history[tab().index] ?? '';
const selection = () => entriesOf(tab()).filter((e) => tab().selected.has(e.path));

function newTab(path = ''): Tab {
  return {
    history: path ? [path] : [], index: path ? 0 : -1, title: '', listing: null, query: '', found: null,
    selected: new Set(), cursor: null, anchor: null, scroll: 0,
    sort: restore('sort', { key: 'name' }).key, direction: restore('sort', { direction: 1 }).direction ?? 1,
    view: restore<View>('view', 'details'),
  };
}

function setStatus(text: string) {
  $('status').textContent = text;
}

function setNotice(text: string, iconName = 'info') {
  const el = $('notice');
  el.replaceChildren(icon(iconName), span(text));
  el.hidden = !text;
}

function report(error: unknown) {
  const message = typeof error === 'string' ? error : ((error as Error)?.message ?? String(error));
  setNotice(message);
  setStatus(message);
}

// ---------------------------------------------------- lista virtualizada

function geometry(p: Pane) {
  const view = tabOf(p).view;
  const width = p.files.clientWidth || 600;
  if (view === 'icons') return { columns: Math.max(1, Math.floor(width / 128)), rowHeight: 114 };
  const rowHeight = prefs.density === 'compact' ? 27 : 33;
  if (view === 'list') return { columns: Math.max(1, Math.floor(width / 238)), rowHeight };
  return { columns: 1, rowHeight };
}

function buildRow(p: Pane, entry: Entry) {
  const t = tabOf(p);
  const row = document.createElement('div');
  row.className = 'file row' + (t.selected.has(entry.path) ? ' selected' : '') + (t.cursor === entry.path ? ' cursor' : '');
  row.dataset.path = entry.path;
  row.dataset.kind = entry.kind;
  if (entry.kind === 'folder') row.dataset.drop = entry.path;
  row.draggable = !isDemo;
  row.setAttribute('role', 'option');
  row.setAttribute('aria-selected', String(t.selected.has(entry.path)));
  row.setAttribute('aria-label', entry.name);
  row.title = entry.path;
  const name = document.createElement('span');
  name.className = 'name';
  const glyph = document.createElement('span');
  glyph.className = 'glyph';
  glyph.append(icon(entry.kind === 'folder' ? 'folder' : entry.kind === 'link' ? 'link' : 'file', t.view === 'icons' ? 36 : 18));
  name.append(glyph, span(entry.name, 'label'));
  row.append(name);
  if (t.view === 'details') {
    row.append(
      span(whenDate(entry.modified), 'meta'),
      span(kindLabel(entry.kind), 'meta'),
      span(entry.kind === 'file' ? formatSize(entry.size) : '—', 'meta'),
    );
  }
  return row;
}

/** Dibuja solo las filas visibles: el coste no depende del tamaño de la carpeta. */
function paint(p: Pane) {
  const range = visibleRange(p.shown.length, p.columns, p.rowHeight, p.files.scrollTop, p.files.clientHeight, profile().overscan);
  p.spacer.style.height = `${range.height}px`;
  p.rows.style.transform = `translateY(${range.top}px)`;
  p.rows.style.gridTemplateColumns = `repeat(${p.columns}, minmax(0, 1fr))`;
  p.rows.style.gridAutoRows = `${p.rowHeight}px`;
  const fragment = document.createDocumentFragment();
  for (let i = range.start; i < range.end; i++) fragment.append(buildRow(p, p.shown[i]));
  p.rows.replaceChildren(fragment);
}

function renderFiles(p: Pane) {
  const t = tabOf(p);
  p.root.dataset.view = t.view;
  p.shown = orderEntries(entriesOf(t), t.sort, t.direction) as Entry[];
  Object.assign(p, geometry(p));
  for (const head of p.root.querySelectorAll<HTMLElement>('[data-sort]')) {
    if (head.dataset.sort === t.sort) head.dataset.dir = String(t.direction);
    else delete head.dataset.dir;
  }
  p.head.textContent = t.listing?.path ?? '';
  // Ancho que piden los nombres (aproximado, con tope) para el scroll horizontal.
  let longest = 0;
  for (const e of p.shown) if (e.name.length > longest) longest = e.name.length;
  const nameWidth = Math.min(2400, Math.max(160, Math.round(longest * 7.4) + 48));
  p.root.style.setProperty('--namew', `${nameWidth}px`);
  p.spacer.style.minWidth = t.view === 'details' ? `${nameWidth + (p.root.querySelector<HTMLElement>('.head')!.children.length - 1) * 120}px` : '';
  p.spacer.style.height = `${Math.ceil(p.shown.length / p.columns) * p.rowHeight}px`;
  p.files.scrollTop = t.scroll;
  paint(p);
  p.empty.hidden = p.shown.length > 0;
  if (usesGrantedFolders && !places.length) {
    const title = document.createElement('p');
    title.textContent = 'Todavía no has concedido ninguna carpeta.';
    const hint = document.createElement('p');
    hint.className = 'hint';
    hint.textContent = 'Elige «Mis archivos», «Descargas», una carpeta de Google Drive o una unidad USB. Puedes agregar varias y quitarlas cuando quieras.';
    p.empty.replaceChildren(title, hint, button('Agregar carpeta…', () => void grantFolder(), 'plus', 'primaryaction'));
  } else {
    p.empty.textContent = t.found ? 'La búsqueda no encontró coincidencias.' : 'Esta carpeta está vacía.';
  }
}

function createPane(t: Tab): Pane {
  const root = document.createElement('div');
  root.className = 'pane';
  root.innerHTML = `
    <div class="panehead"></div>
    <div class="row head" role="row">
      <button data-sort="name" role="columnheader">Nombre</button>
      <button data-sort="modified" role="columnheader">Fecha de modificación</button>
      <button data-sort="kind" role="columnheader">Tipo</button>
      <button data-sort="size" role="columnheader">Tamaño</button>
    </div>
    <div class="files" role="listbox" aria-multiselectable="true" tabindex="0" aria-label="Lista de archivos">
      <div class="spacer"><div class="rows"></div></div>
    </div>
    <div class="empty" hidden></div>`;
  const q = (s: string) => root.querySelector<HTMLElement>(s)!;
  const p: Pane = {
    tabs: [t], active: 0, root, head: q('.panehead'), files: q('.files'), spacer: q('.spacer'), rows: q('.rows'),
    empty: q('.empty'), shown: [], columns: 1, rowHeight: 33, turn: 0, used: [],
  };
  let frame = 0;
  p.files.addEventListener('scroll', () => {
    tabOf(p).scroll = p.files.scrollTop;
    p.root.querySelector<HTMLElement>('.head')!.scrollLeft = p.files.scrollLeft;
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      paint(p);
    });
  }, { passive: true });
  new ResizeObserver(() => {
    Object.assign(p, geometry(p));
    paint(p);
  }).observe(p.files);
  root.addEventListener('pointerdown', () => focusPane(panes.indexOf(p)), true);
  for (const head of root.querySelectorAll<HTMLButtonElement>('[data-sort]')) {
    head.onclick = () => {
      const key = head.dataset.sort!;
      setSort(key, tabOf(p).sort === key ? -tabOf(p).direction : 1);
    };
  }
  const entryAt = (event: Event) => {
    const path = (event.target as HTMLElement).closest<HTMLElement>('.file')?.dataset.path;
    return path === undefined ? undefined : p.shown.find((e) => e.path === path);
  };
  p.files.addEventListener('click', (event) => {
    const entry = entryAt(event);
    if (entry) clickEntry(entry, event);
  });
  p.files.addEventListener('dblclick', (event) => {
    const entry = entryAt(event);
    if (entry) void openEntry(entry);
  });
  p.files.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    const entry = entryAt(event);
    const current = tabOf(p);
    if (entry) {
      if (!current.selected.has(entry.path)) {
        current.selected = new Set([entry.path]);
        current.anchor = entry.path;
      }
      current.cursor = entry.path;
    } else current.selected.clear();
    syncSelection();
    openMenu(entry ? contextItems() : backgroundItems(), event.clientX, event.clientY);
  });
  p.files.addEventListener('dragstart', (event) => {
    const entry = entryAt(event);
    if (!entry || !event.dataTransfer) return;
    const current = tabOf(p);
    if (!current.selected.has(entry.path)) current.selected = new Set([entry.path]);
    dragged = [...current.selected];
    event.dataTransfer.effectAllowed = 'copyMove';
    event.dataTransfer.setData('text/plain', dragged.join('\n'));
  });
  return p;
}

// ------------------------------------------------------------------ dibujado

function tabLabel(t: Tab) {
  return t.title || basename(t.history[t.index] || 'Nueva pestaña');
}

function renderTabs() {
  const p = pane();
  $('tabs').replaceChildren(
    ...p.tabs.map((item, i) => {
      const wrap = document.createElement('div');
      wrap.className = 'tab' + (i === p.active ? ' active' : '');
      wrap.setAttribute('role', 'tab');
      wrap.setAttribute('aria-selected', String(i === p.active));
      wrap.draggable = true;
      if (item.history[item.index]) wrap.dataset.drop = item.history[item.index];
      wrap.ondragstart = (event) => {
        draggedTab = i;
        event.dataTransfer?.setData('text/plain', tabLabel(item));
      };
      wrap.ondragend = () => (draggedTab = -1);
      wrap.oncontextmenu = (event) => {
        event.preventDefault();
        openMenu([
          { label: 'Duplicar pestaña', icon: 'copy', run: () => addTab(item.history[item.index]) },
          { label: 'Cambiar nombre de la pestaña', icon: 'rename', run: () => void renameTab(item) },
          { label: 'Cerrar pestaña', icon: 'close', run: () => closeTab(i) },
          { label: 'Reabrir pestaña cerrada', icon: 'refresh', run: reopenTab },
        ], event.clientX, event.clientY);
      };
      const title = button(tabLabel(item), () => selectTab(i), 'folder', 'title');
      title.title = item.history[item.index] || '';
      title.ondblclick = () => void renameTab(item);
      const close = button('', () => closeTab(i), 'close', 'close');
      close.title = 'Cerrar pestaña (Ctrl+W)';
      close.setAttribute('aria-label', 'Cerrar pestaña');
      wrap.append(title, close);
      return wrap;
    }),
  );
}

function placeButton(name: string, path: string, iconName: string) {
  const b = button(name, () => void navigate(path), iconName);
  b.title = path;
  b.dataset.drop = path;
  if (path === currentPath()) b.classList.add('current');
  return b;
}

function renderSidebar() {
  const list = places.map((p) => {
    const b = placeButton(p.name, p.path, 'folder');
    if (usesGrantedFolders) {
      b.oncontextmenu = (event) => {
        event.preventDefault();
        void revokeFolder(p.path);
      };
    }
    return b;
  });
  if (usesGrantedFolders) {
    const add = button('Agregar carpeta…', () => void grantFolder(), 'plus', 'grant');
    add.title = 'Elegir una carpeta de ChromeOS a la que dar acceso';
    list.push(add as HTMLButtonElement);
  }
  $('places').replaceChildren(...list);
  $('favorites').replaceChildren(
    ...(favorites.length
      ? favorites.map((path, i) => {
          const b = placeButton(favoriteNames[path] || basename(path), path, 'star');
          b.oncontextmenu = (event) => {
            event.preventDefault();
            const move = (to: number) => {
              favorites.splice(i, 1);
              favorites.splice(to, 0, path);
              saveFavorites();
            };
            openMenu([
              { label: 'Cambiar nombre del favorito', icon: 'rename', run: () => void renameFavorite(path) },
              ...(i > 0 ? [{ label: 'Subir', icon: 'up', run: () => move(i - 1) }] : []),
              ...(i < favorites.length - 1 ? [{ label: 'Bajar', icon: 'sort', run: () => move(i + 1) }] : []),
              { label: 'Quitar de Favoritos', icon: 'close', run: () => {
                favorites = favorites.filter((f) => f !== path);
                saveFavorites();
              } },
            ], event.clientX, event.clientY);
          };
          return b;
        })
      : [span('Sin favoritos anclados.', 'empty')]),
  );
  $('recentGroup').hidden = !recent.length;
  $('recent').replaceChildren(
    ...recent.slice(0, 8).map((path) => {
      const b = button(basename(path), () => void openFile(path), 'file');
      b.title = path;
      return b;
    }),
  );
  renderTree();
}

// ------------------------------------------- árbol de carpetas (bajo demanda)

const expanded = new Map<string, Entry[]>();

function renderTree() {
  const nodes: HTMLElement[] = [];
  const here = currentPath();
  const walk = (path: string, name: string, depth: number) => {
    const line = document.createElement('div');
    line.className = 'node';
    line.style.paddingLeft = `${depth * 12}px`;
    const open = expanded.has(path);
    const chevron = button('', () => void toggleNode(path), 'chevronRight', 'chevron' + (open ? ' open' : ''));
    chevron.setAttribute('aria-label', `${open ? 'Contraer' : 'Expandir'} ${name}`);
    const b = placeButton(name, path, 'folder');
    b.setAttribute('role', 'treeitem');
    b.setAttribute('aria-expanded', String(open));
    b.oncontextmenu = (event) => {
      event.preventDefault();
      openMenu([
        { label: 'Abrir', icon: 'open', run: () => void navigate(path) },
        { label: 'Abrir en pestaña nueva', icon: 'plus', run: () => addTab(path) },
        ...(caps.windows ? [{ label: 'Abrir en ventana nueva', icon: 'open', run: () => void openWindow(path) }] : []),
      ], event.clientX, event.clientY);
    };
    b.onkeydown = (event) => {
      if ((event.key === 'ArrowRight' && !open) || (event.key === 'ArrowLeft' && open)) {
        event.preventDefault();
        event.stopPropagation();
        void toggleNode(path);
      }
    };
    line.append(chevron, b);
    nodes.push(line);
    for (const child of expanded.get(path) ?? []) walk(child.path, child.name, depth + 1);
  };
  const top = places.filter((p) => !places.some((o) => o !== p && p.path.startsWith(o.path + '/')));
  for (const p of top) walk(p.path, p.name, 0);
  $('tree').replaceChildren(...nodes);
  for (const b of $('tree').querySelectorAll<HTMLElement>('[data-drop]')) b.classList.toggle('current', b.dataset.drop === here);
}

async function toggleNode(path: string) {
  if (expanded.has(path)) {
    for (const key of [...expanded.keys()]) if (key === path || key.startsWith(path + '/')) expanded.delete(key);
  } else {
    try {
      const listing = await call<Listing>('list_dir', { path, hidden });
      expanded.set(path, (orderEntries(listing.entries.filter((e) => e.kind === 'folder')) as Entry[]).slice(0, 300));
    } catch (error) {
      return report(error);
    }
  }
  renderTree();
}

function renderAddress() {
  const path = currentPath();
  const crumbs = $('crumbs');
  crumbs.replaceChildren();
  const parts = breadcrumbs(path);
  parts.forEach((crumb, i) => {
    if (i > 0) {
      const arrow = span('', 'arrow');
      arrow.append(icon('chevronRight', 12));
      crumbs.append(arrow);
    }
    const b = button(crumb.name === '/' ? 'Sistema' : crumb.name, () => void navigate(crumb.path));
    b.title = crumb.path;
    if (i === parts.length - 1) b.setAttribute('aria-current', 'page');
    crumbs.append(b);
  });
  const fill = button('', () => editAddress(), undefined, 'fill');
  fill.title = 'Escribir la ruta (Ctrl+L)';
  fill.setAttribute('aria-label', 'Escribir la ruta');
  crumbs.append(fill);
  input('address').value = path;
}

function render() {
  if (!tab()) return;
  renderTabs();
  renderSidebar();
  renderAddress();
  for (const p of panes) renderFiles(p);
  const t = tab();
  input('search').value = t.query;
  $<HTMLButtonElement>('back').disabled = t.index <= 0;
  $<HTMLButtonElement>('forward').disabled = t.index >= t.history.length - 1;
  $<HTMLButtonElement>('up').disabled = !t.listing?.parent;
  for (const b of $('viewtoggle').querySelectorAll<HTMLElement>('button')) b.classList.toggle('on', b.dataset.view === t.view);

  if (t.found) {
    const n = t.found.entries.length;
    const extra = t.found.cancelled ? ' Búsqueda cancelada: resultados parciales.' : t.found.limited ? ' Se alcanzó el límite: acota la búsqueda para ver el resto.' : '';
    setNotice(`${n} ${n === 1 ? 'resultado' : 'resultados'} en ${t.listing?.path}.${extra}`, 'search');
  } else if (t.listing?.truncated) setNotice('Listado limitado a 10.000 elementos.');
  else if (isDemo) setNotice('Modo demostración en el navegador: los datos son simulados y no se modifica ningún archivo.');
  else if (usesGrantedFolders && !places.length) setNotice('Agrega una carpeta para empezar: se abrirá el selector de Archivos de ChromeOS y la aplicación solo verá lo que concedas.');
  else setNotice('');
  syncSelection();
}

function syncSelection() {
  const t = tab();
  let bytes = 0;
  if (t.selected.size) {
    for (const entry of entriesOf(t)) if (t.selected.has(entry.path) && entry.kind === 'file' && entry.size > 0) bytes += entry.size;
  }
  for (const p of panes) {
    const current = tabOf(p);
    for (const row of p.rows.querySelectorAll<HTMLElement>('.file')) {
      const on = current.selected.has(row.dataset.path || '');
      row.classList.toggle('selected', on);
      row.classList.toggle('cursor', current.cursor === row.dataset.path);
      row.setAttribute('aria-selected', String(on));
    }
  }
  const clip = clipboard ? `  ·  ${clipboard.paths.length} en el portapapeles (${clipboard.cut ? 'cortar' : 'copiar'})` : '';
  setStatus(statusSummary(entriesOf(t).length, t.selected.size, bytes) + clip);
  if (t.selected.size === 1 && !$('details').hidden) void showDetails([...t.selected][0]);
}

// ----------------------------------------------------------------- navegación

async function navigate(path: string, mode: 'new' | 'history' | 'refresh' = 'new', index?: number, p = pane()): Promise<boolean> {
  if (!path) return false;
  const turn = ++p.turn;
  const t = tabOf(p);
  if (mode !== 'refresh') cancelSearch();
  setStatus('Cargando…');
  try {
    const listing = await call<Listing>('list_dir', { path, hidden });
    if (turn !== p.turn || tabOf(p) !== t) return false;
    if (mode === 'new' && listing.path !== t.history[t.index]) {
      t.history = t.history.slice(0, t.index + 1);
      t.history.push(listing.path);
      t.index = t.history.length - 1;
      t.title = '';
    } else if (mode === 'history' && index !== undefined) t.index = index;
    const same = t.listing?.path === listing.path || mode === 'refresh';
    t.listing = listing;
    t.query = '';
    t.found = null;
    if (same || (mode === 'history' && t.selected.size)) {
      // Se conserva la selección que siga existiendo.
      const alive = new Set(listing.entries.map((e) => e.path));
      t.selected = new Set([...t.selected].filter((x) => alive.has(x)));
    } else {
      t.selected.clear();
      t.cursor = t.anchor = null;
      if (mode === 'new') t.scroll = 0;
    }
    if (innerWidth <= 860) toggleSidebar(false);
    showAddressAsCrumbs();
    saveSession();
    render();
    void updateMeters();
    return true;
  } catch (error) {
    // La ubicación anterior se conserva tal cual.
    if (turn === p.turn) report(error);
    return false;
  }
}

async function openFile(path: string) {
  try {
    await call('open_item', { path });
    recent = [path, ...recent.filter((r) => r !== path)].slice(0, 30);
    persist('recent', recent);
    renderSidebar();
  } catch (error) {
    report(error);
  }
}

async function openEntry(entry: Entry) {
  if (entry.kind === 'folder') return void navigate(entry.path);
  if (entry.kind !== 'file') return report('Este tipo de elemento no se abre directamente.');
  await openFile(entry.path);
}

function clickEntry(entry: Entry, event: MouseEvent) {
  const t = tab();
  if (event.shiftKey && t.anchor) {
    const rango = pathRange(pane().shown.map((e) => e.path), t.anchor, entry.path) as string[];
    if (rango.length) t.selected = new Set(rango);
  } else if (event.ctrlKey || event.metaKey) {
    if (t.selected.has(entry.path)) t.selected.delete(entry.path);
    else t.selected.add(entry.path);
    t.anchor = entry.path;
  } else {
    t.selected = new Set([entry.path]);
    t.anchor = entry.path;
  }
  t.cursor = entry.path;
  syncSelection();
}

/** Mueve el cursor de teclado; con Mayús extiende la selección desde el ancla. */
function moveCursor(to: 'first' | 'last' | number, extend: boolean) {
  const p = pane();
  const t = tab();
  if (!p.shown.length) return;
  const paths = p.shown.map((e) => e.path);
  const at = paths.indexOf(t.cursor ?? '');
  const index = nextIndex(paths.length, at, to) as number;
  const path = paths[index];
  t.cursor = path;
  if (extend) {
    if (!t.anchor || !paths.includes(t.anchor)) t.anchor = paths[at < 0 ? index : at];
    const rango = pathRange(paths, t.anchor, path) as string[];
    if (rango.length) t.selected = new Set(rango);
  } else {
    t.selected = new Set([path]);
    t.anchor = path;
  }
  const top = Math.floor(index / p.columns) * p.rowHeight;
  if (top < p.files.scrollTop) p.files.scrollTop = top;
  else if (top + p.rowHeight > p.files.scrollTop + p.files.clientHeight) p.files.scrollTop = top + p.rowHeight - p.files.clientHeight + 8;
  paint(p);
  syncSelection();
}

function menuAtCursor() {
  const row = [...pane().rows.querySelectorAll<HTMLElement>('.file')].find((r) => r.dataset.path === tab().cursor);
  const rect = (row ?? pane().files).getBoundingClientRect();
  openMenu(contextItems(), rect.left + 24, rect.top + Math.min(rect.height, 28));
}

function toggleSidebar(show?: boolean) {
  const narrow = innerWidth <= 860;
  const current = narrow ? document.body.classList.contains('sidebar-open') : !document.body.classList.contains('nosidebar');
  const on = show ?? !current;
  if (narrow) document.body.classList.toggle('sidebar-open', on);
  else {
    document.body.classList.toggle('nosidebar', !on);
    persist('sidebar', on);
  }
  $('sidebartoggle').setAttribute('aria-expanded', String(on));
}

// ------------------------------------------------------ pestañas y paneles

/** Las pestañas inactivas sueltan su listado; conservan ruta, historial, vista y selección. */
function trimTabs(p: Pane) {
  p.used = [tabOf(p), ...p.used.filter((t) => t !== tabOf(p) && p.tabs.includes(t))];
  p.used.slice(1 + profile().retainedTabs).forEach((t) => {
    t.listing = null;
    t.found = null;
  });
}

function selectTab(i: number) {
  const p = pane();
  p.active = i;
  p.turn++;
  trimTabs(p);
  saveSession();
  const t = tab();
  renderTabs();
  if (!t.listing && t.history[t.index]) return void navigate(t.history[t.index], 'history', t.index);
  render();
}

function closeTab(i: number) {
  const p = pane();
  if (p.tabs.length === 1) return;
  const [gone] = p.tabs.splice(i, 1);
  if (gone.history[gone.index]) closedTabs.push({ path: gone.history[gone.index], title: gone.title });
  closedTabs.splice(0, Math.max(0, closedTabs.length - 10));
  selectTab(Math.max(0, Math.min(p.active - (i <= p.active ? 1 : 0), p.tabs.length - 1)));
}

function addTab(path?: string, title = '') {
  const p = pane();
  const t = newTab();
  t.title = title;
  p.tabs.push(t);
  p.active = p.tabs.length - 1;
  trimTabs(p);
  const where = path || places[0]?.path;
  if (where) void navigate(where).then(() => {
    t.title = title;
    renderTabs();
  });
  else render();
}

function reopenTab() {
  const last = closedTabs.pop();
  if (last) addTab(last.path, last.title);
  else report('No hay pestañas cerradas para reabrir.');
}

async function renameTab(t: Tab) {
  const name = await prompt('Nombre de la pestaña', 'Solo cambia la etiqueta; la carpeta no se toca.', tabLabel(t));
  if (name === null) return;
  t.title = name.trim();
  renderTabs();
}

function focusPane(i: number) {
  if (i < 0 || i === focused) return;
  focused = i;
  panes.forEach((p, n) => p.root.classList.toggle('focused', n === i));
  render();
}

function toggleDual() {
  if (panes.length === 2) {
    const gone = panes.splice(1, 1)[0];
    gone.root.remove();
    focused = 0;
  } else {
    const p = createPane(newTab());
    panes.push(p);
    $('panes').append(p.root);
    focused = 1;
    const where = tabOf(panes[0]).listing?.path || places[0]?.path;
    if (where) void navigate(where, 'new', undefined, p);
  }
  $('panes').classList.toggle('dual', panes.length === 2);
  panes.forEach((p, n) => p.root.classList.toggle('focused', n === focused));
  render();
}

/** Guarda qué carpetas quedaron abiertas. Solo la ventana principal lo hace. */
function saveSession() {
  if (startPath) return;
  const p = panes[0];
  persist('session', { paths: p.tabs.map((t) => t.history[t.index] ?? '').filter(Boolean), active: p.active });
}

function saveFavorites() {
  persist('favorites', favorites);
  persist('favoriteNames', favoriteNames);
  renderSidebar();
}

async function renameFavorite(path: string) {
  const name = await prompt('Nombre del favorito', 'Solo cambia cómo se muestra aquí. La carpeta original no se modifica.', favoriteNames[path] || basename(path));
  if (name === null) return;
  if (name.trim()) favoriteNames[path] = name.trim();
  else delete favoriteNames[path];
  saveFavorites();
}

// ------------------------------------------------- transferencias y arrastre

let dragged: string[] = [];
let draggedTab = -1;

function jobCard(title: string, id: string) {
  const card = document.createElement('div');
  card.className = 'job';
  const head = document.createElement('strong');
  head.textContent = title;
  const info = span('En cola…', 'info');
  const bar = document.createElement('progress');
  const actions = document.createElement('div');
  actions.className = 'actions';
  actions.append(button('Cancelar', () => void call('cancel', { id })));
  card.append(head, info, bar, actions);
  $('jobs').append(card);
  return {
    update(text: string, value?: number) {
      info.textContent = text;
      if (value === undefined) bar.removeAttribute('value');
      else bar.value = value;
    },
    finish(text: string, retry?: () => void) {
      info.textContent = text;
      bar.remove();
      actions.replaceChildren(button('Cerrar', () => card.remove()));
      if (retry) actions.prepend(button('Reintentar', () => {
        card.remove();
        retry();
      }));
      else setTimeout(() => card.remove(), 6000);
    },
  };
}

async function refreshVisible() {
  for (const p of panes) {
    const t = tabOf(p);
    if (t.listing && !t.found) await navigate(t.listing.path, 'refresh', undefined, p);
  }
}

async function startTransfer(paths: string[], destination: string, cut: boolean, policy?: string) {
  if (!paths.length) return;
  let conflict = policy ?? 'fail';
  try {
    if (!policy) {
      const taken = await call<string[]>('conflicts', { paths, destination });
      if (taken.length) {
        const sample = taken.slice(0, 5).join(', ') + (taken.length > 5 ? '…' : '');
        const answer = await choose('Ya existen en el destino', `${taken.length} elemento(s): ${sample}\n\nNada se sobrescribe. ¿Qué hago con ellos?`, [
          ['rename', 'Conservar ambos'], ['skip', 'Omitir'], ['', 'Cancelar'],
        ]);
        if (!answer) return;
        conflict = answer;
      }
    }
  } catch (error) {
    return report(error);
  }
  const id = jobId();
  const started = Date.now();
  const card = jobCard(`${cut ? 'Mover' : 'Copiar'} a ${basename(destination)}`, id);
  const onProgress = progressChannel<{ item: number; items: number; name: string; bytes: number; total: number }>((e) => {
    const seconds = (Date.now() - started) / 1000;
    let text = `${e.item} de ${e.items} · ${e.name}`;
    if (e.bytes > 0 && e.total > 0) {
      text += ` · ${formatSize(e.bytes)} de ${formatSize(e.total)}`;
      if (seconds > 2) {
        const speed = e.bytes / seconds;
        text += ` · ${formatSize(Math.round(speed))}/s · ~${Math.max(1, Math.round((e.total - e.bytes) / speed))} s`;
      }
    }
    card.update(text, e.total > 0 ? Math.min(1, e.bytes / e.total) : undefined);
  });
  try {
    const out = await call<Outcome>('transfer', { id, paths, destination, cut, conflict, onProgress });
    const parts = [`${out.done} completado(s)`];
    if (out.skipped) parts.push(`${out.skipped} omitido(s)`);
    if (out.cancelled) parts.push('cancelado');
    if (out.errors.length) parts.push(`${out.errors.length} con error: ${out.errors.slice(0, 3).join(' · ')}`);
    card.finish(parts.join(' · '), out.errors.length ? () => void startTransfer(paths, destination, cut) : undefined);
    if (cut && clipboard?.cut && !out.errors.length && !out.cancelled) clipboard = null;
  } catch (error) {
    card.finish(String(error), () => void startTransfer(paths, destination, cut));
  }
  await refreshVisible();
}

function wireDrops() {
  const targetOf = (event: DragEvent) => {
    const el = event.target as HTMLElement;
    const drop = el.closest?.<HTMLElement>('[data-drop]');
    if (drop) return { el: drop, path: drop.dataset.drop! };
    const p = panes.find((x) => x.files.contains(el));
    const path = p && !tabOf(p).found ? tabOf(p).listing?.path : undefined;
    return p && path ? { el: p.files, path } : null;
  };
  let marked: HTMLElement | null = null;
  const mark = (el: HTMLElement | null) => {
    marked?.classList.remove('drop-move', 'drop-copy');
    marked = el;
  };
  document.addEventListener('dragover', (event) => {
    const t = targetOf(event);
    if (draggedTab >= 0) {
      if ((event.target as HTMLElement).closest('.tab')) event.preventDefault();
      return;
    }
    const ok = t && dragged.length && !dragged.some((s) => t.path === s || t.path.startsWith(s + '/') || dirname(s) === t.path);
    mark(ok ? t.el : null);
    if (!ok) return;
    event.preventDefault();
    event.dataTransfer!.dropEffect = event.ctrlKey ? 'copy' : 'move';
    t.el.classList.add(event.ctrlKey ? 'drop-copy' : 'drop-move');
    t.el.classList.remove(event.ctrlKey ? 'drop-move' : 'drop-copy');
  });
  document.addEventListener('drop', (event) => {
    event.preventDefault();
    mark(null);
    if (draggedTab >= 0) {
      const over = (event.target as HTMLElement).closest('.tab');
      const to = over ? [...$('tabs').children].indexOf(over) : -1;
      const p = pane();
      if (to >= 0 && to !== draggedTab) {
        const active = tab();
        p.tabs.splice(to, 0, ...p.tabs.splice(draggedTab, 1));
        p.active = p.tabs.indexOf(active);
        saveSession();
        renderTabs();
      }
      draggedTab = -1;
      return;
    }
    const t = targetOf(event);
    const paths = dragged;
    dragged = [];
    if (!t || !paths.length || paths.some((s) => t.path === s || t.path.startsWith(s + '/') || dirname(s) === t.path)) return;
    const cut = !event.ctrlKey;
    void confirmBox(cut ? 'Mover elementos' : 'Copiar elementos', `${paths.length} elemento(s)\nDesde: ${dirname(paths[0])}\nHacia: ${t.path}`).then((ok) => {
      if (ok) void startTransfer(paths, t.path, cut);
    });
  });
  document.addEventListener('dragend', () => {
    dragged = [];
    mark(null);
  });
}

// ------------------------------------------------------------------- acciones

async function grantFolder() {
  try {
    const place = await addLocation();
    places = await call<Place[]>('locations');
    await navigate(place.path);
    renderSidebar();
  } catch (error) {
    report(error);
  }
}

async function revokeFolder(path: string) {
  if (!(await confirmBox('Quitar la carpeta', `${path}\n\nSe quita del panel lateral y la aplicación deja de verla. No se borra ningún archivo.`))) return;
  await removeLocation(path);
  places = await call<Place[]>('locations');
  const inside = (p: string) => p === path || p.startsWith(path + '/');
  favorites = favorites.filter((p) => !inside(p));
  saveFavorites();
  for (const p of panes) {
    for (const t of p.tabs) {
      if (inside(t.history[t.index] ?? '')) Object.assign(t, { listing: null, found: null, history: [], index: -1 });
    }
  }
  if (!tab().listing && places.length) await navigate(places[0].path);
  render();
}

async function showDetails(path: string) {
  const extras = await import('./extras.js');
  $('details').hidden = false;
  $('detailstoggle').classList.add('on');
  await extras.showDetails($('detailbody'), path, profile().previewBytes).catch(report);
}

function cancelSearch() {
  if (searchJob) void call('cancel', { id: searchJob });
  searchJob = null;
}

async function runSearch(text: string) {
  const t = tab();
  if (!t.listing) return;
  const num = (id: string) => (input(id).value === '' ? null : Math.round(Number(input(id).value) * 1024 * 1024));
  const date = (id: string, end: string) => (input(id).value ? Math.floor(new Date(`${input(id).value}T${end}`).getTime() / 1000) : null);
  const filters = {
    text, ext: input('fExt').value.trim(), kind: $<HTMLSelectElement>('fKind').value,
    minSize: num('fMin'), maxSize: num('fMax'), after: date('fAfter', '00:00:00'), before: date('fBefore', '23:59:59'),
  };
  if (!Object.values(filters).some((v) => v !== null && v !== '')) return void navigate(currentPath(), 'refresh');
  cancelSearch();
  const id = jobId();
  searchJob = id;
  setStatus('Buscando… (Esc cancela)');
  const onProgress = progressChannel<number>((n) => {
    if (searchJob === id) setStatus(`Buscando… ${n.toLocaleString('es-CL')} elementos examinados (Esc cancela)`);
  });
  try {
    const found = await call<Found>('search', { id, path: t.listing.path, filters, hidden, maxResults: profile().maxResults, maxScanned: profile().maxScanned, onProgress });
    if (tab() !== t || (searchJob !== id && !found.cancelled)) return;
    t.found = found;
    t.query = text;
    t.selected.clear();
    t.scroll = 0;
    render();
  } catch (error) {
    report(error);
  } finally {
    if (searchJob === id) searchJob = null;
  }
}

async function openWindow(path: string) {
  try {
    await call('new_window', { path });
  } catch (error) {
    report(error);
  }
}

async function create(kind: 'folder' | 'file', preset?: string) {
  const path = currentPath();
  const name = preset ?? (kind === 'folder'
    ? await prompt('Nueva carpeta', `Se creará dentro de ${path}.`, 'Nueva carpeta')
    : await prompt('Nuevo documento de texto', `Se creará dentro de ${path}.`, 'Nuevo documento.txt'));
  if (name === null) return;
  try {
    await call(kind === 'folder' ? 'new_folder' : 'new_file', { path, name });
    await refreshVisible();
  } catch (error) {
    report(error);
  }
}

async function copyText(text: string, what: string) {
  try {
    await navigator.clipboard.writeText(text);
    setStatus(`${what} copiado al portapapeles.`);
  } catch {
    report('El sistema no permitió escribir en el portapapeles.');
  }
}

async function action(name: string) {
  if (busy || dialogOpen() || !tab()?.listing) return;
  const path = currentPath();
  const items = selection();
  const first = items[0];
  const paths = items.map((e) => e.path);
  const needSelection = ['cut', 'copy', 'trash', 'duplicate', 'compress', 'copypath', 'copyname', 'open', 'properties'];
  if (needSelection.includes(name) && !items.length) return report('Selecciona al menos un elemento.');

  switch (name) {
    case 'cut':
    case 'copy':
      clipboard = { paths, cut: name === 'cut' };
      return syncSelection();
    case 'favorite':
      if (!favorites.includes(path)) {
        favorites.push(path);
        saveFavorites();
      }
      return;
    case 'open': return openEntry(first);
    case 'properties': return showDetails(first.path);
    case 'copypath': return copyText(paths.join('\n'), 'Ruta');
    case 'copyname': return copyText(items.map((e) => e.name).join('\n'), 'Nombre');
    case 'new': return create('folder');
    case 'newfile': return create('file');
    case 'duplicate': return startTransfer(paths, path, false, 'rename');
    case 'paste': {
      if (!clipboard) return report('El portapapeles de la aplicación está vacío.');
      const { paths: from, cut } = clipboard;
      if (!(await confirmBox(`${cut ? 'Mover' : 'Copiar'} elementos`, `${from.length} elemento(s)\nDesde: ${dirname(from[0])}\nHacia: ${path}`))) return;
      return startTransfer(from, path, cut);
    }
    case 'topane': case 'movetopane': {
      const other = panes[1 - focused];
      const dest = other && tabOf(other).listing?.path;
      if (!dest) return report('Activa el doble panel (F3) para usar esta acción.');
      if (!items.length) return report('Selecciona al menos un elemento.');
      const cut = name === 'movetopane';
      if (!(await confirmBox(`${cut ? 'Mover' : 'Copiar'} al otro panel`, `${items.length} elemento(s)\nDesde: ${path}\nHacia: ${dest}`))) return;
      return startTransfer(paths, dest, cut);
    }
    case 'location': {
      const target = dirname(first?.path ?? '');
      if (!target) return;
      if (await navigate(target)) {
        tab().selected = new Set([first.path]);
        tab().cursor = first.path;
        syncSelection();
      }
      return;
    }
  }

  busy = true;
  try {
    switch (name) {
      case 'rename': {
        if (!items.length) throw 'Selecciona al menos un elemento.';
        if (items.length > 1) {
          const extras = await import('./extras.js');
          await extras.batchRename(items, (tab().listing?.entries ?? []).map((e) => e.name));
        } else {
          const next = await prompt('Cambiar nombre', first.path, first.name);
          if (next === null || next === first.name) return;
          await call('rename_item', { path: first.path, name: next });
        }
        break;
      }
      case 'trash': {
        if (!(await confirmBox('Enviar a la papelera', `${items.length} elemento(s). La aplicación no realiza eliminación permanente.`))) return;
        const failed: string[] = [];
        for (const entry of items) {
          await call('trash_item', { path: entry.path }).catch((e) => failed.push(`${entry.name}: ${e}`));
        }
        if (failed.length) {
          await refreshVisible();
          throw `${items.length - failed.length} enviado(s), ${failed.length} con error. ${failed.slice(0, 3).join(' · ')}`;
        }
        break;
      }
      case 'compress': {
        const zip = await prompt('Comprimir en ZIP', `${items.length} elemento(s). Se creará en ${path}.`, `${items.length === 1 ? first.name : basename(path)}.zip`);
        if (zip === null) return;
        const id = jobId();
        const card = jobCard(`Comprimir ${zip}`, id);
        card.update('Comprimiendo…');
        try {
          await call('archive_create', { id, paths, destination: path, name: zip });
          card.finish('Archivo creado');
        } catch (error) {
          card.finish(String(error));
        }
        break;
      }
    }
    await refreshVisible();
  } catch (error) {
    report(error);
  } finally {
    busy = false;
  }
}

async function extractSelected() {
  const entry = selection()[0];
  if (!entry) return;
  const id = jobId();
  const card = jobCard(`Extraer ${entry.name}`, id);
  card.update('Extrayendo…');
  try {
    const out = await call<string>('archive_extract', { id, path: entry.path, destination: currentPath() });
    card.finish(`Extraído en ${basename(out)}`);
  } catch (error) {
    card.finish(String(error));
  }
  await refreshVisible();
}

async function openPanel(which: 'trash' | 'archive' | 'compare' | 'prefs' | 'help' | 'cli') {
  if (dialogOpen()) return;
  const extras = await import('./extras.js');
  try {
    switch (which) {
      case 'trash':
        await extras.trashPanel();
        return void refreshVisible();
      case 'archive': return void (await extras.archivePanel(selection()[0]));
      case 'compare': {
        if (panes.length < 2) return report('Activa el doble panel (F3) y abre una carpeta en cada lado para compararlas.');
        return void (await extras.comparePanel(tabOf(panes[0]).listing?.path ?? '', tabOf(panes[1]).listing?.path ?? ''));
      }
      case 'prefs': {
        const next = await extras.preferences(prefs);
        if (next) applyPrefs(next);
        return;
      }
      case 'help': return void (await extras.help());
      case 'cli': {
        const command = await extras.commandLine();
        if (command) await runCommand(command.name, command.arg);
      }
    }
  } catch (error) {
    report(error);
  }
}

async function runCommand(name: string, arg: string) {
  switch (name) {
    case 'ir': {
      const place = places.find((p) => p.name.toLowerCase() === arg.toLowerCase());
      const path = place?.path ?? (arg.startsWith('/') ? arg : `${currentPath()}/${arg}`);
      return void (await navigate(path));
    }
    case 'buscar': return runSearch(arg);
    case 'carpeta': return create('folder', arg);
    case 'archivo': return create('file', arg);
    case 'pestana': return addTab();
    case 'ventana': return openWindow(currentPath());
    case 'doble': return toggleDual();
    case 'comparar': return openPanel('compare');
    case 'papelera': return openPanel('trash');
    case 'ocultos': return toggleHidden();
    case 'preferencias': return openPanel('prefs');
    case 'ayuda': return openPanel('help');
  }
}

// ---------------------------------------------------------------------- menús

type MenuItem = { label: string; icon?: string; run?: () => void; checked?: boolean } | 'divider';

function openMenu(items: MenuItem[], x: number, y: number) {
  const menu = $('menu');
  menu.replaceChildren();
  for (const item of items) {
    if (item === 'divider') {
      const line = document.createElement('div');
      line.className = 'divider';
      menu.append(line);
      continue;
    }
    const b = button(item.label, () => {
      menu.hidden = true;
      item.run?.();
    }, item.icon);
    b.setAttribute('role', 'menuitem');
    b.setAttribute('aria-label', item.label);
    if (item.checked !== undefined) {
      const mark = span('', 'mark');
      if (item.checked) mark.append(icon('check', 14));
      b.prepend(mark);
    }
    menu.append(b);
  }
  menu.hidden = false;
  menu.style.left = `${Math.max(6, Math.min(x, innerWidth - menu.offsetWidth - 6))}px`;
  menu.style.top = `${Math.max(6, Math.min(y, innerHeight - menu.offsetHeight - 6))}px`;

  const opciones = [...menu.querySelectorAll<HTMLButtonElement>('button')];
  menu.onkeydown = (event) => {
    const salto = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (salto === undefined && event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    event.stopPropagation();
    const at = opciones.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? opciones.length - 1 : (at + salto! + opciones.length) % opciones.length;
    opciones[next]?.focus();
  };
  opciones[0]?.focus();
}

const act = (label: string, iconName: string, name: string): MenuItem => ({ label, icon: iconName, run: () => void action(name) });

function contextItems(): MenuItem[] {
  const items = selection();
  const first = items[0];
  const one = items.length === 1 ? first : undefined;
  return [
    act('Abrir', 'open', 'open'),
    ...(one?.kind === 'folder' ? [{ label: 'Abrir en pestaña nueva', icon: 'plus', run: () => addTab(one.path) }] : []),
    ...(one?.kind === 'folder' && caps.windows ? [{ label: 'Abrir en ventana nueva', icon: 'open', run: () => void openWindow(one.path) }] : []),
    ...(tab().found && one ? [act('Abrir ubicación', 'folder', 'location')] : []),
    'divider',
    act('Cortar', 'cut', 'cut'),
    act('Copiar', 'copy', 'copy'),
    act('Pegar en esta carpeta', 'paste', 'paste'),
    act('Duplicar', 'copy', 'duplicate'),
    ...(panes.length === 2 ? [act('Copiar al otro panel', 'copy', 'topane'), act('Mover al otro panel', 'cut', 'movetopane')] : []),
    'divider',
    act(items.length > 1 ? 'Cambiar nombres en lote' : 'Cambiar nombre', 'rename', 'rename'),
    act('Copiar ruta', 'link', 'copypath'),
    act('Copiar nombre', 'file', 'copyname'),
    ...(caps.archives ? [act('Comprimir en ZIP', 'file', 'compress')] : []),
    ...(caps.archives && one?.kind === 'file' && isArchive(one.name)
      ? [{ label: 'Ver contenido', icon: 'list', run: () => void openPanel('archive') }, { label: 'Extraer aquí', icon: 'folder', run: () => void extractSelected() }]
      : []),
    act('Enviar a la papelera', 'trash', 'trash'),
    'divider',
    act('Propiedades', 'info', 'properties'),
  ];
}

const backgroundItems = (): MenuItem[] => [
  act('Nueva carpeta', 'folder', 'new'),
  act('Nuevo documento de texto', 'file', 'newfile'),
  'divider',
  act('Pegar', 'paste', 'paste'),
  act('Anclar a Favoritos', 'star', 'favorite'),
  'divider',
  { label: 'Actualizar', icon: 'refresh', run: () => void refreshVisible() },
];

const newItems = (): MenuItem[] => [
  act('Carpeta', 'folder', 'new'),
  act('Documento de texto', 'file', 'newfile'),
  'divider',
  { label: 'Nueva pestaña (Ctrl+T)', icon: 'plus', run: () => addTab() },
  ...(caps.windows ? [{ label: 'Nueva ventana (Ctrl+N)', icon: 'open', run: () => void openWindow(currentPath()) }] : []),
];

const sortItems = (): MenuItem[] => [
  ...([
    ['name', 'Nombre'],
    ['modified', 'Fecha de modificación'],
    ['kind', 'Tipo'],
    ['size', 'Tamaño'],
  ] as const).map(([key, label]) => ({
    label,
    checked: tab().sort === key,
    run: () => setSort(key, tab().direction),
  })),
  'divider' as const,
  { label: 'Ascendente', checked: tab().direction === 1, run: () => setSort(tab().sort, 1) },
  { label: 'Descendente', checked: tab().direction === -1, run: () => setSort(tab().sort, -1) },
];

const viewItems = (): MenuItem[] => [
  { label: 'Iconos (Ctrl+1)', icon: 'grid', checked: tab().view === 'icons', run: () => setView('icons') },
  { label: 'Lista (Ctrl+2)', icon: 'list', checked: tab().view === 'list', run: () => setView('list') },
  { label: 'Detalles (Ctrl+3)', icon: 'columns', checked: tab().view === 'details', run: () => setView('details') },
  'divider',
  { label: 'Elementos ocultos (Ctrl+H)', checked: hidden, run: toggleHidden },
  { label: 'Panel de detalles (Alt+Mayús+P)', checked: !$('details').hidden, run: toggleDetails },
  { label: 'Doble panel (F3)', checked: panes.length === 2, run: toggleDual },
  {
    label: 'Panel de navegación (Ctrl+B)',
    checked: innerWidth <= 860 ? document.body.classList.contains('sidebar-open') : !document.body.classList.contains('nosidebar'),
    run: () => toggleSidebar(),
  },
];

const moreItems = (): MenuItem[] => [
  { label: 'Línea de comandos (Ctrl+K)', icon: 'open', run: () => void openPanel('cli') },
  ...(caps.trashPanel ? [{ label: 'Papelera y restaurar', icon: 'trash', run: () => void openPanel('trash') }] : []),
  ...(caps.compare ? [{ label: 'Comparar los dos paneles', icon: 'columns', run: () => void openPanel('compare') }] : []),
  'divider',
  { label: 'Seleccionar todo (Ctrl+A)', icon: 'check', run: selectAll },
  { label: 'Invertir selección (Ctrl+Mayús+A)', icon: 'refresh', run: invertSelection },
  'divider',
  { label: 'Preferencias', icon: 'theme', run: () => void openPanel('prefs') },
  { label: 'Cómo se usa (F1)', icon: 'info', run: () => void openPanel('help') },
];

function selectAll() {
  tab().selected = new Set(entriesOf(tab()).map((e) => e.path));
  syncSelection();
}

function invertSelection() {
  const t = tab();
  t.selected = new Set(entriesOf(t).filter((e) => !t.selected.has(e.path)).map((e) => e.path));
  syncSelection();
}

function setSort(key: string, direction: number) {
  Object.assign(tab(), { sort: key, direction });
  persist('sort', { key, direction });
  render();
}

function setView(view: View) {
  tab().view = view;
  persist('view', view);
  render();
}

function toggleHidden() {
  hidden = !hidden;
  persist('hidden', hidden);
  expanded.clear();
  void refreshVisible();
}

function toggleDetails() {
  const panel = $('details');
  panel.hidden = !panel.hidden;
  $('detailstoggle').classList.toggle('on', !panel.hidden);
  if (!panel.hidden) void showDetails([...tab().selected][0] ?? currentPath());
  else $('detailbody').replaceChildren();
}

// ------------------------------------------------ preferencias y medidores

const darkQuery = matchMedia('(prefers-color-scheme: dark)');

function applyPrefs(next: Prefs) {
  prefs = next;
  persist('theme', next.theme);
  persist('density', next.density);
  persist('profile', next.profile);
  document.body.classList.toggle('dark', next.theme === 'dark' || (next.theme === 'system' && darkQuery.matches));
  document.body.classList.toggle('compact', next.density === 'compact');
  if (panes.length && tab()) {
    for (const p of panes) trimTabs(p);
    render();
  }
}

let meterTimer = 0;

async function updateMeters() {
  if (!caps.meters || document.visibilityState !== 'visible' || !currentPath()) return;
  try {
    const m = await call<{ mem_used: number; mem_total: number; disk_used: number; disk_total: number }>('meters', { path: currentPath() });
    const show = (id: string, used: number, total: number) => {
      const el = $(id);
      const ratio = total ? used / total : 0;
      const text = `${(used / 1024 ** 3).toFixed(1)} / ${(total / 1024 ** 3).toFixed(1)} GB`;
      const label = el.querySelector('span')!;
      // Sin cambios visibles no se toca el DOM: así no se provoca un repintado.
      if (label.textContent === text) return;
      label.textContent = text;
      el.querySelector<HTMLElement>('b')!.style.width = `${Math.round(ratio * 100)}%`;
      el.classList.toggle('high', ratio > 0.9);
    };
    show('memMeter', m.mem_used, m.mem_total);
    show('diskMeter', m.disk_used, m.disk_total);
    $('meters').hidden = false;
  } catch {
    $('meters').hidden = true;
  }
}

/** Los medidores solo se refrescan con la ventana a la vista. */
function scheduleMeters() {
  clearInterval(meterTimer);
  if (caps.meters && document.visibilityState === 'visible') meterTimer = window.setInterval(() => void (document.hasFocus() && updateMeters()), 30_000);
}

// --------------------------------------------------- barra de direcciones

function editAddress() {
  $('crumbs').hidden = true;
  $('addressForm').hidden = false;
  input('address').value = currentPath();
  input('address').focus();
  input('address').select();
}

function showAddressAsCrumbs() {
  $('addressForm').hidden = true;
  $('crumbs').hidden = false;
}

let completedFor = '';

async function completePath() {
  const value = input('address').value;
  const base = value.endsWith('/') ? value.replace(/\/+$/, '') : dirname(value);
  if (!base || base === completedFor || !value.startsWith('/')) return;
  completedFor = base;
  try {
    const listing = await call<Listing>('list_dir', { path: base, hidden });
    $('paths').replaceChildren(
      ...listing.entries.filter((e) => e.kind === 'folder').slice(0, 100).map((e) => {
        const option = document.createElement('option');
        option.value = e.path;
        return option;
      }),
    );
  } catch {
    $('paths').replaceChildren();
  }
}

// ------------------------------------------------------------------- arranque

function wire() {
  for (const [id, name, size] of [
    ['addtab', 'plus', 18], ['help', 'info', 18], ['theme', 'theme', 18], ['back', 'back', 18], ['forward', 'forward', 18], ['up', 'up', 18],
    ['refresh', 'refresh', 18], ['searchicon', 'search', 14], ['filterstoggle', 'sort', 14], ['closeDetails', 'close', 14], ['sidebartoggle', 'sidebar', 18],
  ] as const) $(id).append(icon(name, size));

  const commandIcons: Record<string, string> = { cut: 'cut', copy: 'copy', paste: 'paste', rename: 'rename', trash: 'trash', favorite: 'star' };
  for (const b of document.querySelectorAll<HTMLButtonElement>('#commandbar [data-action]')) {
    const iconName = commandIcons[b.dataset.action!];
    if (iconName) b.prepend(icon(iconName));
    b.onclick = () => void action(b.dataset.action!);
  }
  const menus: Record<string, () => MenuItem[]> = { new: newItems, sort: sortItems, view: viewItems, more: moreItems };
  const menuIcons: Record<string, string> = { new: 'plus', sort: 'sort', view: 'grid', more: 'list' };
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-menu]')) {
    b.prepend(icon(menuIcons[b.dataset.menu!]));
    b.onclick = () => {
      const rect = b.getBoundingClientRect();
      openMenu(menus[b.dataset.menu!](), rect.left, rect.bottom + 4);
    };
  }
  $('detailstoggle').prepend(icon('info'));

  for (const [view, iconName, label] of [
    ['icons', 'grid', 'iconos'],
    ['list', 'list', 'lista'],
    ['details', 'columns', 'detalles'],
  ] as const) {
    const b = button('', () => setView(view), iconName);
    b.dataset.view = view;
    b.title = `Vista de ${label}`;
    b.setAttribute('aria-label', `Vista de ${label}`);
    $('viewtoggle').append(b);
  }

  $('sidebartoggle').onclick = () => toggleSidebar();
  $('addtab').onclick = () => addTab();
  $('help').onclick = () => void openPanel('help');
  $('theme').onclick = () => applyPrefs({ ...prefs, theme: document.body.classList.contains('dark') ? 'light' : 'dark' });
  darkQuery.addEventListener('change', () => prefs.theme === 'system' && applyPrefs(prefs));
  $('back').onclick = () => {
    const i = tab().index - 1;
    if (i >= 0) void navigate(tab().history[i], 'history', i);
  };
  $('forward').onclick = () => {
    const i = tab().index + 1;
    if (i < tab().history.length) void navigate(tab().history[i], 'history', i);
  };
  $('up').onclick = () => {
    const parent = tab()?.listing?.parent;
    if (parent) void navigate(parent);
  };
  $('refresh').onclick = () => void refreshVisible();
  $('closeDetails').onclick = toggleDetails;
  $('detailstoggle').onclick = toggleDetails;
  $('filterstoggle').onclick = () => {
    const panel = $('filters');
    panel.hidden = !panel.hidden;
    $('filterstoggle').setAttribute('aria-expanded', String(!panel.hidden));
    if (panel.hidden) for (const f of panel.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input, select')) f.value = '';
  };

  $<HTMLFormElement>('addressForm').onsubmit = (event) => {
    event.preventDefault();
    const value = input('address').value.trim();
    showAddressAsCrumbs();
    if (value) void navigate(value);
  };
  input('address').onblur = () => showAddressAsCrumbs();
  input('address').oninput = () => void completePath();
  $<HTMLFormElement>('searchForm').onsubmit = (event) => {
    event.preventDefault();
    void runSearch(input('search').value.trim());
  };

  document.addEventListener('pointerdown', (event) => {
    if (!(event.target as HTMLElement).closest('#menu')) $('menu').hidden = true;
  });
  document.addEventListener('keydown', onKey);
  wireDrops();

  // El destino web completa tamaño y fecha después de entregar los nombres.
  addEventListener('explorer:listing-updated', (event) => {
    const detail = (event as CustomEvent<{ path: string }>).detail;
    for (const p of panes) if (!tabOf(p).found && detail?.path === tabOf(p).listing?.path) renderFiles(p);
    syncSelection();
  });

  // Al volver a la ventana después de un rato, el listado puede estar obsoleto.
  let away = 0;
  addEventListener('visibilitychange', () => {
    scheduleMeters();
    if (document.visibilityState !== 'visible') {
      away = Date.now();
      return;
    }
    void updateMeters();
    if (!away || Date.now() - away < 30_000) return;
    away = 0;
    if (!dialogOpen()) void refreshVisible();
  });
}

function onKey(event: KeyboardEvent) {
  if (dialogOpen()) return;
  const key = event.key.toLowerCase();
  const typing = event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement;
  const run = (f: () => unknown) => {
    event.preventDefault();
    void f();
  };

  if (event.key === 'Escape') {
    $('menu').hidden = true;
    showAddressAsCrumbs();
    if (searchJob) return void call('cancel', { id: searchJob });
    if (innerWidth <= 860) toggleSidebar(false);
    tab().selected.clear();
    return syncSelection();
  }
  if (event.key === 'F1') return run(() => openPanel('help'));
  if (event.key === 'F3') return run(toggleDual);
  if (event.key === 'F6' && panes.length === 2) return run(() => focusPane(1 - focused));
  if (event.ctrlKey && key === 'k') return run(() => openPanel('cli'));
  if (event.ctrlKey && key === 'b') return run(() => toggleSidebar());
  if ((event.ctrlKey && key === 'l') || event.key === 'F4') return run(editAddress);
  if (event.ctrlKey && key === 'f') return run(() => input('search').focus());
  if (event.altKey && event.key === 'ArrowLeft') return run(() => $('back').click());
  if (event.altKey && event.key === 'ArrowRight') return run(() => $('forward').click());
  if (event.altKey && event.key === 'ArrowUp') return run(() => $('up').click());
  if (event.altKey && event.shiftKey && key === 'p') return run(toggleDetails);
  if (event.ctrlKey && event.shiftKey && key === 'n') return run(() => action('new'));
  if (event.ctrlKey && key === 'n' && caps.windows) return run(() => openWindow(currentPath()));
  if (event.ctrlKey && key === 'h') return run(toggleHidden);
  if (event.ctrlKey && event.shiftKey && key === 't') return run(reopenTab);
  if (event.ctrlKey && key === 't') return run(() => addTab());
  if (event.ctrlKey && key === 'w') return run(() => closeTab(pane().active));
  if (event.ctrlKey && event.key === 'Tab') return run(() => selectTab((pane().active + (event.shiftKey ? -1 : 1) + pane().tabs.length) % pane().tabs.length));
  if (event.ctrlKey && ['1', '2', '3'].includes(event.key)) {
    return run(() => setView(({ '1': 'icons', '2': 'list', '3': 'details' } as Record<string, View>)[event.key]));
  }
  if (typing) return;

  if (event.ctrlKey && event.shiftKey && key === 'a') return run(invertSelection);
  if (event.ctrlKey && key === 'a') return run(selectAll);
  if (event.ctrlKey && ['c', 'x', 'v'].includes(key)) return run(() => action(({ c: 'copy', x: 'cut', v: 'paste' } as Record<string, string>)[key]));
  if (event.key === 'F2') return run(() => action('rename'));
  if (event.key === 'Delete') return run(() => action('trash'));
  if (event.key === 'F5' || (event.ctrlKey && key === 'r')) return run(refreshVisible);
  // En botones, Intro y Retroceso conservan su comportamiento normal.
  if (event.target instanceof HTMLButtonElement) return;
  if (event.key === 'Backspace') return run(() => $('up').click());
  if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
    event.preventDefault();
    if (tab().selected.size) menuAtCursor();
    return;
  }
  if (event.key === 'Enter') {
    const entry = pane().shown.find((e) => e.path === tab().cursor) ?? selection()[0];
    if (entry) run(() => openEntry(entry));
    return;
  }

  const p = pane();
  const page = Math.max(1, Math.floor(p.files.clientHeight / p.rowHeight) - 1) * p.columns;
  const pasos: Record<string, 'first' | 'last' | number> = {
    ArrowDown: p.columns, ArrowUp: -p.columns, Home: 'first', End: 'last', PageDown: page, PageUp: -page,
    ...(p.columns > 1 ? { ArrowRight: 1, ArrowLeft: -1 } : {}),
  };
  if (event.key in pasos) run(() => moveCursor(pasos[event.key], event.shiftKey));
}

function registerServiceWorker() {
  // Solo la aplicación web instalable necesita funcionar sin conexión.
  if (target !== 'web' || !('serviceWorker' in navigator)) return;
  addEventListener('load', () => {
    void navigator.serviceWorker.register('./sw.js').catch(() => {
      /* sin service worker la aplicación sigue funcionando con conexión */
    });
  });
}

async function start() {
  registerServiceWorker();
  favorites = restore<string[]>('favorites', []).filter((p) => typeof p === 'string');
  favoriteNames = restore('favoriteNames', {});
  recent = restore<string[]>('recent', []).filter((p) => typeof p === 'string');
  const params = isDemo ? new URLSearchParams(location.search) : new URLSearchParams();
  const theme = params.get('theme') ?? restore<string>('theme', 'light');
  applyPrefs({
    theme: theme === 'dark' || theme === 'system' ? theme : 'light',
    density: restore<Prefs['density']>('density', 'comfortable'),
    profile: restore<Prefs['profile']>('profile', 'balanced'),
  });
  const first = createPane(newTab());
  first.root.classList.add('focused');
  panes.push(first);
  $('panes').append(first.root);
  const view = params.get('view') as View | null;
  if (view) tab().view = view;
  wire();
  scheduleMeters();
  try {
    places = await call<Place[]>('locations');
    if (!places.length) {
      if (!usesGrantedFolders) throw 'No se detectaron ubicaciones accesibles. Comparte carpetas con Linux desde la aplicación Archivos de ChromeOS.';
      return render();
    }
    if (restore<boolean>('sidebar', true) === false) document.body.classList.add('nosidebar');

    // Se reabren las carpetas de la sesión anterior; solo se lista la pestaña activa.
    const sesion = restore<{ paths: string[]; active: number }>('session', { paths: [], active: 0 });
    const abiertas = isDemo || startPath
      ? []
      : (sesion.paths ?? []).filter((p) => typeof p === 'string' && places.some((place) => p === place.path || p.startsWith(place.path + '/')));
    let destino = startPath ?? params.get('path') ?? places[0].path;
    let abierto: boolean;
    if (abiertas.length) {
      first.tabs = abiertas.map((p) => newTab(p));
      first.active = Math.min(Math.max(0, Number(sesion.active) || 0), first.tabs.length - 1);
      destino = tab().history[0];
      abierto = await navigate(destino, 'history', 0);
    } else abierto = await navigate(destino);
    // Si la carpeta guardada desapareció, se vuelve a la primera ubicación.
    if (!abierto && destino !== places[0].path) await navigate(places[0].path);
    if (params.get('dual') === '1') toggleDual();
    if (params.get('details') === '1') {
      tab().selected = new Set(pane().shown.slice(0, 1).map((e) => e.path));
      syncSelection();
      toggleDetails();
    }
  } catch (error) {
    report(error);
  }
}

void start();
