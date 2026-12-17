// Sistema de archivos simulado, SOLO para revisar la interfaz en un navegador
// y generar las capturas de la documentación. No se incluye en la ventana
// Tauri: allí todas las llamadas van al backend Rust (ver src/api.ts).

type Node = { kind: 'folder' | 'file' | 'link'; size?: number; modified: number; children?: Record<string, Node> };

const day = 86400;
const now = Math.floor(Date.UTC(2026, 11, 1) / 1000);
const f = (size: number, ago: number): Node => ({ kind: 'file', size, modified: now - ago * day });
const d = (ago: number, children: Record<string, Node> = {}): Node => ({ kind: 'folder', modified: now - ago * day, children });

const tree: Record<string, Node> = {
  '/home/usuario': d(1, {
    Documents: d(2, {
      'Informe anual 2026.odt': f(482_112, 3),
      'Presupuesto.xlsx': f(31_744, 5),
      'Notas de reunión.md': f(4_096, 1),
      Contratos: d(12, { 'Contrato marco.pdf': f(1_204_224, 12) }),
    }),
    Downloads: d(1, {
      'chromeos-file-explorer_0.1.0_amd64.deb': f(4_812_032, 1),
      'manual-crostini.pdf': f(921_600, 9),
    }),
    Proyectos: d(4, {
      'chromeos-file-explorer': d(4, { 'README.md': f(8_192, 4), 'package.json': f(353, 6) }),
    }),
    Imágenes: d(7, { 'captura-01.png': f(214_016, 7), 'diagrama.svg': f(18_432, 20) }),
    '.config': d(30, { 'preferencias.toml': f(512, 30) }),
  }),
  '/mnt/chromeos/MyFiles': d(1, {
    Downloads: d(1, { 'factura-noviembre.pdf': f(132_096, 2) }),
    Documentos: d(6, { 'lista.txt': f(1_024, 6) }),
  }),
  '/mnt/chromeos/GoogleDrive': d(3, { 'Mi unidad': d(3, { 'Plan 2027.gdoc': f(2_048, 3) }) }),
  '/mnt/chromeos/removable': d(2, { USB: d(2, { 'respaldo.zip': f(9_437_184, 2) }) }),
};

const locations = [
  { name: 'Archivos Linux', path: '/home/usuario' },
  { name: 'Documentos', path: '/home/usuario/Documents' },
  { name: 'Descargas Linux', path: '/home/usuario/Downloads' },
  { name: 'Mis archivos', path: '/mnt/chromeos/MyFiles' },
  { name: 'Descargas ChromeOS', path: '/mnt/chromeos/MyFiles/Downloads' },
  { name: 'Google Drive', path: '/mnt/chromeos/GoogleDrive' },
  { name: 'USB y unidades', path: '/mnt/chromeos/removable' },
];

function resolve(path: string): Node | null {
  const clean = '/' + path.split('/').filter(Boolean).join('/');
  for (const [root, node] of Object.entries(tree)) {
    if (clean === root) return node;
    if (clean.startsWith(root + '/')) {
      let current: Node | undefined = node;
      for (const part of clean.slice(root.length + 1).split('/')) {
        current = current?.children?.[part];
        if (!current) return null;
      }
      return current ?? null;
    }
  }
  return null;
}

function listOf(path: string, hidden: boolean) {
  const node = resolve(path);
  if (!node || node.kind !== 'folder') throw 'No es una carpeta (modo demostración)';
  const base = '/' + path.split('/').filter(Boolean).join('/');
  return Object.entries(node.children ?? {})
    .filter(([name]) => hidden || !name.startsWith('.'))
    .map(([name, child]) => ({
      name,
      path: `${base}/${name}`,
      kind: child.kind,
      size: child.size ?? 0,
      modified: child.modified,
    }));
}

export async function demoInvoke<T>(command: string, args: Record<string, unknown>): Promise<T> {
  const path = String(args.path ?? '');
  switch (command) {
    case 'locations':
      return locations as T;
    case 'list_dir': {
      const entries = listOf(path, Boolean(args.hidden));
      const parts = path.split('/').filter(Boolean);
      const parent = parts.length > 1 ? '/' + parts.slice(0, -1).join('/') : null;
      return { path, parent: resolve(parent ?? '') ? parent : null, entries, truncated: false } as T;
    }
    case 'search': {
      const q = String((args.filters as { text?: string })?.text ?? '').toLowerCase();
      const out: unknown[] = [];
      const walk = (p: string) => {
        for (const e of listOf(p, Boolean(args.hidden))) {
          if (e.name.toLowerCase().includes(q)) out.push(e);
          if (e.kind === 'folder') walk(e.path);
        }
      };
      walk(path);
      return { entries: out, scanned: out.length, limited: false, cancelled: false } as T;
    }
    case 'cancel':
      return undefined as T;
    case 'properties': {
      const node = resolve(path);
      if (!node) throw 'No se pudieron leer propiedades (modo demostración)';
      return { name: path.split('/').filter(Boolean).at(-1), path, kind: node.kind, size: node.size ?? 0, modified: node.modified } as T;
    }
    default:
      throw 'Modo demostración: esta operación solo está disponible en la aplicación instalada.';
  }
}
