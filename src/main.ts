import { addLocation, call, isDemo, removeLocation, target, usesGrantedFolders } from './api.js';
import { icon } from './icons.js';
import { basename, breadcrumbs, formatSize, kindLabel, orderEntries, statusSummary } from './model.js';

type Kind = 'folder' | 'file' | 'link' | 'other';
type Entry = { name: string; path: string; kind: Kind; size: number; modified: number };
type Listing = { path: string; parent: string | null; entries: Entry[]; truncated: boolean };
type Place = { name: string; path: string };
type Tab = { history: string[]; index: number; listing: Listing | null; query: string; results: Entry[] | null };
type View = 'details' | 'list' | 'icons';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const input = (id: string) => $<HTMLInputElement>(id);
const dialog = () => $<HTMLDialogElement>('dialog');

const MAX_ENTRIES = 10_000;
const SEARCH_LIMITS = 'máximo 1.000 coincidencias sobre 50.000 entradas examinadas';

function restore<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

function persist(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* almacenamiento no disponible: la preferencia solo dura la sesión */
  }
}

const state = {
  tabs: [] as Tab[],
  active: 0,
  places: [] as Place[],
  favorites: [] as string[],
  selected: new Set<string>(),
  clipboard: null as { paths: string[]; cut: boolean } | null,
  sort: 'name',
  direction: 1,
  view: 'details' as View,
  hidden: restore('hidden', false),
  busy: false,
};

const tab = () => state.tabs[state.active];
const entriesOf = () => tab()?.results ?? tab()?.listing?.entries ?? [];
const currentPath = () => tab()?.listing?.path ?? '';
const sorted = () => orderEntries(entriesOf(), state.sort, state.direction) as Entry[];

// ---------------------------------------------------------------- utilidades

function button(label: string, onClick: () => void, iconName?: string, className?: string) {
  const b = document.createElement('button');
  if (iconName) b.append(icon(iconName));
  if (label) {
    const text = document.createElement('span');
    text.className = 'label';
    text.textContent = label;
    b.append(text);
  }
  if (className) b.className = className;
  b.onclick = onClick;
  return b;
}

function span(value: string, className?: string) {
  const e = document.createElement('span');
  e.textContent = value;
  if (className) e.className = className;
  return e;
}

const whenDate = (seconds: number) =>
  seconds ? new Date(seconds * 1000).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' }) : '—';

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

// ------------------------------------------------------------------ dibujado

function renderTabs() {
  $('tabs').replaceChildren(
    ...state.tabs.map((item, i) => {
      const wrap = document.createElement('div');
      wrap.className = 'tab' + (i === state.active ? ' active' : '');
      wrap.setAttribute('role', 'tab');
      wrap.setAttribute('aria-selected', String(i === state.active));
      const title = button(basename(item.history[item.index] || 'Nueva pestaña'), () => selectTab(i), 'folder', 'title');
      title.title = item.history[item.index] || '';
      const close = button('', () => closeTab(i), 'close', 'close');
      close.title = 'Cerrar pestaña (Ctrl+W)';
      close.setAttribute('aria-label', 'Cerrar pestaña');
      wrap.append(title, close);
      return wrap;
    }),
  );
}

function renderSidebar() {
  const place = (name: string, path: string, iconName: string) => {
    const b = button(name, () => void navigate(path), iconName);
    b.title = path;
    if (path === currentPath()) b.classList.add('current');
    return b;
  };
  const places = state.places.map((p) => {
    const b = place(p.name, p.path, 'folder');
    if (usesGrantedFolders) {
      b.oncontextmenu = (event) => {
        event.preventDefault();
        void revokeFolder(p.path);
      };
    }
    return b;
  });
  if (usesGrantedFolders) {
    const add = button('Agregar carpeta…', () => void grantFolder(), 'plus');
    add.title = 'Elegir una carpeta de ChromeOS a la que dar acceso';
    add.classList.add('grant');
    places.push(add);
  }
  $('places').replaceChildren(...places);
  $('favorites').replaceChildren(
    ...(state.favorites.length
      ? state.favorites.map((p) => {
          const b = place(basename(p), p, 'star');
          b.oncontextmenu = (event) => {
            event.preventDefault();
            void unpin(p);
          };
          return b;
        })
      : [span('Sin favoritos anclados.', 'empty')]),
  );
  const folders = (orderEntries((tab()?.listing?.entries ?? []).filter((e) => e.kind === 'folder'), 'name', 1) as Entry[]).slice(0, 100);
  $('tree').replaceChildren(
    ...(folders.length
      ? folders.map((e) => place(e.name, e.path, 'folder'))
      : [span('Esta carpeta no contiene subcarpetas.', 'empty')]),
  );
}

