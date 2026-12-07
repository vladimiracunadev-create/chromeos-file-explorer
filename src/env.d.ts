/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** '1' solo en las compilaciones de demostración (ver src/api.ts). */
  readonly VITE_DEMO?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
