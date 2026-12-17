import test from 'node:test';
import assert from 'node:assert/strict';
import {
  basename,
  breadcrumbs,
  isArchive,
  parseCommand,
  planRenames,
  previewKind,
  visibleRange,
  dirname,
  formatSize,
  kindLabel,
  nextIndex,
  orderEntries,
  pathRange,
  statusSummary,
} from '../src/model.js';

test('basename devuelve el último segmento', () => {
  assert.equal(basename('/home/a/'), 'a');
  assert.equal(basename('/home/usuario/Documents/informe.odt'), 'informe.odt');
  assert.equal(basename('/'), '/');
});

test('dirname devuelve la carpeta contenedora', () => {
  assert.equal(dirname('/home/usuario/Documents'), '/home/usuario');
  assert.equal(dirname('/home'), '/');
  assert.equal(dirname('/'), null);
});

test('formatSize usa unidades binarias y rechaza valores no válidos', () => {
  assert.equal(formatSize(1024), '1.0 KB');
  assert.equal(formatSize(0), '0 B');
  assert.equal(formatSize(1536), '1.5 KB');
  assert.equal(formatSize(1024 ** 4), '1.0 TB');
  assert.equal(formatSize(-1), '—');
  assert.equal(formatSize(Number.NaN), '—');
});

test('kindLabel describe cada tipo de entrada', () => {
  assert.equal(kindLabel('folder'), 'Carpeta de archivos');
  assert.equal(kindLabel('file'), 'Archivo');
  assert.equal(kindLabel('link'), 'Enlace simbólico');
  assert.equal(kindLabel('socket'), 'Otro');
});

test('breadcrumbs acumula la ruta de cada segmento', () => {
  assert.deepEqual(breadcrumbs('/home/usuario/Documents'), [
    { name: '/', path: '/' },
    { name: 'home', path: '/home' },
    { name: 'usuario', path: '/home/usuario' },
    { name: 'Documents', path: '/home/usuario/Documents' },
  ]);
  assert.deepEqual(breadcrumbs('/'), [{ name: '/', path: '/' }]);
});

test('orderEntries pone las carpetas primero y ordena de forma natural', () => {
  const entries = [
    { name: '10.txt', kind: 'file' },
    { name: '2.txt', kind: 'file' },
    { name: 'Z', kind: 'folder' },
  ];
  assert.deepEqual(orderEntries(entries).map((e) => e.name), ['Z', '2.txt', '10.txt']);
  assert.equal(entries[0].name, '10.txt', 'no debe mutar la lista original');
});

test('orderEntries descendente conserva las carpetas primero', () => {
  const entries = [
    { name: 'a', kind: 'folder', size: 0 },
    { name: 'b', kind: 'file', size: 2 },
    { name: 'c', kind: 'file', size: 3 },
  ];
  assert.deepEqual(orderEntries(entries, 'size', -1).map((e) => e.name), ['a', 'c', 'b']);
});

test('orderEntries por tipo usa la etiqueta visible', () => {
  const entries = [
    { name: 'x', kind: 'link' },
    { name: 'y', kind: 'file' },
  ];
  assert.deepEqual(orderEntries(entries, 'kind', 1).map((e) => e.name), ['y', 'x']);
});

test('statusSummary resume elementos, selección y tamaño', () => {
  assert.equal(statusSummary(0, 0, 0), '0 elementos');
  assert.equal(statusSummary(1, 0, 0), '1 elemento');
  assert.equal(statusSummary(12, 1, 0), '12 elementos  ·  1 seleccionado');
  assert.equal(statusSummary(12, 3, 2048), '12 elementos  ·  3 seleccionados  ·  2.0 KB');
});