function iconSpan(name: string, className: string) {
  const s = document.createElement('span');
  s.className = className;
  s.append(icon(name, 12));
  return s;
}

function renderAddress() {
  const path = currentPath();
  const crumbs = $('crumbs');
  crumbs.replaceChildren();
  const parts = breadcrumbs(path);
  parts.forEach((crumb, i) => {
    if (i > 0) crumbs.append(iconSpan('chevronRight', 'arrow'));
    const b = button(crumb.name === '/' ? 'Sistema' : crumb.name, () => void navigate(crumb.path));
    b.title = crumb.path;
    if (i === parts.length - 1) b.setAttribute('aria-current', 'page');
    crumbs.append(b);
  });
  const fill = document.createElement('button');
  fill.className = 'fill';
  fill.title = 'Escribir la ruta (Ctrl+L)';
  fill.setAttribute('aria-label', 'Escribir la ruta');
  fill.onclick = () => editAddress();
  crumbs.append(fill);
  input('address').value = path;
}

function renderColumns() {
  for (const head of $('columns').querySelectorAll<HTMLElement>('[data-sort]')) {
    if (head.dataset.sort === state.sort) head.dataset.dir = String(state.direction);
    else delete head.dataset.dir;
  }
}

function renderFiles() {
  const fragment = document.createDocumentFragment();
  for (const entry of sorted()) {
    const row = document.createElement('div');
    row.className = 'file row' + (state.selected.has(entry.path) ? ' selected' : '');
    row.dataset.path = entry.path;
    row.dataset.kind = entry.kind;
    row.tabIndex = -1;
    row.setAttribute('role', 'option');
    row.setAttribute('aria-selected', String(state.selected.has(entry.path)));
    row.setAttribute('aria-label', entry.name);
    row.title = entry.path;

    const name = document.createElement('span');
    name.className = 'name';
    const glyph = document.createElement('span');
    glyph.className = 'glyph';
    glyph.append(
      icon(entry.kind === 'folder' ? 'folder' : entry.kind === 'link' ? 'link' : 'file', state.view === 'icons' ? 36 : 18),
    );
    name.append(glyph, span(entry.name, 'label'));

    row.append(
      name,
      span(whenDate(entry.modified), 'meta'),
      span(kindLabel(entry.kind), 'meta'),
      span(entry.kind === 'file' ? formatSize(entry.size) : '—', 'meta'),
    );

    row.onclick = (event) => clickEntry(entry, event);
    row.ondblclick = () => void openEntry(entry);
    row.oncontextmenu = (event) => {
      event.preventDefault();
      if (state.busy) return;
      if (!state.selected.has(entry.path)) {
        state.selected = new Set([entry.path]);
        syncSelection();
      }
      openMenu(contextItems(), event.clientX, event.clientY);
    };
    fragment.append(row);
  }
  $('files').replaceChildren(fragment);
  const empty = $('empty');
  empty.hidden = fragment.childElementCount > 0 || entriesOf().length > 0;
  if (usesGrantedFolders && !state.places.length) {
    empty.replaceChildren();
    const title = document.createElement('p');
    title.textContent = 'Todavía no has concedido ninguna carpeta.';
    const hint = document.createElement('p');
    hint.className = 'hint';
    hint.textContent = 'Elige «Mis archivos», «Descargas», una carpeta de Google Drive o una unidad USB. Puedes agregar varias y quitarlas cuando quieras.';
    const action = button('Agregar carpeta…', () => void grantFolder(), 'plus');
    action.className = 'primaryaction';
    empty.append(title, hint, action);
    empty.hidden = false;
  } else {
    empty.textContent = tab()?.results ? 'La búsqueda no encontró coincidencias.' : 'Esta carpeta está vacía.';
  }
}

