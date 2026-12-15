import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const server = 'http://localhost:3000';
export default defineConfig({
  root: 'client',
  publicDir: false,
  plugins: [react()],
  build: { outDir: '../dist', emptyOutDir: true, assetsDir: 'build' },
  server: { port: 5173, proxy: { '/api': server, '/admin': server, '/uploads': server, '/assets': server, '/css': server } },
});
