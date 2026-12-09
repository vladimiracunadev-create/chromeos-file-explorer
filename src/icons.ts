// Iconos de línea propios (SVG, 20×20, trazo 1.4) con el aire de Fluent/Windows 11.
// No se incluye ningún recurso de terceros: son trazos geométricos definidos aquí.

const paths: Record<string, string[]> = {
  back: ['M11.5 5 6 10l5.5 5', 'M6 10h8.5'],
  forward: ['M8.5 5 14 10l-5.5 5', 'M14 10H5.5'],
  up: ['M10 15.5V5', 'M5.8 9.2 10 5l4.2 4.2'],
  refresh: ['M15.5 6.2v3.6h-3.6', 'M15 9.4A5.2 5.2 0 1 0 10 15.3a5.2 5.2 0 0 0 4.4-2.4'],
  folder: ['M3.2 7.4A1.6 1.6 0 0 1 4.8 5.8h2.5c.45 0 .87.19 1.17.52l.95 1.08h5.8a1.6 1.6 0 0 1 1.6 1.6v5.4a1.6 1.6 0 0 1-1.6 1.6H4.8a1.6 1.6 0 0 1-1.6-1.6z'],
  file: ['M5.8 3.2h5l4 4v9.6a1 1 0 0 1-1 1H5.8a1 1 0 0 1-1-1V4.2a1 1 0 0 1 1-1z', 'M10.8 3.2v4h4'],
  link: ['M8.4 11.6 11.6 8.4', 'M7.6 13.1l-1 1a2.4 2.4 0 0 1-3.4-3.4l2.6-2.6', 'M12.4 6.9l1-1a2.4 2.4 0 0 1 3.4 3.4l-2.6 2.6'],
  plus: ['M10 4.8v10.4', 'M4.8 10h10.4'],
  cut: ['M6.4 5.2 13.6 14', 'M13.6 5.2 9.2 10.6', 'M5.6 14.6a1.9 1.9 0 1 0 2.7-2.7 1.9 1.9 0 0 0-2.7 2.7z', 'M11.7 14.6a1.9 1.9 0 1 0 2.7-2.7 1.9 1.9 0 0 0-2.7 2.7z'],
  copy: ['M7.2 7.2h7.3a1 1 0 0 1 1 1v7.3a1 1 0 0 1-1 1H7.2a1 1 0 0 1-1-1V8.2a1 1 0 0 1 1-1z', 'M4.5 12.8h-.3a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1h7.3a1 1 0 0 1 1 1v.3'],
  paste: ['M5.4 5.2h9.2a1 1 0 0 1 1 1v9.4a1 1 0 0 1-1 1H5.4a1 1 0 0 1-1-1V6.2a1 1 0 0 1 1-1z', 'M7.6 5.2V4a1 1 0 0 1 1-1h2.8a1 1 0 0 1 1 1v1.2z', 'M7.4 9.6h5.2', 'M7.4 12.4h5.2'],
  rename: ['M4.2 15.8l.9-3.2 7.6-7.6 2.3 2.3-7.6 7.6z', 'M11.6 5.6l2.3 2.3'],
  trash: ['M4.2 6.4h11.6', 'M8 6.4V4.8h4v1.6', 'M6 6.4l.7 9.4h6.6l.7-9.4'],
  sort: ['M4.4 6h11.2', 'M6.2 10h7.6', 'M8 14h4'],
  grid: ['M4.4 4.4h4.4v4.4H4.4z', 'M11.2 4.4h4.4v4.4h-4.4z', 'M4.4 11.2h4.4v4.4H4.4z', 'M11.2 11.2h4.4v4.4h-4.4z'],
  list: ['M7.2 6h8.4', 'M7.2 10h8.4', 'M7.2 14h8.4', 'M4.4 6h.01', 'M4.4 10h.01', 'M4.4 14h.01'],
  columns: ['M4 4.6h12v10.8H4z', 'M12 4.6v10.8'],
  search: ['M9.2 15a5.8 5.8 0 1 0 0-11.6 5.8 5.8 0 0 0 0 11.6z', 'M13.4 13.4 16.6 16.6'],
  star: ['M10 3.6l1.96 4 4.44.63-3.2 3.1.76 4.4L10 13.65l-3.96 2.08.76-4.4-3.2-3.1 4.44-.63z'],
  home: ['M3.6 9.4 10 4l6.4 5.4', 'M5.2 10.6v5.2a.8.8 0 0 0 .8.8h8a.8.8 0 0 0 .8-.8v-5.2'],
  chevronDown: ['M6 8.2 10 12.2l4-4'],
  chevronRight: ['M8.2 5.6 12.2 9.6l-4 4'],
  close: ['M6 6l8 8', 'M14 6l-8 8'],
  check: ['M5 10.4l3.6 3.6L15 7.2'],
  info: ['M10 16.4A6.4 6.4 0 1 0 10 3.6a6.4 6.4 0 0 0 0 12.8z', 'M10 9.2v4', 'M10 6.8h.01'],
  theme: ['M10 16.4A6.4 6.4 0 1 0 10 3.6a6.4 6.4 0 0 0 0 12.8z', 'M10 3.6v12.8'],
  sidebar: ['M4 4.6h12v10.8H4z', 'M8.4 4.6v10.8'],
  open: ['M8.4 4.4H5a1 1 0 0 0-1 1v9.2a1 1 0 0 0 1 1h9.2a1 1 0 0 0 1-1v-3.4', 'M11.2 4.4h4.4v4.4', 'M15.6 4.4 9.6 10.4'],
};

export type IconName = keyof typeof paths;

/** Crea un SVG decorativo (aria-hidden) con el icono pedido. */
export function icon(name: IconName | string, size = 16): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 20 20');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('icon');
  for (const d of paths[name] ?? paths.file) {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d);
    svg.append(p);
  }
  return svg;
}

export const iconNames = Object.keys(paths);