function render() {
  if (!tab()) return;
  renderTabs();
  renderSidebar();
  renderAddress();
  renderColumns();
  renderFiles();

  const listing = tab().listing;
  input('search').value = tab().query;
  ($('back') as HTMLButtonElement).disabled = tab().index <= 0;
  ($('forward') as HTMLButtonElement).disabled = tab().index >= tab().history.length - 1;
  ($('up') as HTMLButtonElement).disabled = !listing?.parent;

  if (tab().results) setNotice(`Resultados de «${tab().query}» en ${listing?.path} (${SEARCH_LIMITS}).`, 'search');
  else if (listing?.truncated) setNotice(`Listado limitado a ${MAX_ENTRIES.toLocaleString('es-CL')} elementos.`);
  else if (isDemo) setNotice('Modo demostración en el navegador: los datos son simulados y no se modifica ningún archivo.');
  else if (usesGrantedFolders && !state.places.length) {
    setNotice('Agrega una carpeta para empezar: se abrirá el selector de Archivos de ChromeOS y la aplicación solo verá lo que concedas.');
  }
  else setNotice('');

  syncSelection();
}

function syncSelection() {
  let bytes = 0;
  const byPath = new Map(entriesOf().map((e) => [e.path, e]));
  for (const path of state.selected) {
    const entry = byPath.get(path);
    if (entry?.kind === 'file') bytes += entry.size;
  }
  for (const row of $('files').querySelectorAll<HTMLElement>('.file')) {
    const on = state.selected.has(row.dataset.path || '');
    row.classList.toggle('selected', on);
    row.setAttribute('aria-selected', String(on));
  }
  const clip = state.clipboard
    ? `  ·  ${state.clipboard.paths.length} en el portapapeles (${state.clipboard.cut ? 'cortar' : 'copiar'})`
    : '';
  setStatus(statusSummary(entriesOf().length, state.selected.size, bytes) + clip);
  if (state.selected.size === 1 && !$('details').hidden) void showDetails([...state.selected][0]);
}

// ----------------------------------------------------------------- navegación

async function navigate(path: string, mode: 'new' | 'history' | 'refresh' = 'new', index?: number) {
  if (state.busy || !path) return;
  state.busy = true;
  setStatus('Cargando…');
  try {
    const listing = await call<Listing>('list_dir', { path, hidden: state.hidden });
    const current = tab();
    if (mode === 'new' && listing.path !== current.history[current.index]) {
      current.history = current.history.slice(0, current.index + 1);
      current.history.push(listing.path);
      current.index = current.history.length - 1;
    } else if (mode === 'history' && index !== undefined) {
      current.index = index;
    }
    current.listing = listing;
    current.query = '';
    current.results = null;
    state.selected.clear();
    showAddressAsCrumbs();
    render();
  } catch (error) {
    report(error);
  } finally {
    state.busy = false;
  }
}

async function openEntry(entry: Entry) {
  if (state.busy) return;
  if (entry.kind === 'folder') return navigate(entry.path);
  if (entry.kind !== 'file') return report('Este tipo de elemento no se abre directamente.');
  try {
    await call('open_item', { path: entry.path });
  } catch (error) {
    report(error);
  }
}

function clickEntry(entry: Entry, event: MouseEvent) {
  if (state.busy) return;
  const list = sorted();
  if (event.shiftKey && state.selected.size) {
    const anchor = list.findIndex((e) => state.selected.has(e.path));
    const target = list.findIndex((e) => e.path === entry.path);
    const [from, to] = anchor < target ? [anchor, target] : [target, anchor];
    state.selected = new Set(list.slice(from, to + 1).map((e) => e.path));
  } else if (event.ctrlKey || event.metaKey) {
    if (state.selected.has(entry.path)) state.selected.delete(entry.path);
    else state.selected.add(entry.path);
  } else {
    state.selected = new Set([entry.path]);
  }
  syncSelection();
}

