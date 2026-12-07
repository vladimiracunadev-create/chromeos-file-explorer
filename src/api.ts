import { invoke } from '@tauri-apps/api/core';
import { demoInvoke } from './demo.js';

/**
 * `true` cuando la interfaz corre dentro de la ventana Tauri y habla con el
 * backend Rust. `false` cuando se abre en un navegador (`pnpm dev:web`),
 * donde se usa un sistema de archivos simulado en memoria para revisar la
 * interfaz y tomar capturas. El modo demostración nunca toca archivos reales.
 */
export const isDesktop =
  typeof window !== 'undefined' && '__TAURI_INTERNALS__' in (window as unknown as Record<string, unknown>);

export function call<T>(command: string, args: Record<string, unknown> = {}): Promise<T> {
  return isDesktop ? invoke<T>(command, args) : demoInvoke<T>(command, args);
}