test('nextIndex no se sale de la lista', () => {
  assert.equal(nextIndex(10, 0, -1), 0, 'arriba en el primero se queda');
  assert.equal(nextIndex(10, 9, 1), 9, 'abajo en el ultimo se queda');
  assert.equal(nextIndex(10, 3, 1), 4);
  assert.equal(nextIndex(10, 3, -2), 1);
  assert.equal(nextIndex(10, 2, 'first'), 0);
  assert.equal(nextIndex(10, 2, 'last'), 9);
  assert.equal(nextIndex(10, 0, 25), 9, 'Av Pag se detiene al final');
  assert.equal(nextIndex(0, -1, 1), -1, 'una carpeta vacia no tiene cursor');
});

test('nextIndex empieza por el primero cuando no hay cursor', () => {
  assert.equal(nextIndex(5, -1, 1), 0);
  assert.equal(nextIndex(5, -1, -1), 0);
  assert.equal(nextIndex(5, -1, 'last'), 4);
});

test('pathRange selecciona de ancla a destino en los dos sentidos', () => {
  const rutas = ['/a', '/b', '/c', '/d'];
  assert.deepEqual(pathRange(rutas, '/b', '/d'), ['/b', '/c', '/d']);
  assert.deepEqual(pathRange(rutas, '/d', '/b'), ['/b', '/c', '/d']);
  assert.deepEqual(pathRange(rutas, '/c', '/c'), ['/c']);
});

test('pathRange no cambia la seleccion si el ancla ya no existe', () => {
  const rutas = ['/a', '/b'];
  assert.deepEqual(pathRange(rutas, '/borrado', '/b'), []);
  assert.deepEqual(pathRange(rutas, '/a', '/borrado'), []);
});

test('visibleRange dibuja pocas filas aunque haya 10.000 elementos', () => {
  const r = visibleRange(10_000, 1, 33, 100_000, 600);
  assert.ok(r.end - r.start < 40);
  assert.equal(r.height, 330_000);
  assert.ok(r.start <= 100_000 / 33);
});

test('visibleRange respeta columnas y extremos', () => {
  assert.deepEqual(visibleRange(0, 1, 33, 0, 600), { start: 0, end: 0, top: 0, height: 0 });
  const r = visibleRange(103, 5, 100, 99_999, 300);
  assert.equal(r.end, 103);
  assert.equal(r.start % 5, 0);
});

test('parseCommand reconoce comandos, con y sin tilde', () => {
  assert.deepEqual(parseCommand('ir  Descargas Linux'), { name: 'ir', arg: 'Descargas Linux' });
  assert.deepEqual(parseCommand('Pestaña'), { name: 'pestana', arg: '' });
  assert.equal(parseCommand('buscar'), null, 'falta el argumento');
  assert.equal(parseCommand('rm -rf /'), null, 'no ejecuta comandos de shell');
});

test('planRenames detecta conflictos antes de renombrar', () => {
  const plan = planRenames(['a-1.txt', 'a-2.txt', 'otro.md'], ['a-1.txt', 'a-2.txt', 'otro.md', 'b-2.txt'], 'a-', 'b-');
  assert.deepEqual(plan.map((p) => p.problem), ['', 'ya existe', 'sin cambios']);
  assert.deepEqual(planRenames(['x1', 'x2'], [], 'x1', 'x2').map((p) => p.problem), ['nombre repetido', 'sin cambios']);
  assert.equal(planRenames(['a'], [], 'a', 'b/c')[0].problem, 'nombre inválido');
});

test('previewKind no intenta previsualizar binarios', () => {
  assert.equal(previewKind('foto.JPG'), 'image');
  assert.equal(previewKind('notas.md'), 'text');
  assert.equal(previewKind('programa.bin'), null);
});

test('isArchive reconoce los formatos admitidos', () => {
  for (const n of ['a.zip', 'a.tar', 'a.tar.gz', 'a.TGZ', 'a.gz']) assert.ok(isArchive(n), n);
  for (const n of ['a.7z', 'a.rar', '.zip', 'zip']) assert.ok(!isArchive(n), n);
});