function selectTab(i: number) {
  if (state.busy) return;
  state.active = i;
  state.selected.clear();
  render();
}

function closeTab(i: number) {
  if (state.busy || state.tabs.length === 1) return;
  state.tabs.splice(i, 1);
  state.active = Math.max(0, Math.min(state.active - (i <= state.active ? 1 : 0), state.tabs.length - 1));
  state.selected.clear();
  render();
}

function addTab() {
  if (state.busy) return;
  if (!state.places.length) {
    state.tabs.push({ history: [], index: -1, listing: null, query: '', results: null });
    state.active = state.tabs.length - 1;
    render();
    return;
  }
  state.tabs.push({ history: [], index: -1, listing: null, query: '', results: null });
  state.active = state.tabs.length - 1;
  void navigate(state.places[0].path);
}

// --------------------------------------------------------------- diálogo modal

function ask(title: string, description: string, initial?: string): Promise<string | null> {
  const d = dialog();
  $('dialogTitle').textContent = title;
  $('dialogText').textContent = description;
  const field = input('dialogInput');
  field.hidden = initial === undefined;
  field.value = initial ?? '';
  return new Promise((resolve) => {
    d.returnValue = 'cancel';
    d.addEventListener('close', () => resolve(d.returnValue === 'ok' ? field.value : null), { once: true });
    d.showModal();
    if (!field.hidden) {
      field.focus();
      field.select();
    }
  });
}

// ------------------------------------------------------------------- acciones

async function grantFolder() {
  if (state.busy) return;
  try {
    const place = await addLocation();
    state.places = await call<Place[]>('locations');
    await navigate(place.path);
    renderSidebar();
  } catch (error) {
    report(error);
  }
}

async function revokeFolder(path: string) {
  if (state.busy) return;
  if ((await ask('Quitar la carpeta', `${path}

Se quita del panel lateral y la aplicación deja de verla. No se borra ningún archivo.`)) === null) return;
  await removeLocation(path);
  state.places = await call<Place[]>('locations');
  state.favorites = state.favorites.filter((p) => !p.startsWith(path));
  persist('favorites', state.favorites);
  if (currentPath().startsWith(path)) {
    tab().listing = null;
    tab().history = [];
    tab().index = -1;
    if (state.places.length) await navigate(state.places[0].path);
  }
  render();
}

async function unpin(path: string) {
  if ((await ask('Quitar de Favoritos', path)) === null) return;
  state.favorites = state.favorites.filter((p) => p !== path);
  persist('favorites', state.favorites);
  renderSidebar();
}

async function showDetails(path: string) {
  try {
    const entry = await call<Entry>('properties', { path });
    const preview = document.createElement('div');
    preview.className = 'preview';
    preview.append(icon(entry.kind === 'folder' ? 'folder' : 'file', 52));
    const dl = document.createElement('dl');
    const rows: [string, string][] = [
      ['Nombre', entry.name],
      ['Tipo', kindLabel(entry.kind)],
      ['Ruta', entry.path],
      ['Tamaño', entry.kind === 'file' ? formatSize(entry.size) : '—'],
      ['Modificado', whenDate(entry.modified)],
    ];
    for (const [key, value] of rows) {
      const dt = document.createElement('dt');
      dt.textContent = key;
      const dd = document.createElement('dd');
      dd.textContent = value;
      dl.append(dt, dd);
    }
    $('detailbody').replaceChildren(preview, dl);
    $('details').hidden = false;
    $('detailstoggle').classList.add('on');
  } catch (error) {
    report(error);
  }
}

