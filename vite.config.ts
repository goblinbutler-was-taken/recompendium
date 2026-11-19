import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The UI lives in src/web and is built to dist/web, which the server (and so the app) serves.
// In development (npm run dev) Vite serves it with hot reload and forwards /api to the server.
export default defineConfig({
  root: 'src/web',
  plugins: [react()],
  build: { outDir: '../../dist/web', emptyOutDir: true },
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: { '/api': `http://127.0.0.1:${process.env.PORT ?? 43170}` },
  },
});