// Funciones que no se usan en cada sesión: papelera, comprimidos, comparación,
// vista previa, preferencias, ayuda y línea de comandos. Vite las deja en un
// archivo aparte y main.ts solo lo carga cuando se piden por primera vez.
import { call, caps, jobId } from './api.js';
import { icon } from './icons.js';
import { COMMANDS, formatSize, kindLabel, parseCommand, planRenames, previewKind } from './model.js';
import type { Entry, Prefs } from './main.js';
import { $, button, choose, confirmBox, input, span, whenDate } from './ui.js';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = '') => {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text) e.textContent = text;
  return e;
};

// ------------------------------------------- detalles y vista previa

type Props = Entry & { created?: number; mode?: string; owner?: string; group?: string; allocated?: number };

let detailTurn = 0;
let objectUrl = '';
let sizeJob = '';

export async function showDetails(host: HTMLElement, path: string, maxImage: number) {
  const turn = ++detailTurn;
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = '';
  if (sizeJob) void call('cancel', { id: sizeJob });
  sizeJob = '';
  const entry = await call<Props>('properties', { path });
  if (turn !== detailTurn) return;

  const preview = el('div', 'preview');
  preview.append(icon(entry.kind === 'folder' ? 'folder' : 'file', 52));
  const dl = el('dl');
  const rows: [string, string | undefined][] = [
    ['Nombre', entry.name],
    ['Tipo', kindLabel(entry.kind)],
    ['Ruta', entry.path],
    ['Tamaño', entry.kind === 'file' ? formatSize(entry.size) : undefined],
    ['Espacio en disco', entry.kind === 'file' && entry.allocated ? formatSize(entry.allocated) : undefined],
    ['Modificado', whenDate(entry.modified)],
    ['Creado', entry.created ? whenDate(entry.created) : undefined],
    ['Permisos', entry.mode],
    ['Propietario', entry.owner ? `${entry.owner}:${entry.group}` : undefined],
  ];
  for (const [key, value] of rows) {
    if (value === undefined) continue;
    dl.append(el('dt', '', key), el('dd', '', value));
  }
  host.replaceChildren(preview, dl);

  if (entry.kind === 'folder' && caps.folderSize) {
    const out = el('p', 'muted');
    const b = button('Calcular tamaño de la carpeta', async () => {
      const id = (sizeJob = jobId());
      out.textContent = 'Calculando…';
      try {
        const s = await call<{ files: number; folders: number; bytes: number; limited: boolean }>('folder_size', { id, path });
        out.textContent = `${formatSize(s.bytes)} en ${s.files} archivos y ${s.folders} carpetas${s.limited ? ' (conteo parcial)' : ''}`;
      } catch (error) {
        out.textContent = String(error);
      }
    }, undefined, 'outline');
    host.append(b, out);
  }

  const kind = entry.kind === 'file' ? previewKind(entry.name) : null;
  if (!kind) return;
  if (kind === 'image' && entry.size > maxImage) {
    host.append(el('p', 'muted', `Imagen de ${formatSize(entry.size)}: supera el límite de vista previa. Ábrela con doble clic.`));
    return;
  }
  const textLimit = 128 * 1024;
  const data = await call<ArrayBuffer>('read_head', { path, max: kind === 'image' ? maxImage : textLimit });
  if (turn !== detailTurn) return;
  if (kind === 'image') {
    // Un SVG dentro de <img> no ejecuta scripts ni carga recursos externos.
    const type = entry.name.toLowerCase().endsWith('.svg') ? 'image/svg+xml' : '';
    objectUrl = URL.createObjectURL(new Blob([data], { type }));
    const img = el('img');
    img.alt = entry.name;
    img.src = objectUrl;
    preview.replaceChildren(img);
  } else {
    // Siempre como texto: nunca se interpreta HTML, Markdown ni scripts.
    const pre = el('pre', 'textpreview', new TextDecoder().decode(data));
    host.append(pre);
    if (entry.size > textLimit) host.append(el('p', 'muted', 'Se muestran los primeros 128 KB.'));
  }
}

