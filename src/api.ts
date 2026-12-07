import { invoke } from '@tauri-apps/api/core';

/**
 * El modo demostración se decide al COMPILAR, no en tiempo de ejecución.
 *
 * - `pnpm build` (el que empaqueta el .deb) deja `isDemo` en false: todas las
 *   llamadas van al backend Rust y el código de `src/demo.ts` ni siquiera entra
 *   en el paquete.
 * - `pnpm dev:web` y `pnpm build:demo` activan VITE_DEMO=1 (ver `.env.demo`)
 *   para revisar la interfaz en un navegador con datos simulados.
 *
 * Así la aplicación instalada no puede mostrar datos falsos por un fallo de
 * detección: si el puente IPC no estuviera disponible, `invoke` lanza un error
 * visible en lugar de inventar un sistema de archivos.
 */
export const isDemo = import.meta.env.VITE_DEMO === '1';

export function call<T>(command: string, args: Record<string, unknown> = {}): Promise<T> {
  if (!isDemo) return invoke<T>(command, args);
  return import('./demo.js').then((m) => m.demoInvoke<T>(command, args));
}
