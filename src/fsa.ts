/**
 * Backend de archivos para ChromeOS SIN Linux.
 *
 * Usa la File System Access API de Chrome: el usuario concede carpetas con el
 * selector de la aplicación Archivos de ChromeOS (Mis archivos, Descargas,
 * Google Drive, unidades USB…) y a partir de ahí la aplicación lee y escribe
 * de verdad sobre esos archivos. Los permisos se recuerdan entre sesiones
 * guardando los «handles» en IndexedDB; Chrome puede volver a pedirlos.
 *
 * Mantiene las dos garantías del proyecto:
 *  - Nunca sobrescribe: toda escritura comprueba antes que el destino no existe.
 *  - No elimina de forma permanente: «Enviar a la papelera» mueve el elemento a
 *    la carpeta `.Papelera` de la raíz concedida, desde donde se puede recuperar.
 */

type Kind = 'folder' | 'file';
type Entry = { name: string; path: string; kind: Kind; size: number; modified: number };
type Listing = { path: string; parent: string | null; entries: Entry[]; truncated: boolean };
type Location = { name: string; path: string };

const MAX_ENTRIES = 10_000;
const MAX_MATCHES = 1_000;
const MAX_SCANNED = 50_000;
// Pedir el tamano y la fecha de cada archivo es lo que cuesta: medido en una
// carpeta de 3.000 archivos, 4,8 s uno por uno frente a 2,0 s en lotes. Las
// carpetas pequenas se entregan completas; las grandes muestran los nombres de
// inmediato y rellenan despues, avisando con un evento al terminar.
const METADATA_BATCH = 64;
const METADATA_INLINE = 200;
const TRASH = '.Papelera';

// --------------------------------------------------------------- IndexedDB

const DB = 'chromeos-file-explorer';
const STORE = 'roots';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error('No se pudo abrir el almacén local de carpetas.'));
  });
}

function tx<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const request = run(db.transaction(STORE, mode).objectStore(STORE));
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(new Error('Error al acceder al almacén local de carpetas.'));
      }),
  );
}

// ------------------------------------------------------------------ raíces

type Root = { name: string; handle: FileSystemDirectoryHandle };

let roots: Root[] = [];
let loaded = false;

async function loadRoots() {
  if (loaded) return;
  const names = (await tx<string[]>('readonly', (s) => s.getAllKeys() as IDBRequest<string[]>)) ?? [];
  const handles = (await tx<FileSystemDirectoryHandle[]>('readonly', (s) => s.getAll())) ?? [];
  roots = names.map((name, i) => ({ name, handle: handles[i] })).filter((r) => r.handle);
  loaded = true;
}

/** Pide permiso para una raíz. Debe ejecutarse dentro de un gesto del usuario. */
async function ensurePermission(root: Root) {
  const options = { mode: 'readwrite' as const };
  // Algunas raíces (por ejemplo el almacenamiento privado del navegador)
  // no exponen el modelo de permisos porque ya están concedidas.
  if (typeof root.handle.queryPermission !== 'function') return;
  if ((await root.handle.queryPermission(options)) === 'granted') return;
  if (typeof root.handle.requestPermission !== 'function') return;
  if ((await root.handle.requestPermission(options)) === 'granted') return;
  throw `Chrome no tiene permiso sobre «${root.name}». Haz clic de nuevo en la carpeta y acepta el aviso, o vuelve a agregarla.`;
}

/** Abre el selector de carpetas de ChromeOS y guarda la elegida. */
export async function addLocation(): Promise<Location> {
  if (!('showDirectoryPicker' in window)) {
    throw 'Este navegador no permite abrir carpetas locales. Usa Chrome en ChromeOS, Windows, macOS o Linux.';
  }
  await loadRoots();
  let handle: FileSystemDirectoryHandle;
  try {
    handle = await (window as unknown as {
      showDirectoryPicker(o: { mode: 'readwrite'; id: string }): Promise<FileSystemDirectoryHandle>;
    }).showDirectoryPicker({ mode: 'readwrite', id: 'chromeos-file-explorer' });
  } catch (error) {
    if ((error as DOMException)?.name === 'AbortError') throw 'No se eligió ninguna carpeta.';
    throw `No se pudo abrir la carpeta: ${(error as Error).message ?? error}`;
  }
  let name = handle.name || 'Carpeta';
  for (let i = 2; roots.some((r) => r.name === name); i++) name = `${handle.name} (${i})`;
  await tx('readwrite', (s) => s.put(handle, name));
  roots.push({ name, handle });
  return { name, path: `/${name}` };
}