async function action(name: string) {
  if (state.busy || dialog().open || !tab()?.listing) return;
  const path = currentPath();
  const selection = entriesOf().filter((e) => state.selected.has(e.path));
  const first = selection[0];

  if (name === 'cut' || name === 'copy') {
    if (!selection.length) return report('Selecciona al menos un elemento.');
    state.clipboard = { paths: selection.map((e) => e.path), cut: name === 'cut' };
    return syncSelection();
  }
  if (name === 'favorite') {
    if (!state.favorites.includes(path)) {
      state.favorites.push(path);
      persist('favorites', state.favorites);
      renderSidebar();
    }
    return;
  }
  if (name === 'open') return first ? openEntry(first) : undefined;
  if (name === 'properties') return first ? showDetails(first.path) : report('Selecciona un elemento.');

  state.busy = true;
  let refresh = false;
  try {
    switch (name) {
      case 'new': {
        const folder = await ask('Nueva carpeta', `Se creará dentro de ${path}.`, 'Nueva carpeta');
        if (folder !== null) {
          await call('new_folder', { path, name: folder });
          refresh = true;
        }
        break;
      }
      case 'newfile': {
        const file = await ask('Nuevo documento de texto', `Se creará dentro de ${path}.`, 'Nuevo documento.txt');
        if (file !== null) {
          await call('new_file', { path, name: file });
          refresh = true;
        }
        break;
      }
      case 'rename': {
        if (selection.length !== 1) throw 'Selecciona un solo elemento para cambiar el nombre.';
        const next = await ask('Cambiar nombre', first.path, first.name);
        if (next !== null && next !== first.name) {
          await call('rename_item', { path: first.path, name: next });
          refresh = true;
        }
        break;
      }
      case 'paste': {
        if (!state.clipboard) throw 'El portapapeles de la aplicación está vacío.';
        const verb = state.clipboard.cut ? 'Mover' : 'Copiar';
        const confirmed = await ask(
          `${verb} elementos`,
          `${state.clipboard.paths.length} elemento(s) hacia ${path}. No se sobrescribirá ningún archivo existente.`,
        );
        if (confirmed !== null) {
          refresh = true;
          await call('transfer', { paths: state.clipboard.paths, destination: path, cut: state.clipboard.cut });
          if (state.clipboard.cut) state.clipboard = null;
        }
        break;
      }
      case 'trash': {
        if (!selection.length) throw 'Selecciona al menos un elemento.';
        const confirmed = await ask(
          'Enviar a la papelera',
          `${selection.length} elemento(s). La aplicación no realiza eliminación permanente.`,
        );
        if (confirmed !== null) {
          refresh = true;
          for (const entry of selection) await call('trash_item', { path: entry.path });
        }
        break;
      }
    }
  } catch (error) {
    refresh = false;
    report(error);
    if (name === 'paste' || name === 'trash') {
      setStatus(`Operación posiblemente parcial: ${String(error)}. Actualiza y revisa el destino.`);
    }
  } finally {
    state.busy = false;
    if (refresh) await navigate(path, 'refresh');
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
    const b = button(
      item.label,
      () => {
        menu.hidden = true;
        item.run?.();
      },
      item.icon,
    );
    b.setAttribute('role', 'menuitem');
    b.setAttribute('aria-label', item.label);
    if (item.checked !== undefined) {
      const mark = document.createElement('span');
      mark.className = 'mark';
      if (item.checked) mark.append(icon('check', 14));
      b.prepend(mark);
    }
    menu.append(b);
  }
  menu.hidden = false;
  menu.style.left = `${Math.max(6, Math.min(x, innerWidth - menu.offsetWidth - 6))}px`;
  menu.style.top = `${Math.max(6, Math.min(y, innerHeight - menu.offsetHeight - 6))}px`;
  menu.querySelector<HTMLElement>('button')?.focus();
}

const contextItems = (): MenuItem[] => [
  { label: 'Abrir', icon: 'open', run: () => void action('open') },
  'divider',
  { label: 'Cortar', icon: 'cut', run: () => void action('cut') },
  { label: 'Copiar', icon: 'copy', run: () => void action('copy') },
  { label: 'Pegar en esta carpeta', icon: 'paste', run: () => void action('paste') },
  'divider',
  { label: 'Cambiar nombre', icon: 'rename', run: () => void action('rename') },
  { label: 'Enviar a la papelera', icon: 'trash', run: () => void action('trash') },
  'divider',
  { label: 'Propiedades', icon: 'info', run: () => void action('properties') },
];

