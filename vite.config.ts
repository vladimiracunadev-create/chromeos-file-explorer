import { defineConfig } from 'vite';

export default defineConfig({
  // Rutas relativas: el mismo build sirve dentro de la ventana Tauri
  // y bajo el subdirectorio de GitHub Pages (/chromeos-file-explorer/).
  base: './',
  build: { target: 'es2022' },
});