// ------------------------------------------------------------- papelera

type Trashed = { id: string; name: string; original: string; deleted: string; kind: string };

export async function trashPanel() {
  const items = await call<Trashed[]>('trash_list');
  const body = el('div', 'panelbody');
  if (!items.length) {
    body.append(el('p', 'muted', 'La papelera está vacía.'));
    await choose('Papelera', '', [['', 'Cerrar']], body);
    return;
  }
  const chosen = new Set<string>();
  const list = el('div', 'checklist');
  for (const item of items) {
    const label = el('label');
    const box = el('input');
    box.type = 'checkbox';
    box.onchange = () => void (box.checked ? chosen.add(item.id) : chosen.delete(item.id));
    const text = el('span');
    text.append(el('strong', '', item.name), el('small', '', `${item.original}${item.deleted ? ' · ' + item.deleted.replace('T', ' ') : ''}`));
    label.append(box, text);
    list.append(label);
  }
  body.append(list);
  const where = el('input');
  where.placeholder = 'Vacío = su ubicación original';
  const dest = el('label', 'field', 'Restaurar en otra carpeta (opcional)');
  dest.append(where);
  body.append(dest);
  const answer = await choose('Papelera', 'Marca lo que quieras restaurar. Si el nombre está ocupado, se restaura con otro.', [['restore', 'Restaurar'], ['', 'Cerrar']], body);
  if (answer !== 'restore' || !chosen.size) return;
  const results: string[] = [];
  for (const id of chosen) {
    try {
      results.push(`✓ ${await call<string>('trash_restore', { id, destination: where.value.trim() || null })}`);
    } catch (error) {
      results.push(`✗ ${items.find((i) => i.id === id)?.name}: ${error}`);
    }
  }
  await choose('Resultado', results.join('\n'), [['', 'Cerrar']]);
}

// ---------------------------------------------- comprimidos y comparación

export async function archivePanel(entry: Entry | undefined) {
  if (!entry) return;
  const items = await call<{ name: string; size: number; folder: boolean }[]>('archive_list', { path: entry.path });
  const body = el('div', 'panelbody');
  const list = el('div', 'checklist plain');
  for (const item of items) list.append(el('div', '', item.folder ? item.name : `${item.name}${item.size ? '  ·  ' + formatSize(item.size) : ''}`));
  body.append(list);
  await choose(entry.name, `${items.length} entrada(s), leídas sin extraer nada.`, [['', 'Cerrar']], body);
}

const STATUS: Record<string, string> = {
  left: 'solo a la izquierda', right: 'solo a la derecha', same: 'mismo tamaño y fecha', both: 'en ambas',
  size: 'distinto tamaño', date: 'mismo tamaño, distinta fecha', type: 'distinto tipo',
  identical: 'contenido idéntico', content: 'distinto contenido',
};

export async function comparePanel(left: string, right: string) {
  let contents = false;
  for (;;) {
    const id = jobId();
    const rows = await call<{ name: string; status: string }[]>('compare', { id, left, right, contents });
    const body = el('div', 'panelbody');
    const list = el('div', 'checklist plain');
    for (const row of rows) {
      const line = el('div', 'diff');
      line.append(span(row.name), el('small', '', STATUS[row.status] ?? row.status));
      list.append(line);
    }
    body.append(rows.length ? list : el('p', 'muted', 'Las dos carpetas están vacías.'));
    const buttons: [string, string][] = contents ? [['', 'Cerrar']] : [['', 'Cerrar'], ['contents', 'Comparar también el contenido']];
    const answer = await choose('Comparar carpetas', `Izquierda: ${left}\nDerecha: ${right}\nSolo informa: no copia ni borra nada.`, buttons, body);
    if (answer !== 'contents') return;
    contents = true;
  }
}