const newItems = (): MenuItem[] => [
  { label: 'Carpeta', icon: 'folder', run: () => void action('new') },
  { label: 'Documento de texto', icon: 'file', run: () => void action('newfile') },
  'divider',
  { label: 'Nueva pestaña', icon: 'plus', run: addTab },
];

const sortItems = (): MenuItem[] => [
  ...([
    ['name', 'Nombre'],
    ['modified', 'Fecha de modificación'],
    ['kind', 'Tipo'],
    ['size', 'Tamaño'],
  ] as const).map(([key, label]) => ({
    label,
    checked: state.sort === key,
    run: () => setSort(key, state.sort === key ? state.direction : 1),
  })),
  'divider' as const,
  { label: 'Ascendente', checked: state.direction === 1, run: () => setSort(state.sort, 1) },
  { label: 'Descendente', checked: state.direction === -1, run: () => setSort(state.sort, -1) },
];

const viewItems = (): MenuItem[] => [
  { label: 'Iconos (Ctrl+1)', icon: 'grid', checked: state.view === 'icons', run: () => setView('icons') },
  { label: 'Lista (Ctrl+2)', icon: 'list', checked: state.view === 'list', run: () => setView('list') },
  { label: 'Detalles (Ctrl+3)', icon: 'columns', checked: state.view === 'details', run: () => setView('details') },
  'divider',
  { label: 'Elementos ocultos (Ctrl+H)', checked: state.hidden, run: toggleHidden },
  { label: 'Panel de detalles (Alt+Mayús+P)', checked: !$('details').hidden, run: toggleDetails },
];

function setSort(key: string, direction: number) {
  state.sort = key;
  state.direction = direction;
  persist('sort', { key, direction });
  render();
}

function setView(view: View) {
  state.view = view;
  persist('view', view);
  document.body.classList.remove('view-details', 'view-list', 'view-icons');
  document.body.classList.add(`view-${view}`);
  for (const b of $('viewtoggle').querySelectorAll<HTMLElement>('button')) {
    b.classList.toggle('on', b.dataset.view === view);
  }
  if (tab()) {
    renderFiles();
    syncSelection();
  }
}

function toggleHidden() {
  state.hidden = !state.hidden;
  persist('hidden', state.hidden);
  void navigate(currentPath(), 'refresh');
}

