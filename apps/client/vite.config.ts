import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  plugins: [react()],
  server: { host: true, port: 5211 },
  build: { target: 'es2022', assetsInlineLimit: 2048, chunkSizeWarningLimit: 1500 },
});
