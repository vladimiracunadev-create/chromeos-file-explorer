import test from 'node:test';
import assert from 'node:assert/strict';
import {
  basename,
  breadcrumbs,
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