// ------------------------------------------------- renombrado por lotes

export async function batchRename(items: Entry[], existing: string[]) {
  const body = el('div', 'panelbody');
  const field = (label: string) => {
    const wrap = el('label', 'field', label);
    const box = el('input');
    box.spellcheck = false;
    wrap.append(box);
    body.append(wrap);
    return box;
  };
  const find = field('Buscar en los nombres');
  const replace = field('Reemplazar por');
  const list = el('div', 'checklist plain');
  body.append(list);
  const plan = () => planRenames(items.map((e) => e.name), existing, find.value, replace.value);
  const draw = () => {
    list.replaceChildren(...plan().map((p: { from: string; to: string; problem: string }) => {
      const line = el('div', 'diff');
      line.append(span(p.problem ? p.from : `${p.from}  →  ${p.to}`), el('small', '', p.problem));
      return line;
    }));
  };
  find.oninput = replace.oninput = draw;
  draw();
  if (!(await confirmBox(`Cambiar ${items.length} nombres`, 'Revisa la vista previa. Lo que tenga un aviso no se toca.', body, true))) return;
  const failed: string[] = [];
  for (const p of plan()) {
    if (p.problem) continue;
    const entry = items.find((e) => e.name === p.from)!;
    await call('rename_item', { path: entry.path, name: p.to }).catch((e) => failed.push(`${p.from}: ${e}`));
  }
  if (failed.length) throw failed.join(' · ');
}

// ------------------------------------------- preferencias, ayuda y CLI

export async function preferences(current: Prefs): Promise<Prefs | null> {
  const body = el('div', 'panelbody');
  const select = (label: string, value: string, options: [string, string][]) => {
    const wrap = el('label', 'field', label);
    const box = el('select');
    for (const [v, t] of options) {
      const o = el('option', '', t);
      o.value = v;
      box.append(o);
    }
    box.value = value;
    wrap.append(box);
    body.append(wrap);
    return box;
  };
  const theme = select('Tema', current.theme, [['system', 'El del sistema'], ['light', 'Claro'], ['dark', 'Oscuro']]);
  const density = select('Densidad', current.density, [['comfortable', 'Cómoda'], ['compact', 'Compacta']]);
  const profile = select('Perfil de recursos', current.profile, [
    ['light', 'Ligero: suelta antes la memoria, búsquedas más cortas'],
    ['balanced', 'Equilibrado (recomendado)'],
    ['performance', 'Rendimiento: retiene más pestañas, búsquedas más amplias'],
  ]);
  if (!(await confirmBox('Preferencias', 'Los tres perfiles tienen las mismas funciones.', body, true))) return null;
  return { theme: theme.value as Prefs['theme'], density: density.value as Prefs['density'], profile: profile.value as Prefs['profile'] };
}