function toggleDetails() {
  const panel = $('details');
  panel.hidden = !panel.hidden;
  $('detailstoggle').classList.toggle('on', !panel.hidden);
  if (!panel.hidden) void showDetails([...state.selected][0] ?? currentPath());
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

// ------------------------------------------------------------------- arranque

function wire() {
  $('addtab').append(icon('plus'));
  $('theme').append(icon('theme'));
  $('back').append(icon('back'));
  $('forward').append(icon('forward'));
  $('up').append(icon('up'));
  $('refresh').append(icon('refresh'));
  $('searchicon').append(icon('search', 14));
  $('closeDetails').append(icon('close', 14));

  const commandIcons: Record<string, string> = {
    cut: 'cut',
    copy: 'copy',
    paste: 'paste',
    rename: 'rename',
    trash: 'trash',
    favorite: 'star',
  };
  for (const b of document.querySelectorAll<HTMLButtonElement>('#commandbar [data-action]')) {
    const iconName = commandIcons[b.dataset.action!];
    if (iconName) b.prepend(icon(iconName));
    b.onclick = () => void action(b.dataset.action!);
  }
  $('commandbar').querySelector<HTMLElement>('[data-menu="new"]')?.prepend(icon('plus'));
  $('commandbar').querySelector<HTMLElement>('[data-menu="sort"]')?.prepend(icon('sort'));
  $('commandbar').querySelector<HTMLElement>('[data-menu="view"]')?.prepend(icon('grid'));
  $('detailstoggle').prepend(icon('info'));

  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-menu]')) {
    b.onclick = () => {
      const rect = b.getBoundingClientRect();
      const items = b.dataset.menu === 'new' ? newItems() : b.dataset.menu === 'sort' ? sortItems() : viewItems();
      openMenu(items, rect.left, rect.bottom + 4);
    };
  }

  const toggle = $('viewtoggle');
  for (const [view, iconName, label] of [
    ['icons', 'grid', 'iconos'],
    ['list', 'list', 'lista'],
    ['details', 'columns', 'detalles'],
  ] as const) {
    const b = button('', () => setView(view), iconName);
    b.dataset.view = view;
    b.title = `Vista de ${label}`;
    b.setAttribute('aria-label', `Vista de ${label}`);
    toggle.append(b);
  }

  $('addtab').onclick = addTab;
  $('theme').onclick = () => {
    const dark = !document.body.classList.contains('dark');
    document.body.classList.toggle('dark', dark);
    persist('theme', dark ? 'dark' : 'light');
  };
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
  $('refresh').onclick = () => void navigate(currentPath(), 'refresh');
  $('closeDetails').onclick = () => {
    $('details').hidden = true;
    $('detailstoggle').classList.remove('on');
  };
  $('detailstoggle').onclick = toggleDetails;

  ($('addressForm') as HTMLFormElement).onsubmit = (event) => {
    event.preventDefault();
    const value = input('address').value.trim();
    showAddressAsCrumbs();
    if (value) void navigate(value);
  };
  input('address').onblur = () => showAddressAsCrumbs();

  ($('searchForm') as HTMLFormElement).onsubmit = async (event) => {
    event.preventDefault();
    if (state.busy || !tab()?.listing) return;
    const query = input('search').value.trim();
    if (!query) return navigate(currentPath(), 'refresh');
    state.busy = true;
    setStatus('Buscando…');
    try {
      tab().results = await call<Entry[]>('search', { path: currentPath(), query, hidden: state.hidden });
      tab().query = query;
      state.selected.clear();
      render();
    } catch (error) {
      report(error);
    } finally {
      state.busy = false;
    }
  };

  for (const head of document.querySelectorAll<HTMLButtonElement>('[data-sort]')) {
    head.onclick = () => {
      const key = head.dataset.sort!;
      setSort(key, state.sort === key ? -state.direction : 1);
    };
  }

  $('files').oncontextmenu = (event) => {
    if ((event.target as HTMLElement).closest('.file')) return;
    event.preventDefault();
    state.selected.clear();
    syncSelection();
    openMenu(
      [
        { label: 'Nueva carpeta', icon: 'folder', run: () => void action('new') },
        { label: 'Nuevo documento de texto', icon: 'file', run: () => void action('newfile') },
        'divider',
        { label: 'Pegar', icon: 'paste', run: () => void action('paste') },
        { label: 'Anclar a Favoritos', icon: 'star', run: () => void action('favorite') },
        'divider',
        { label: 'Actualizar', icon: 'refresh', run: () => void navigate(currentPath(), 'refresh') },
      ],
      event.clientX,
      event.clientY,
    );
  };

  document.addEventListener('pointerdown', (event) => {
    if (!(event.target as HTMLElement).closest('#menu')) $('menu').hidden = true;
  });

  document.addEventListener('keydown', onKey);
}