export async function removeLocation(path: string) {
  await loadRoots();
  const name = segments(path)[0];
  await tx('readwrite', (s) => s.delete(name));
  roots = roots.filter((r) => r.name !== name);
}

// ------------------------------------------------------------------ rutas

const segments = (path: string) => String(path).split('/').filter(Boolean);
const join = (...parts: string[]) => '/' + parts.filter(Boolean).join('/');

async function rootOf(path: string): Promise<Root> {
  await loadRoots();
  const [name] = segments(path);
  const root = roots.find((r) => r.name === name);
  if (!root) throw 'Esa carpeta ya no está disponible. Agrégala de nuevo desde «Agregar carpeta».';
  await ensurePermission(root);
  return root;
}

/** Resuelve una ruta virtual a su carpeta contenedora y el nombre final. */
async function locate(path: string): Promise<{ parent: FileSystemDirectoryHandle; name: string | null; root: Root }> {
  const root = await rootOf(path);
  const parts = segments(path).slice(1);
  let dir = root.handle;
  for (const part of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(part);
  return { parent: dir, name: parts.at(-1) ?? null, root };
}

async function directoryAt(path: string): Promise<FileSystemDirectoryHandle> {
  const root = await rootOf(path);
  let dir = root.handle;
  for (const part of segments(path).slice(1)) {
    try {
      dir = await dir.getDirectoryHandle(part);
    } catch {
      throw `No existe la carpeta ${path}.`;
    }
  }
  return dir;
}

async function describe(handle: FileSystemHandle, path: string): Promise<Entry> {
  if (handle.kind === 'directory') {
    return { name: handle.name, path, kind: 'folder', size: 0, modified: 0 };
  }
  const file = await (handle as FileSystemFileHandle).getFile();
  return { name: handle.name, path, kind: 'file', size: file.size, modified: Math.floor(file.lastModified / 1000) };
}

async function exists(dir: FileSystemDirectoryHandle, name: string): Promise<boolean> {
  try {
    await dir.getDirectoryHandle(name);
    return true;
  } catch { /* puede ser un archivo */ }
  try {
    await dir.getFileHandle(name);
    return true;
  } catch {
    return false;
  }
}

function validName(name: string) {
  const clean = String(name).trim();
  if (!clean || clean === '.' || clean === '..' || clean.includes('/') || clean.includes('\0')) {
    throw 'Nombre inválido.';
  }
  return clean;
}

async function vacant(dir: FileSystemDirectoryHandle, name: string) {
  if (await exists(dir, name)) throw 'Ya existe un archivo o carpeta con ese nombre.';
}

// -------------------------------------------------------------- operaciones

type Pending = { handle: FileSystemFileHandle; entry: Entry };

/** Completa tamano y fecha en lotes, sobre las mismas entradas ya entregadas. */
async function fillMetadata(pending: Pending[]) {
  for (let i = 0; i < pending.length; i += METADATA_BATCH) {
    await Promise.all(
      pending.slice(i, i + METADATA_BATCH).map(async ({ handle, entry }) => {
        try {
          const file = await handle.getFile();
          entry.size = file.size;
          entry.modified = Math.floor(file.lastModified / 1000);
        } catch {
          // El archivo desaparecio mientras se listaba: se deja sin datos.
          entry.size = -1;
        }
      }),
    );
  }
}

async function listDir(path: string, hidden: boolean): Promise<Listing> {
  const dir = await directoryAt(path);
  const parts = segments(path);
  const entries: Entry[] = [];
  const pending: Pending[] = [];
  let truncated = false;
  for await (const handle of dir.values()) {
    if (!hidden && handle.name.startsWith('.')) continue;
    if (entries.length >= MAX_ENTRIES) {
      truncated = true;
      break;
    }
    const entry: Entry = {
      name: handle.name,
      path: join(...parts, handle.name),
      kind: handle.kind === 'directory' ? 'folder' : 'file',
      // -1 mientras no se sabe: la interfaz lo muestra como «—», nunca como 0 B.
      size: handle.kind === 'directory' ? 0 : -1,
      modified: 0,
    };
    entries.push(entry);
    if (handle.kind === 'file') pending.push({ handle: handle as FileSystemFileHandle, entry });
  }
  const listing: Listing = {
    path: join(...parts),
    parent: parts.length > 1 ? join(...parts.slice(0, -1)) : null,
    entries,
    truncated,
  };
  if (pending.length <= METADATA_INLINE) await fillMetadata(pending);
  else {
    void fillMetadata(pending).then(() =>
      dispatchEvent(new CustomEvent('explorer:listing-updated', { detail: { path: listing.path } })),
    );
  }
  return listing;
}

async function search(path: string, query: string, hidden: boolean): Promise<Entry[]> {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  const results: Entry[] = [];
  const pending: Pending[] = [];
  let scanned = 0;
  const walk = async (dir: FileSystemDirectoryHandle, prefix: string[]) => {
    for await (const handle of dir.values()) {
      if (scanned++ >= MAX_SCANNED || results.length >= MAX_MATCHES) return;
      if (!hidden && handle.name.startsWith('.')) continue;
      const here = [...prefix, handle.name];
      if (handle.name.toLowerCase().includes(needle)) {
        const entry: Entry = {
          name: handle.name,
          path: join(...here),
          kind: handle.kind === 'directory' ? 'folder' : 'file',
          size: handle.kind === 'directory' ? 0 : -1,
          modified: 0,
        };
        results.push(entry);
        if (handle.kind === 'file') pending.push({ handle: handle as FileSystemFileHandle, entry });
      }
      if (handle.kind === 'directory') await walk(handle as FileSystemDirectoryHandle, here);
    }
  };
  await walk(await directoryAt(path), segments(path));
  await fillMetadata(pending);
  return results;
}

async function copyFile(source: FileSystemFileHandle, target: FileSystemDirectoryHandle, name: string) {
  await vacant(target, name);
  const file = await source.getFile();
  const handle = await target.getFileHandle(name, { create: true });
  const writable = await handle.createWritable();
  try {
    await writable.write(file);
  } finally {
    await writable.close();
  }
}

async function copyTree(source: FileSystemHandle, target: FileSystemDirectoryHandle, name: string) {
  if (source.kind === 'file') return copyFile(source as FileSystemFileHandle, target, name);
  await vacant(target, name);
  // Se toma la lista antes de crear el destino: así una copia nunca se
  // alimenta de los archivos que ella misma va escribiendo.
  const children: FileSystemHandle[] = [];
  for await (const child of (source as FileSystemDirectoryHandle).values()) children.push(child);
  const copy = await target.getDirectoryHandle(name, { create: true });
  for (const child of children) await copyTree(child, copy, child.name);
}

async function handleAt(dir: FileSystemDirectoryHandle, name: string): Promise<FileSystemHandle> {
  try {
    return await dir.getDirectoryHandle(name);
  } catch { /* puede ser un archivo */ }
  try {
    return await dir.getFileHandle(name);
  } catch {
    throw `No se encontró ${name}.`;
  }
}

/** Mover = copiar y borrar el origen, comprobando antes que el destino está libre. */
async function moveEntry(from: FileSystemDirectoryHandle, name: string, to: FileSystemDirectoryHandle, newName: string) {
  await vacant(to, newName);
  const handle = await handleAt(from, name);
  await copyTree(handle, to, newName);
  await from.removeEntry(name, { recursive: true });
}

async function trashDir(root: Root): Promise<FileSystemDirectoryHandle> {
  return root.handle.getDirectoryHandle(TRASH, { create: true });
}

// --------------------------------------------------------------- despachador

/**
 * Traduce los errores del navegador a algo que explique qué pasó y qué hacer.
 * Los mensajes propios de la aplicación ya son cadenas y pasan tal cual.
 */
function readable(error: unknown, path: string): string {
  if (typeof error === 'string') return error;
  const donde = path ? `«${segments(path).at(-1)}»` : 'ese elemento';
  switch ((error as DOMException)?.name) {
    case 'NotFoundError':
      return `Ya no existe ${donde}. Se movió o se borró fuera de la aplicación; actualiza con F5.`;
    case 'NotAllowedError':
    case 'SecurityError':
      return `Chrome retiró el permiso sobre ${donde}. Vuelve a agregar la carpeta desde «Agregar carpeta…».`;
    case 'NoModificationAllowedError':
      return `No se puede modificar ${donde}: otro programa lo tiene abierto o es de solo lectura.`;
    case 'QuotaExceededError':
      return 'No queda espacio suficiente para completar la operación.';
    case 'TypeMismatchError':
      return `${donde} no es del tipo esperado.`;
    case 'InvalidModificationError':
      return `No se puede realizar esa operación sobre ${donde}.`;
    default:
      return (error as Error)?.message || 'No se pudo completar la operación.';
  }
}

export async function fsaInvoke<T>(command: string, args: Record<string, unknown>): Promise<T> {
  const path = String(args.path ?? '');
  try {
    return await dispatch<T>(command, args, path);
  } catch (error) {
    throw readable(error, path);
  }
}

async function dispatch<T>(command: string, args: Record<string, unknown>, path: string): Promise<T> {
  switch (command) {
    case 'locations': {
      await loadRoots();
      return roots.map((r) => ({ name: r.name, path: `/${r.name}` })) as T;
    }
    case 'list_dir':
      return (await listDir(path, Boolean(args.hidden))) as T;
    case 'search':
      return (await search(path, String(args.query ?? ''), Boolean(args.hidden))) as T;
    case 'new_folder': {
      const dir = await directoryAt(path);
      const name = validName(String(args.name));
      await vacant(dir, name);
      await dir.getDirectoryHandle(name, { create: true });
      return undefined as T;
    }
    case 'new_file': {
      const dir = await directoryAt(path);
      const name = validName(String(args.name));
      await vacant(dir, name);
      await dir.getFileHandle(name, { create: true });
      return undefined as T;
    }
    case 'rename_item': {
      const { parent, name } = await locate(path);
      if (!name) throw 'No se puede cambiar el nombre de una carpeta concedida. Quítala y agrégala de nuevo.';
      await moveEntry(parent, name, parent, validName(String(args.name)));
      return undefined as T;
    }
    case 'transfer': {
      const destination = String(args.destination ?? '');
      const target = await directoryAt(destination);
      const cut = Boolean(args.cut);
      const paths = args.paths as string[];
      let done = 0;
      for (const raw of paths) {
        try {
          const { parent, name } = await locate(raw);
          if (!name) throw 'No se puede mover una carpeta concedida; mueve su contenido.';
          const origen = join(...segments(raw));
          const destino = join(...segments(destination));
          // Ni dentro de sí misma ni sobre sí misma: ambas copian sin fin.
          if (destino === origen || destino.startsWith(origen + '/')) {
            throw 'No se puede copiar o mover una carpeta dentro de sí misma.';
          }
          if (cut) await moveEntry(parent, name, target, name);
          else await copyTree(await handleAt(parent, name), target, name);
          done++;
        } catch (error) {
          // Se dice exactamente cuanto quedo hecho: nada se borra sin haberse
          // copiado antes, pero el destino puede tener una copia a medias.
          const detalle = paths.length > 1 ? ` Se completaron ${done} de ${paths.length} elementos.` : '';
          throw `${readable(error, raw)}${detalle}`;
        }
      }
      return undefined as T;
    }
    case 'trash_item': {
      const { parent, name, root } = await locate(path);
      if (!name) throw 'No se puede enviar a la papelera una carpeta concedida; quítala del panel lateral.';
      if (segments(path)[1] === TRASH) throw 'Ese elemento ya está en la papelera de la aplicación.';
      const trash = await trashDir(root);
      let target = name;
      for (let i = 2; await exists(trash, target); i++) target = `${name} (${i})`;
      await moveEntry(parent, name, trash, target);
      return undefined as T;
    }
    case 'open_item': {
      const { parent, name } = await locate(path);
      if (!name) throw 'Selecciona un archivo.';
      const handle = await handleAt(parent, name);
      if (handle.kind !== 'file') throw 'No es un archivo.';
      const file = await (handle as FileSystemFileHandle).getFile();
      const url = URL.createObjectURL(file);
      window.open(url, '_blank', 'noopener');
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      return undefined as T;
    }
    case 'properties': {
      const { parent, name } = await locate(path);
      if (!name) {
        const root = await rootOf(path);
        return { name: root.name, path, kind: 'folder', size: 0, modified: 0 } as T;
      }
      return (await describe(await handleAt(parent, name), join(...segments(path)))) as T;
    }
    default:
      throw `Operación no disponible en esta versión: ${command}.`;
  }
}