export async function help() {
  const body = el('div', 'panelbody help');
  const section = (title: string, rows: [string, string][]) => {
    body.append(el('h3', '', title));
    const dl = el('dl');
    for (const [a, b] of rows) dl.append(el('dt', '', a), el('dd', '', b));
    body.append(dl);
  };
  section('Lo básico', [
    ['Abrir', 'Doble clic o Intro.'],
    ['Copiar o mover', 'Ctrl+C o Ctrl+X, entra a la carpeta de destino y Ctrl+V. También puedes arrastrar (con Ctrl, copia).'],
    ['Nunca se sobrescribe', 'Si el nombre ya existe, eliges entre conservar ambos u omitir.'],
    ['Borrar', 'Supr envía a la papelera.' + (caps.trashPanel ? ' Se recupera en Más → Papelera y restaurar.' : '')],
    ['Buscar', 'Ctrl+F, escribe e Intro. El botón junto a la lupa abre los filtros. Esc cancela.'],
    ['Vista previa', 'Alt+Mayús+P y selecciona un archivo de texto o una imagen.'],
    ['Doble panel', 'F3 lo abre o lo cierra. F6 cambia de panel.'],
    ...(caps.archives ? [['Comprimidos', 'Clic derecho: Comprimir en ZIP, Ver contenido o Extraer aquí.'] as [string, string]] : []),
    ...(caps.meters ? [['Medidores', 'Abajo a la derecha: RAM usada en Linux y disco usado por la unidad de la carpeta abierta. Son solo informativos.'] as [string, string]] : []),
  ]);
  section('Línea de comandos dentro de la app (Ctrl+K)', COMMANDS.filter((c) => !c.cap || caps[c.cap as keyof typeof caps]).map((c) => [c.arg ? `${c.name} <${c.arg}>` : c.name, c.help]));
  if (caps.windows) {
    section('Desde Terminal, sin abrir la ventana', [
      ['chromeos-file-explorer ayuda', 'lista todos los comandos'],
      ['chromeos-file-explorer ls ~/Downloads', 'lista una carpeta'],
      ['chromeos-file-explorer buscar informe ~', 'busca por nombre'],
      ['chromeos-file-explorer copiar a.txt ~/Documents', 'copia sin sobrescribir'],
      ['chromeos-file-explorer estado', 'RAM y disco'],
      ['chromeos-file-explorer actualizar', 'cierra la app, instala el .deb más nuevo de Descargas y la reabre'],
    ]);
  }
  section('Atajos', [
    ['Ctrl+T / Ctrl+W', 'nueva pestaña / cerrar pestaña'],
    ['Ctrl+Mayús+T', 'reabrir la pestaña cerrada'],
    ['Ctrl+Tab', 'pestaña siguiente'],
    ...(caps.windows ? [['Ctrl+N', 'nueva ventana'] as [string, string]] : []),
    ['Ctrl+L', 'escribir una ruta'],
    ['Ctrl+H', 'mostrar ocultos'],
    ['Ctrl+Mayús+N', 'nueva carpeta'],
    ['Ctrl+A / Ctrl+Mayús+A', 'seleccionar todo / invertir selección'],
    ['F2', 'cambiar nombre (con varios seleccionados, en lote)'],
    ['F5', 'actualizar'],
    ['Alt+← / Alt+→ / Alt+↑', 'atrás / adelante / subir'],
    ['Ctrl+1 / 2 / 3', 'iconos / lista / detalles'],
    ['Ctrl+B', 'panel de navegación'],
  ]);
  await choose('Cómo se usa', '', [['', 'Cerrar']], body);
}

export async function commandLine(): Promise<{ name: string; arg: string } | null> {
  const body = el('div', 'panelbody');
  const hint = el('dl', 'commands');
  for (const c of COMMANDS) {
    if (c.cap && !caps[c.cap as keyof typeof caps]) continue;
    hint.append(el('dt', '', c.arg ? `${c.name} <${c.arg}>` : c.name), el('dd', '', c.help));
  }
  body.append(hint);
  const pending = choose('Línea de comandos', '', [['ok', 'Ejecutar'], ['', 'Cancelar']], body);
  const field = input('dialogInput');
  field.hidden = false;
  field.value = '';
  field.placeholder = 'por ejemplo: ir Descargas Linux';
  field.focus();
  const problem = el('p', 'problem');
  body.prepend(problem);
  const form = $('dialog').querySelector('form')!;
  const check = (event: SubmitEvent) => {
    if ((event.submitter as HTMLButtonElement | null)?.value === 'cancel') return;
    if (parseCommand(field.value)) return;
    event.preventDefault();
    problem.textContent = 'No reconozco ese comando o le falta un dato. Mira la lista de abajo.';
  };
  form.addEventListener('submit', check);
  const answer = await pending;
  form.removeEventListener('submit', check);
  field.placeholder = '';
  return answer ? parseCommand(field.value) : null;
}

