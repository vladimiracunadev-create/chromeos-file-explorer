/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Destino de la compilación: sin valor (Tauri), 'web' (ChromeOS/PWA) o 'demo'. */
  readonly VITE_TARGET?: 'web' | 'demo';
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/**
 * Permisos de la File System Access API. Chrome los implementa desde la
 * versión 86, pero todavía no están en las definiciones estándar de TypeScript.
 */
interface FileSystemHandlePermissionDescriptor {
  mode?: 'read' | 'readwrite';
}

interface FileSystemHandle {
  queryPermission(descriptor?: FileSystemHandlePermissionDescriptor): Promise<PermissionState>;
  requestPermission(descriptor?: FileSystemHandlePermissionDescriptor): Promise<PermissionState>;
}
