import { resolve } from 'path';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// https://vite.dev/config/
export default defineConfig({
  resolve: {
    alias: {
      '@main': resolve(import.meta.dirname, './'),
      '@app': resolve(import.meta.dirname, './src'),
      '@views': resolve(import.meta.dirname, './src/Views'),
      '@locale': resolve(import.meta.dirname, './src/Locale'),
      '@models': resolve(import.meta.dirname, './src/Models'),
      '@shared': resolve(import.meta.dirname, './src/Shared'),
      '@stores': resolve(import.meta.dirname, './src/Stores'),
      '@helpers': resolve(import.meta.dirname, './src/Helpers'),
      '@components': resolve(import.meta.dirname, './src/Components'),
    },
  },
  // Preprocessing (TypeScript, PostCSS) is configured in svelte.config.js
  plugins: [tailwindcss(), svelte()],
  // The models use class-validator's legacy (experimentalDecorators) decorators. Without this,
  // Oxc strips them and every validation silently passes.
  oxc: {
    decorator: { legacy: true },
  },

  // Vite options tailored for Tauri development and only applied in `tauri dev` or `tauri build`
  // prevent vite from obscuring rust errors
  clearScreen: false,
  // tauri expects a fixed port, fail if that port is not available
  server: {
    port: 8080,
    strictPort: true,
  },
  // to make use of `TAURI_ENV_DEBUG` and other env variables
  // https://v2.tauri.app/reference/environment-variables/#tauri-cli-hook-commands
  envPrefix: ['VITE_', 'TAURI_ENV_', 'APP_'],
  build: {
    // Tauri v2 webviews: Chromium-based WebView2 on Windows, WebKit on macOS/Linux
    target: process.env.TAURI_ENV_PLATFORM == 'windows' ? 'chrome105' : 'safari14',
    // don't minify for debug builds
    minify: !process.env.TAURI_ENV_DEBUG ? 'oxc' : false,
    // produce sourcemaps for debug builds
    sourcemap: !!process.env.TAURI_ENV_DEBUG,
  },
});
