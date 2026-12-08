import { invoke } from '@tauri-apps/api/core';

/**
 * El destino se decide AL COMPILAR, nunca en tiempo de ejecución, para que la
 * aplicación instalada no pueda mostrar datos falsos por un fallo de detección.
 *
 * | Compilación      | VITE_TARGET | Backend de archivos                               |
 * | ---------------- | ----------- | ------------------------------------------------- |
 * | `pnpm build`     | (sin valor) | `invoke()` de Tauri → Rust (paquete .deb)         |
 * | `pnpm build:web` | `web`       | File System Access API (ChromeOS sin Linux, PWA)  |
 * | `pnpm build:demo`| `demo`      | Árbol simulado en memoria (capturas y pruebas)    |
 *
 * Los módulos de los destinos que no se compilan se importan de forma dinámica,
 * así que no entran en el paquete final.
 */
export const target = (import.meta.env.VITE_TARGET ?? 'tauri') as 'tauri' | 'web' | 'demo';

export const isDemo = target === 'demo';

/** Solo el destino web concede carpetas con el selector de ChromeOS. */
export const usesGrantedFolders = target === 'web';

export function call<T>(command: string, args: Record<string, unknown> = {}): Promise<T> {
  if (target === 'tauri') return invoke<T>(command, args);
  if (target === 'web') return import('./fsa.js').then((m) => m.fsaInvoke<T>(command, args));
  return import('./demo.js').then((m) => m.demoInvoke<T>(command, args));
}

/** Abre el selector de carpetas de ChromeOS (solo destino web). */
export function addLocation(): Promise<{ name: string; path: string }> {
  return import('./fsa.js').then((m) => m.addLocation());
}

export function removeLocation(path: string): Promise<void> {
  return import('./fsa.js').then((m) => m.removeLocation(path));
}
