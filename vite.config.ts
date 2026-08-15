import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Critical: ignore runtime DB writes so borrow/renew does not full-reload the SPA
      // (a full reload resets React navigation state back to the home page).
      watch:
        process.env.DISABLE_HMR === 'true'
          ? null
          : {
              ignored: [
                '**/data/**',
                '**/data/library_db.json',
                '**/data/*.tmp',
                '**/.runtime-data/**',
                '**/node_modules/**',
              ],
            },
    },
  };
});