function onKey(event: KeyboardEvent) {
  if (dialog().open) return;
  const key = event.key.toLowerCase();
  const typing = event.target instanceof HTMLInputElement;

  if (event.key === 'Escape') {
    $('menu').hidden = true;
    showAddressAsCrumbs();
    state.selected.clear();
    syncSelection();
    return;
  }
  if ((event.ctrlKey && key === 'l') || event.key === 'F4') {
    event.preventDefault();
    return editAddress();
  }
  if (event.ctrlKey && key === 'f') {
    event.preventDefault();
    return input('search').focus();
  }
  if (event.altKey && event.key === 'ArrowLeft') {
    event.preventDefault();
    return $('back').click();
  }
  if (event.altKey && event.key === 'ArrowRight') {
    event.preventDefault();
    return $('forward').click();
  }
  if (event.altKey && event.key === 'ArrowUp') {
    event.preventDefault();
    return $('up').click();
  }
  if (event.altKey && event.shiftKey && key === 'p') {
    event.preventDefault();
    return toggleDetails();
  }
  if (event.ctrlKey && event.shiftKey && key === 'n') {
    event.preventDefault();
    return void action('new');
  }
  if (event.ctrlKey && key === 'h') {
    event.preventDefault();
    return toggleHidden();
  }
  if (event.ctrlKey && key === 't') {
    event.preventDefault();
    return addTab();
  }
  if (event.ctrlKey && key === 'w') {
    event.preventDefault();
    return closeTab(state.active);
  }
  if (event.ctrlKey && ['1', '2', '3'].includes(event.key)) {
    event.preventDefault();
    return setView(({ '1': 'icons', '2': 'list', '3': 'details' } as Record<string, View>)[event.key]);
  }
  if (typing) return;

  if (event.ctrlKey && key === 'a') {
    event.preventDefault();
    state.selected = new Set(entriesOf().map((e) => e.path));
    return syncSelection();
  }
  if (event.ctrlKey && ['c', 'x', 'v'].includes(key)) {
    event.preventDefault();
    return void action(({ c: 'copy', x: 'cut', v: 'paste' } as Record<string, string>)[key]);
  }
  if (event.key === 'F2') {
    event.preventDefault();
    return void action('rename');
  }
  if (event.key === 'Delete') {
    event.preventDefault();
    return void action('trash');
  }
  if (event.key === 'F5' || (event.ctrlKey && key === 'r')) {
    event.preventDefault();
    return void navigate(currentPath(), 'refresh');
  }
  if (event.key === 'Backspace') {
    event.preventDefault();
    return $('up').click();
  }
  if (event.key === 'Enter') {
    const entry = entriesOf().find((e) => state.selected.has(e.path));
    if (entry) {
      event.preventDefault();
      void openEntry(entry);
    }
    return;
  }
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    const list = sorted();
    if (!list.length) return;
    const at = list.findIndex((e) => state.selected.has(e.path));
    const next = at < 0 ? 0 : Math.max(0, Math.min(list.length - 1, at + (event.key === 'ArrowDown' ? 1 : -1)));
    state.selected = new Set([list[next].path]);
    syncSelection();
    $('files')
      .querySelector<HTMLElement>(`.file[data-path="${CSS.escape(list[next].path)}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }
}

/**
 * Solo en modo demostración (navegador): permite fijar el estado inicial por
 * la URL para generar capturas reproducibles de la documentación.
 * Ejemplo: `?theme=dark&view=icons&path=/home/usuario/Documents&details=1`.
 */
function demoOptions() {
  const params = new URLSearchParams(location.search);
  return {
    theme: params.get('theme'),
    view: params.get('view') as View | null,
    path: params.get('path'),
    details: params.get('details') === '1',
  };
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
  state.favorites = restore<string[]>('favorites', []).filter((p) => typeof p === 'string');
  const sort = restore('sort', { key: 'name', direction: 1 });
  state.sort = sort.key;
  state.direction = sort.direction;
  const demo = isDemo ? demoOptions() : { theme: null, view: null, path: null, details: false };
  const theme = demo.theme ?? restore<string>('theme', 'light');
  if (theme === 'dark') document.body.classList.add('dark');
  wire();
  setView(demo.view ?? restore<View>('view', 'details'));
  try {
    state.places = await call<Place[]>('locations');
    state.tabs.push({ history: [], index: -1, listing: null, query: '', results: null });
    state.active = 0;
    if (!state.places.length) {
      if (!usesGrantedFolders) {
        throw 'No se detectaron ubicaciones accesibles. Comparte carpetas con Linux desde la aplicación Archivos de ChromeOS.';
      }
      render();
      return;
    }
    await navigate(demo.path ?? state.places[0].path);
    if (demo.details) {
      state.selected = new Set([sorted()[0]?.path].filter(Boolean) as string[]);
      syncSelection();
      toggleDetails();
    }
  } catch (error) {
    report(error);
  }
}

void start();
